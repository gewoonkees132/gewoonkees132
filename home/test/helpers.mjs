// Node-side data access for the tests (the browser uses home/data.js loadData).
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve, dirname } from 'node:path';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

export async function readData() {
  const photos = JSON.parse(readFileSync(resolve(ROOT, 'projects.json'), 'utf8'));
  const { projectData } = await import(pathToFileURL(resolve(ROOT, 'cv', 'project-data.js')).href);
  return { photos, projects: projectData };
}

// Tracked paths in Unicode NFC (git on Windows may report NFD).
export function gitFiles() {
  const out = execFileSync('git', ['-c', 'core.quotepath=false', 'ls-files', '-z'], { cwd: ROOT, maxBuffer: 64 * 1024 * 1024 });
  return new Set(out.toString('utf8').split('\0').filter(Boolean).map((p) => p.normalize('NFC')));
}
