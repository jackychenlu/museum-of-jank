/**
 * Do the C# and GDScript snippets do the same as the TypeScript one that the site runs?
 * A language whose tools are not installed is skipped, and the skip shows in the output.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { probe } from './probe';

const root = join(import.meta.dirname, '..');
const has = (cmd: string, arg: string) => !spawnSync(cmd, [arg], { stdio: 'ignore' }).error; // some builds of Godot exit non-zero here
const ids = readdirSync(join(root, 'src/exhibits'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
const expected = probe();

function compare(output: string) {
  const got = Object.fromEntries(
    output.split('\n').map((l) => l.trim().split(' ')).filter(([id]) => ids.includes(id)).map(([id, ...v]) => [id, v.map(Number)]),
  );
  expect(Object.keys(got).sort()).toEqual([...ids].sort());
  for (const id of ids) {
    expect(got[id].length, id).toBe(expected[id].length);
    got[id].forEach((v, i) => expect(Math.abs(v - expected[id][i]), `${id} value ${i}: ${v} vs ${expected[id][i]}`).toBeLessThan(1e-3));
  }
}

it('the probe covers every exhibit', () => {
  expect(Object.keys(expected).sort()).toEqual([...ids].sort());
});

describe('C#', () => {
  it.skipIf(!has('dotnet', '--version'))('compiles as C# 9 and matches TypeScript', () => {
    compare(execFileSync('dotnet', ['run', '--project', join(root, 'conformance/csharp')], {
      encoding: 'utf8', env: { ...process.env, DOTNET_CLI_TELEMETRY_OPTOUT: '1', DOTNET_NOLOGO: '1' },
    }));
  }, 120_000);
});

describe('GDScript', () => {
  // The scripts only use syntax that Godot 3.5 and 4 share. Set GODOT if your Godot 4 has another name.
  const versions = [['3', 'godot3-server', []], ['4', process.env.GODOT ?? 'godot', ['--headless']]] as const;
  for (const [major, godot, flags] of versions) it.skipIf(!spawnSync(godot, ['--version'], { encoding: 'utf8' }).stdout?.startsWith(`${major}.`))(`runs in Godot ${major} and matches TypeScript`, () => {
    const dir = mkdtempSync(join(tmpdir(), 'jank-'));
    mkdirSync(join(dir, 'fixes'));
    for (const f of ['project.godot', 'probe.gd']) copyFileSync(join(root, 'conformance/gdscript', f), join(dir, f));
    for (const id of ids) copyFileSync(join(root, 'src/exhibits', id, 'fixed.gd'), join(dir, 'fixes', `${id}.gd`));
    const run = spawnSync(godot, ['--path', dir, '-s', 'res://probe.gd', ...flags], { encoding: 'utf8', timeout: 60_000 });
    expect(run.stdout + run.stderr).not.toMatch(/SCRIPT ERROR|Parse Error/);
    compare(run.stdout);
  }, 90_000);

  it.skipIf(!has('gdparse', '--version'))('parses as Godot 4 GDScript', () => {
    for (const id of ids) execFileSync('gdparse', [join(root, 'src/exhibits', id, 'fixed.gd')]);
  }, 60_000);
});
