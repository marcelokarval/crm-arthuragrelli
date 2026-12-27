// Gate documental puro: apenas Node built-ins; sem env, aplicação ou serviços.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';

const directory = dirname(fileURLToPath(import.meta.url));
const root = resolve(directory, '../..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const manifest = JSON.parse(read('docs/agent-references/preservation-manifest.json'));
const agents = read('AGENTS.md');
const hash = (text) => createHash('sha256').update(text).digest('hex');
const paths = ['AGENTS.md', ...manifest.references.map((name) => `docs/agent-references/${name}`)];
const links = (text) => [...text.matchAll(/\]\(([^\s)]+)\)/g)].map((match) => match[1]);

// A falha destes dois gates é esperada enquanto a edição da raiz estiver bloqueada.
test('AGENTS respeita o teto de caracteres Unicode', () => {
  assert.ok(Array.from(agents).length <= manifest.max_root_chars,
    `AGENTS: ${Array.from(agents).length} > ${manifest.max_root_chars}`);
});

test('cada referência normativa tem entrada explícita na raiz', () => {
  const actual = links(agents);
  for (const name of manifest.references) {
    assert.ok(actual.includes(`docs/agent-references/${name}`), `sem gatilho/link: ${name}`);
  }
  assert.match(agents, /leitura obrigatória por escopo/);
});

test('todos os intervalos originais são cobertos exatamente uma vez', () => {
  const covered = manifest.segments.flatMap(({ source_lines: [start, end] }) =>
    Array.from({ length: end - start + 1 }, (_, index) => start + index));
  assert.deepEqual(covered, Array.from({ length: manifest.source.lines }, (_, index) => index + 1));
});

test('cada bloco retido/extraído corresponde ao SHA-256 registrado', () => {
  for (const segment of manifest.segments) {
    const target = read(segment.destination);
    const start = target.indexOf(segment.marker);
    assert.notEqual(start, -1, segment.marker);
    const block = Array.from(target.slice(start)).slice(0, segment.destination_chars).join('');
    assert.equal(hash(block), segment.sha256_destination_text,
      `${segment.destination}: origem ${segment.source_lines.join('-')}`);
  }
});

test('bloco gerenciado Next permanece intacto na raiz', () => {
  const begin = '<!-- BEGIN:nextjs-agent-rules -->';
  const end = '<!-- END:nextjs-agent-rules -->';
  assert.equal(agents.split(begin).length, 2);
  assert.equal(agents.split(end).length, 2);
  const block = agents.slice(agents.indexOf(begin), agents.indexOf(end) + end.length);
  assert.equal(hash(block), manifest.managed_block_sha256);
});

test('links Markdown locais da raiz e referências existem no workspace', () => {
  for (const path of paths) {
    for (const url of links(read(path))) {
      if (/^[a-z]+:|^#|^\//i.test(url)) continue;
      const target = resolve(dirname(resolve(root, path)), decodeURIComponent(url.split('#')[0]));
      assert.ok(existsSync(target), `${path}: ${url}`);
    }
  }
});

test('novos documentos não introduzem whitespace final', () => {
  for (const path of paths.filter((path) => path !== 'AGENTS.md')) {
    assert.doesNotMatch(read(path), /[\t ]+$/m, path);
  }
});

test('controle negativo em memória detecta corrupção de conteúdo e tamanho', () => {
  assert.notEqual(hash(agents + 'alterado'), hash(agents));
  assert.ok(Array.from('x'.repeat(manifest.max_root_chars + 1)).length > manifest.max_root_chars);
});
