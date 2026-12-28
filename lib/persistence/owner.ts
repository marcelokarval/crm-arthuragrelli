import { spawnSync } from "node:child_process";
import { closeSync, constants, fstatSync, openSync, statSync } from "node:fs";
import { DataServiceError } from "./contracts/errors";

export type VolumeEntry = {
  name: string;
  mode: number;
  size: number;
  atime: number;
  mtime: number;
  ctime: number;
};

// Node não oferece flock nem readdir por descritor. O filho usa o mesmo
// descritor aberto pelo serviço; sair do filho não libera a posse do pai.
// Inventariar somente metadados, sem seguir links nem atualizar atime.
const lockAndInventory = `
import fcntl, json, os, re, stat

fd = 3
fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
root = os.fstat(fd)
entries = []
flags = os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW | os.O_NOATIME

def scan(directory, name, info, depth):
    if len(entries) >= 32768 or len(name) > 512 or depth > 12 or info.st_dev != root.st_dev:
        raise ValueError('unsupported volume layout')
    entries.append(dict(name=name, mode=info.st_mode, size=info.st_size,
                        atime=info.st_atime*1000, mtime=info.st_mtime*1000, ctime=info.st_ctime*1000))
    if stat.S_ISDIR(info.st_mode):
        with os.scandir(directory) as listing:
            for child in listing:
                if not re.fullmatch(r'[A-Za-z0-9_.-]+', child.name):
                    raise ValueError('unsupported volume entry')
                child_name = name + '/' + child.name if name else child.name
                child_info = child.stat(follow_symlinks=False)
                if stat.S_ISDIR(child_info.st_mode):
                    child_fd = os.open(child.name, flags, dir_fd=directory)
                    try:
                        scan(child_fd, child_name, os.fstat(child_fd), depth + 1)
                    finally:
                        os.close(child_fd)
                else:
                    scan(None, child_name, child_info, depth + 1)
    elif not stat.S_ISREG(info.st_mode) or info.st_nlink != 1:
        raise ValueError('unsupported volume entry')

scan(fd, '', root, 0)
print(json.dumps(entries, separators=(',', ':')))
`;

export function acquireVolume(dataDir: string) {
  if (process.platform !== "linux") throw new DataServiceError("unavailable");
  const fd = openSync(dataDir, constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW | constants.O_NOATIME);
  try {
    const original = fstatSync(fd, { bigint: true });
    const result = spawnSync("/usr/bin/python3", ["-I", "-S", "-B", "-c", lockAndInventory], {
      stdio: ["ignore", "pipe", "pipe", fd], encoding: "utf8", env: { NODE_ENV: "production" }, timeout: 5_000, maxBuffer: 8 * 1024 * 1024,
    });
    if (result.status !== 0 || result.error) throw new DataServiceError("unavailable");
    const entries = JSON.parse(result.stdout) as VolumeEntry[];
    // Caminho ancorado no inode, inclusive se o nome original for substituído.
    const path = `/proc/self/fd/${fd}`;
    const assertCurrent = () => {
      const current = statSync(dataDir, { bigint: true });
      if (current.dev !== original.dev || current.ino !== original.ino) throw new DataServiceError("unavailable");
    };
    assertCurrent();
    return { path, entries, assertCurrent, release: () => closeSync(fd) };
  } catch (error) {
    closeSync(fd);
    throw error;
  }
}
