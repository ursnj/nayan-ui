import { spawn } from 'node:child_process';
import { access, readFile } from 'node:fs/promises';
import { constants, homedir } from 'node:os';
import { join, resolve } from 'node:path';

export const modelingUsage = `Usage:
  nayan-ui model build                   Build the pinned Sculta CLI and MCP binaries with Cargo.
  nayan-ui model <command> [options]     Run the native Sculta CLI (try: model help).
  nayan-ui mcp --modeling [--root <dir>]  Start the Sculta modeling MCP server over stdio.
  nayan-ui model mcp [--root <dir>]       Same as mcp --modeling.

The modeling MCP server defaults to the current directory as its file-access root.`;

async function scultaSource() {
  const lock = await readFile(new URL('../native/core/Cargo.lock', import.meta.url), 'utf8');
  const source = /^name = "sculta-lang"\r?\nversion = "[^"]+"\r?\nsource = "git\+([^"]+)"/m.exec(lock)?.[1];
  if (!source) throw new Error('Cargo.lock is missing the Sculta source revision.');
  const repository = new URL(source);
  const revision = repository.hash.slice(1);
  if (!/^[a-f0-9]{40}$/.test(revision)) throw new Error('Cargo.lock is missing a full Sculta Git revision.');
  repository.hash = '';
  repository.search = '';
  return { repository: repository.href, revision };
}

function modelingMcpArgs(args) {
  const rootGiven = process.env.SCULTA_MCP_ROOT || args.some((arg) => arg === '--root' || arg.startsWith('--root='));
  return rootGiven ? args : ['--root', process.cwd(), ...args];
}

export async function runModeling(args, mcp = false) {
  if (mcp ? args.some((arg) => arg === '--help' || arg === '-h') : args.length === 0 || args[0] === '--help' || args[0] === '-h') {
    console.log(modelingUsage);
    return 0;
  }

  const { repository, revision } = await scultaSource();
  const modelingHome = process.env.NAYAN_MODELING_HOME || join(homedir(), '.cache', 'nayan-ui', 'modeling');
  const installation = resolve(modelingHome, `${process.platform}-${process.arch}`, revision);
  if (!mcp && args[0] === 'build') {
    if (args.length === 2 && (args[1] === '--help' || args[1] === '-h')) {
      console.log('Usage: nayan-ui model build');
      return 0;
    }
    if (args.length !== 1) throw new Error('Usage: nayan-ui model build');
    return runExecutable('cargo', [
      'install',
      '--git',
      repository,
      '--rev',
      revision,
      '--locked',
      '--root',
      installation,
      'sculta-cli',
      'sculta-mcp'
    ]);
  }

  const name = mcp ? 'sculta-mcp' : 'sculta';
  const executable = join(installation, 'bin', process.platform === 'win32' ? `${name}.exe` : name);
  try {
    await access(executable);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    throw new Error('Sculta has not been built for this Nayan UI version. Run nayan-ui model build.');
  }
  return runExecutable(executable, mcp ? modelingMcpArgs(args) : args);
}

async function runExecutable(command, args) {
  const child = spawn(command, args, { stdio: 'inherit' });
  const interrupt = () => child.kill('SIGINT');
  const terminate = () => child.kill('SIGTERM');
  process.on('SIGINT', interrupt);
  process.on('SIGTERM', terminate);
  try {
    return await new Promise((done, reject) => {
      child.once('error', (error) => {
        reject(command === 'cargo' && error.code === 'ENOENT' ? new Error('Install Rust and Cargo before running nayan-ui model build.') : error);
      });
      child.once('close', (code, signal) => done(code ?? (signal ? 128 + constants.signals[signal] : 1)));
    });
  } finally {
    process.off('SIGINT', interrupt);
    process.off('SIGTERM', terminate);
  }
}
