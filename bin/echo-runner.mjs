#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function parseArgs(argv) {
  const args = { _: [], flags: {} };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith('--')) { args.flags[key] = next; i++; }
      else args.flags[key] = true;
    } else args._.push(a);
  }
  return args;
}

function usage() {
  console.error(`echo-runner — EchoRunner CLI

Usage:
  echo-runner serve [--port <n>] [--host <h>]   Start the Vite dev server
  echo-runner run [--seed <n>] [--track-length <n>] [--step-length <n>] [--echo-radius <n>] [--door-count <n>] [--fork-count <n>] [--json]
                                                Run a headless seeded run and print a JSON report
`);
  process.exit(2);
}

async function loadCore() {
  const corePath = path.join(root, 'dist', 'core', 'index.js');
  try {
    return await import(pathToFileURL(corePath).href);
  } catch (err) {
    console.error('Core not built. Run `npm run build:core` first.');
    console.error(String(err));
    process.exit(1);
  }
}

async function cmdRun(flags) {
  const { EchoEngine } = await loadCore();
  const seed = flags.seed !== undefined ? Number(flags.seed) : 1;
  if (!Number.isFinite(seed)) { console.error('--seed must be a number'); process.exit(2); }
  const opts = { seed };
  if (flags['track-length'] !== undefined) opts.trackLength = Number(flags['track-length']);
  if (flags['step-length'] !== undefined) opts.stepLength = Number(flags['step-length']);
  if (flags['echo-radius'] !== undefined) opts.echoRadius = Number(flags['echo-radius']);
  if (flags['door-count'] !== undefined) opts.doorCount = Number(flags['door-count']);
  if (flags['fork-count'] !== undefined) opts.forkCount = Number(flags['fork-count']);
  const engine = new EchoEngine(opts);
  const report = engine.run();
  const passed = report.doorsRevealed > 0 && report.forksRerouted === report.forksTotal;
  const out = { ...report, passed };
  console.log(JSON.stringify(out, null, 2));
  process.exit(passed ? 0 : 1);
}

async function cmdServe(flags) {
  const port = flags.port !== undefined ? Number(flags.port) : 5173;
  const host = flags.host ?? 'localhost';
  const vite = await import(pathToFileURL(path.join(root, 'node_modules', 'vite', 'dist', 'node', 'index.js')).href).catch(() => null);
  if (vite?.createServer) {
    const server = await vite.createServer({ root, server: { port, host } });
    await server.listen();
    server.printUrls();
    console.log('echo-runner serve: press Ctrl+C to stop');
    const shutdown = async () => { await server.close(); process.exit(0); };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
    return;
  }
  // Fallback: spawn vite CLI
  const child = spawn(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['vite', '--port', String(port), '--host', host], { cwd: root, stdio: 'inherit' });
  child.on('exit', code => process.exit(code ?? 0));
}

const { _, flags } = parseArgs(process.argv.slice(2));
const cmd = _[0];
if (cmd === 'run') await cmdRun(flags);
else if (cmd === 'serve') await cmdServe(flags);
else usage();
