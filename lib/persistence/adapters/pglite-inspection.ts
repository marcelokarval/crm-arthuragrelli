import { closeSync, constants, openSync, readSync } from "node:fs";
import { dirname } from "node:path/posix";
import { BaseFilesystem, ERRNO_CODES, type FsStats } from "@electric-sql/pglite/basefs";
import { DataServiceError } from "../contracts/errors";
import type { VolumeEntry } from "../owner";

const FILE = 0o100000;
const DIRECTORY = 0o040000;
const TYPE = 0o170000;
export const MAX_INSPECTION_BYTES = 64 * 1024 * 1024;
const MAX_OVERLAY_ENTRIES = 4096;

type Entry = { stat: FsStats; source?: string; data?: Buffer };

function fsError(code: number): never {
  throw Object.assign(new Error("Falha no sistema de arquivos da inspeção"), { code });
}

// Implementa apenas o filesystem de admissão. A origem é só leitura; mesmo
// quando o motor executa WAL/checkpoint, não existe operação de flush à origem.
export class InspectionFilesystem extends BaseFilesystem {
  readonly #entries = new Map<string, Entry>();
  readonly #fds = new Map<number, Entry>();
  #nextFd = 1;
  #allocatedBytes = 0;
  #changes = 0;
  #failed = false;

  constructor(private readonly root: string, entries: VolumeEntry[], private readonly byteLimit: number) {
    super();
    for (const { name, ...stat } of entries) {
      this.#entries.set(name, { source: name, stat: this.#stats(stat) });
    }
  }

  #stats(stat: Pick<FsStats, "mode" | "size" | "atime" | "mtime" | "ctime">): FsStats {
    return { ...stat, dev: 0, ino: 0, nlink: 1, uid: 0, gid: 0, rdev: 0, blksize: 4096,
      blocks: Math.ceil(stat.size / 512) };
  }

  #key(path: string) {
    return path.replace(/^\/+/, "");
  }

  #entry(path: string) {
    return this.#entries.get(this.#key(path)) ?? fsError(ERRNO_CODES.ENOENT);
  }

  #descriptor(fd: number) {
    return this.#fds.get(fd) ?? fsError(ERRNO_CODES.EBADF);
  }

  #deny(): never {
    this.#failed = true;
    return fsError(ERRNO_CODES.EINVAL);
  }

  #change() {
    if (++this.#changes > MAX_OVERLAY_ENTRIES) this.#deny();
  }

  #add(path: string, mode: number) {
    this.#change();
    const now = Date.now();
    const entry = { stat: this.#stats({ mode, size: 0, atime: now, mtime: now, ctime: now }) };
    this.#entries.set(this.#key(path), entry);
    return entry;
  }

  #readSource(entry: Entry, buffer: Uint8Array, offset: number, length: number, position: number): number {
    if (!entry.source) return 0;
    try {
      const fd = openSync(`${this.root}/${entry.source}`, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NOATIME);
      try { return readSync(fd, buffer, offset, length, position); }
      finally { closeSync(fd); }
    } catch { return this.#deny(); }
  }

  #writable(entry: Entry, minimum: number): Buffer {
    if (!Number.isSafeInteger(minimum) || minimum < 0) return this.#deny();
    if (entry.data && entry.data.length >= minimum) return entry.data;
    const remaining = this.byteLimit - this.#allocatedBytes;
    if (minimum > remaining) return this.#deny();
    const capacity = Math.min(remaining, Math.max(minimum, 256, (entry.data?.length ?? 0) * 2));
    const data = Buffer.alloc(capacity);
    this.#allocatedBytes += capacity; // Inclui buffers substituídos, mesmo antes do GC.
    if (entry.data) {
      entry.data.copy(data, 0, 0, entry.stat.size);
    } else {
      const preserved = Math.min(entry.stat.size, capacity);
      for (let offset = 0; offset < preserved;) {
        const count = this.#readSource(entry, data, offset, preserved - offset, offset);
        if (!count) return this.#deny();
        offset += count;
      }
    }
    entry.data = data;
    return data;
  }

  assertUsable() {
    if (this.#failed) throw new DataServiceError("unavailable");
  }

  discard() {
    this.#entries.clear();
    this.#fds.clear();
  }

  lstat(path: string): FsStats { return this.#entry(path).stat; }
  fstat(fd: number): FsStats { return this.#descriptor(fd).stat; }
  chmod(path: string, mode: number) {
    const stat = this.#entry(path).stat;
    stat.mode = (stat.mode & TYPE) | (mode & 0o7777);
  }
  utimes(path: string, atime: number, mtime: number) {
    Object.assign(this.#entry(path).stat, { atime, mtime });
  }

  open(path: string): number {
    if (this.#fds.size >= MAX_OVERLAY_ENTRIES) return this.#deny();
    const entry = this.#entry(path);
    const fd = this.#nextFd++;
    this.#fds.set(fd, entry);
    return fd;
  }

  close(fd: number) { this.#fds.delete(fd); }

  read(fd: number, buffer: Uint8Array, offset: number, length: number, position: number) {
    const entry = this.#descriptor(fd);
    const count = Math.min(length, Math.max(0, entry.stat.size - position));
    if (!count) return 0;
    if (!entry.data) return this.#readSource(entry, buffer, offset, count, position);
    buffer.set(entry.data.subarray(position, position + count), offset);
    return count;
  }

  write(fd: number, buffer: Uint8Array | ArrayBuffer, offset: number, length: number, position: number) {
    const entry = this.#descriptor(fd);
    const size = Math.max(entry.stat.size, position + length);
    // BaseFilesystem 0.6.3 repassa o ArrayBuffer do WASM no stream de escrita.
    const raw = buffer instanceof Uint8Array ? buffer.subarray(offset, offset + length)
      : new Uint8Array(buffer, offset, length);
    this.#writable(entry, size).set(raw, position);
    entry.stat.size = size;
    return length;
  }

  writeFile(path: string, data: string | Uint8Array, options?: { mode?: number }) {
    const entry = this.#add(path, FILE | (options?.mode ?? 0o600));
    const bytes = typeof data === "string" ? Buffer.from(data) : data;
    if (bytes.length) this.#writable(entry, bytes.length).set(bytes);
    entry.stat.size = bytes.length;
  }

  truncate(path: string, size: number) {
    const entry = this.#entry(path);
    if (entry.stat.size === size) return;
    const previousSize = entry.stat.size;
    const buffer = this.#writable(entry, size);
    if (size < previousSize) buffer.fill(0, size, Math.min(previousSize, buffer.length));
    entry.stat.size = size;
  }

  mkdir(path: string, options?: { mode?: number }) {
    this.#add(path, DIRECTORY | (options?.mode ?? 0o700));
  }

  readdir(path: string): string[] {
    const key = this.#key(path);
    const parent = key || ".";
    return [".", "..", ...Array.from(this.#entries.keys())
      .filter((entry) => entry && dirname(entry) === parent)
      .map((entry) => entry.slice(key ? key.length + 1 : 0))];
  }

  unlink(path: string) { this.#change(); this.#entries.delete(this.#key(path)); }

  rmdir(path: string) {
    if (this.readdir(path).length > 2) return fsError(ERRNO_CODES.ENOTEMPTY);
    this.unlink(path);
  }

  rename(oldPath: string, newPath: string) {
    const entry = this.#entry(oldPath);
    if ((entry.stat.mode & TYPE) !== FILE) return this.#deny();
    this.unlink(oldPath);
    this.#entries.set(this.#key(newPath), entry);
  }
}
