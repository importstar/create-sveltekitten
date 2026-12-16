import { emitKeypressEvents, type Interface } from 'node:readline';
import type { WriteStream } from 'node:tty';
import { flushSync, mount, unmount, type Component } from 'svelte';
import type { Key } from './line-editor.js';
import { paint } from './paint.js';
import renderer, { dispatch } from './renderer.js';
import { textWidth } from './width.js';

const HIDE_CURSOR = '\x1b[?25l';
const SHOW_CURSOR = '\x1b[?25h';

// `isTTY` is undefined on a pipe, and hasColors() (which reads NO_COLOR and TERM) does not exist there.
const hasColor = (out: WriteStream) => Boolean(out.isTTY) && out.hasColors();

export const columnsOf = (out: WriteStream) => out.columns || 80;

/** Renders a component once and writes it. For output that never changes afterwards. */
export function print<Props extends Record<string, any>>(
	component: Component<Props>,
	props: Props,
	out: WriteStream = process.stdout
) {
	const screen = renderer.createFragment();
	const app = mount(component as Component<any>, { target: screen, renderer, props });
	out.write(paint(screen, { color: hasColor(out) }).join('\n') + '\n');
	void unmount(app);
}

/** Why a `cancel` event was sent. */
export type CancelReason = 'interrupt' | 'escape' | 'end';

export interface Live<Exports> {
	/** What the component exports, as `mount` returns it. */
	exports: Exports;
	/** Draws the component's last state, leaves it on the terminal and gives the terminal back. */
	close(): void;
}

/**
 * Mounts a component that stays on the terminal and redraws it whenever Svelte changes it. Its
 * elements receive `key` events (Key) for what is typed and `cancel` events (CancelReason) for
 * Ctrl+C, Escape and stdin that ends.
 *
 * Without a terminal on stdout nothing can be redrawn, so only the first and last state are written.
 */
export function live<Props extends Record<string, any>, Exports extends Record<string, any>>(
	component: Component<Props, Exports>,
	props: Props
): Live<Exports> {
	const { stdin, stdout } = process;
	const redraws = Boolean(stdout.isTTY) && process.env.TERM !== 'dumb';
	let drawn: string[] = [];
	let open = true;
	let scheduled = false;

	function draw() {
		const columns = columnsOf(stdout);
		const lines = paint(screen, {
			columns: redraws ? columns - 1 : undefined,
			color: hasColor(stdout),
			cursor: redraws
		});
		// After a resize the terminal has rewrapped the previous lines, so count rows at today's width.
		const rows = drawn.reduce((sum, line) => sum + Math.max(1, Math.ceil(textWidth(line) / columns)), 0);
		stdout.write((rows > 0 && redraws ? `\x1b[${rows}A\r\x1b[J` : '') + lines.join('\n') + '\n');
		drawn = lines;
	}

	function schedule() {
		if (!redraws || scheduled) return;
		scheduled = true;
		queueMicrotask(() => {
			scheduled = false;
			if (open) draw();
		});
	}

	const cancel = (reason: CancelReason) => dispatch(screen, 'cancel', reason);
	const onEnd = () => cancel('end');

	function onKeypress(text: string | undefined, key: { name?: string; ctrl?: boolean; meta?: boolean }) {
		if (key.ctrl && key.name === 'c') return cancel('interrupt');
		if (key.name === 'escape') return cancel('escape');
		// Escape sequences (arrows, F-keys) and Alt+letter carry text that was not typed.
		const typed = text && !key.meta && !/\p{Control}/u.test(text) ? text : undefined;
		dispatch(screen, 'key', { text: typed, name: key.name, ctrl: Boolean(key.ctrl) } satisfies Key);
	}

	const restore = () => {
		if (stdin.isTTY) stdin.setRawMode(false);
		if (redraws) stdout.write(SHOW_CURSOR);
	};

	const screen = renderer.createFragment();
	const app: Exports = mount(component as Component<any, any>, { target: screen, renderer, props });
	flushSync();
	if (redraws) stdout.write(HIDE_CURSOR);
	draw();
	screen.onchange = schedule;

	// Only the timeout is read from the second argument: how long a lone Escape waits for the rest
	// of a sequence. The default of 500 ms makes cancelling feel stuck.
	emitKeypressEvents(stdin, { escapeCodeTimeout: 50 } as unknown as Interface);
	if (stdin.isTTY) stdin.setRawMode(true);
	stdin.on('keypress', onKeypress);
	stdin.on('end', onEnd);
	stdout.on('resize', schedule);
	process.on('exit', restore);
	stdin.resume();
	// 'end' fires once. A prompt that opens after it has to notice by itself.
	if (stdin.readableEnded) queueMicrotask(onEnd);

	return {
		exports: app,
		close() {
			if (!open) return;
			flushSync();
			draw();
			open = false;
			stdin.off('keypress', onKeypress);
			stdin.off('end', onEnd);
			stdout.off('resize', schedule);
			process.off('exit', restore);
			stdin.pause();
			restore();
			void unmount(app);
		}
	};
}
