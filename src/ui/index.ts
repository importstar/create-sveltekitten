import type { Component } from 'svelte';
import type { Cancelled, ConfirmOptions, SelectOptions, Spinner, TextOptions } from '../ui.js';
import Confirm from './components/Confirm.svelte';
import Log from './components/Log.svelte';
import Note from './components/Note.svelte';
import Select from './components/Select.svelte';
import SpinnerView from './components/Spinner.svelte';
import Text from './components/Text.svelte';
import { symbols } from './symbols.js';
import { columnsOf, live, print } from './terminal.js';

const CANCELLED: Cancelled = Symbol('cancelled') as never;

/** Shows a prompt component until it calls `onsubmit` or `oncancel`. */
function ask<T>(component: Component<any>, options: object): Promise<T | Cancelled> {
	return new Promise((resolve) => {
		const finish = (answer: T | Cancelled) => {
			view.close();
			resolve(answer);
		};
		const view = live(component, {
			...options,
			onsubmit: (value: T) => finish(value),
			oncancel: () => finish(CANCELLED)
		});
	});
}

function spinner(message: string): Spinner {
	const view = live(SpinnerView, {
		message,
		oninterrupt() {
			view.close();
			process.exit(130);
		}
	});
	const end = (status: 'done' | 'failed') => (text: string) => {
		view.exports.settle(status, text);
		view.close();
	};
	return { stop: end('done'), error: end('failed') };
}

// Typed as the module the CLI imports, so src/ui.d.ts cannot drift from this file.
const ui: typeof import('../ui.js') = {
	CANCELLED,
	text: (options: TextOptions) => ask<string>(Text, options),
	select: <T extends string>(options: SelectOptions<T>) => ask<T>(Select, options),
	confirm: (options: ConfirmOptions) => ask<boolean>(Confirm, options),
	spinner,
	intro: (message) => print(Log, { mark: symbols.barStart, color: 'gray', message, first: true }),
	outro: (message) => print(Log, { mark: symbols.barEnd, color: 'gray', message, last: true }),
	cancel: (message) =>
		print(Log, { mark: symbols.barEnd, color: 'gray', message, messageColor: 'red', last: true }),
	note: (body, title) => print(Note, { body, title, columns: columnsOf(process.stdout) }),
	log: {
		info: (message) => print(Log, { mark: symbols.info, color: 'blue', message }),
		step: (message) => print(Log, { mark: symbols.submitted, color: 'green', message }),
		warn: (message) => print(Log, { mark: symbols.error, color: 'yellow', message }),
		error: (message) => print(Log, { mark: symbols.cancelled, color: 'red', message }, process.stderr)
	}
};

export const { text, select, confirm, intro, outro, cancel, note, log } = ui;
export { CANCELLED, spinner };
