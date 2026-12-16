import { spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CLI, makeTempDir } from './helpers/cli.js';

const ENTER = '\r';
const DOWN = '\x1b[B';
const BACKSPACE = '\x7f';
const ESCAPE = '\x1b';
const CTRL_C = '\x03';

let cwd: string;
beforeEach(async () => {
	cwd = await makeTempDir();
});
afterEach(async () => {
	await rm(cwd, { recursive: true, force: true });
});

/** Runs the CLI and types each answer once its prompt is on screen. */
function answer(args: string[], steps: [prompt: string, ...keys: string[]][], env: NodeJS.ProcessEnv = { NO_COLOR: '1' }) {
	return new Promise<{ status: number | null; output: string }>((resolve, reject) => {
		const child = spawn(process.execPath, [CLI, ...args], {
			cwd,
			env: { ...process.env, NO_COLOR: undefined, FORCE_COLOR: undefined, npm_config_user_agent: '', ...env }
		});
		const pending = [...steps];
		let output = '';
		let seen = 0;
		child.stdout.setEncoding('utf-8').on('data', (chunk: string) => {
			output += chunk;
			const index = pending.length > 0 ? output.indexOf(pending[0][0], seen) : -1;
			if (index === -1) return;
			seen = index + pending[0][0].length;
			child.stdin.write(pending.shift()!.slice(1).join(''));
		});
		child.on('error', reject);
		child.on('close', (status) => resolve({ status, output }));
	});
}

describe('interactive scaffold', () => {
	it('builds the project from typed and selected answers', async () => {
		const { status, output } = await answer(
			[],
			[
				['Project name', 'demoo', BACKSPACE, ENTER],
				['Template', DOWN, ENTER],
				['Package manager', DOWN, ENTER],
				['PUBLIC_API_URL', BACKSPACE, '1', ENTER]
			]
		);

		expect(status, output).toBe(0);
		expect(output).toContain('Happy coding!');
		expect(JSON.parse(readFileSync(join(cwd, 'demo/.sveltekitten.json'), 'utf-8'))).toMatchObject({
			template: 'spa',
			packageManager: 'pnpm'
		});
		expect(readFileSync(join(cwd, 'demo/.env'), 'utf-8')).toContain('PUBLIC_API_URL=http://localhost:9001\n');
	});

	it.each([
		['Ctrl+C', CTRL_C],
		['Escape', ESCAPE]
	])('%s cancels without writing anything', async (_name, key) => {
		const { status, output } = await answer([], [['Project name', 'demo', key]]);

		expect(status).toBe(0);
		expect(output).toContain('Cancelled.');
		expect(readdirSync(cwd)).toEqual([]);
	});

	it.each([
		['n', false],
		['y', true]
	])('"%s" answers the overwrite question', async (key, scaffolds) => {
		await mkdir(join(cwd, 'demo'));
		const { status } = await answer(
			['--name', 'demo', '--template', 'ssr', '--mode', 'fullstack', '--pm', 'pnpm'],
			[['already exists. Overwrite?', key]]
		);

		expect(status).toBe(0);
		expect(existsSync(join(cwd, 'demo/package.json'))).toBe(scaffolds);
	});

	it('writes no escape codes to a pipe, even without NO_COLOR', async () => {
		const { output } = await answer(['--template', 'spa'], [['Project name', CTRL_C]], {});
		expect(output).not.toContain('\x1b');
	});
});
