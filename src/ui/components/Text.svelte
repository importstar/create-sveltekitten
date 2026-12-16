<script lang="ts">
	import type { TextOptions } from '../../ui.js';
	import { edit, type Key, type Line } from '../line-editor.js';
	import { graphemes } from '../width.js';
	import Question, { type Status } from './Question.svelte';

	interface Props extends TextOptions {
		onsubmit: (value: string) => void;
		oncancel: () => void;
	}
	let { message, placeholder = '', initialValue = '', validate, onsubmit, oncancel }: Props = $props();

	// svelte-ignore state_referenced_locally
	let line = $state.raw<Line>({ value: initialValue, cursor: initialValue.length });
	let status = $state<Status>('active');
	let error = $state<string>();

	// The cursor is the inverted character. The placeholder stands in for an empty line.
	const shown = $derived(line.value || placeholder);
	const under = $derived(graphemes(shown.slice(line.cursor))[0] ?? '');

	function onkey(key: Key) {
		if (key.name === 'return' || key.name === 'enter') {
			error = validate?.(line.value);
			if (error) return;
			status = 'submitted';
			onsubmit(line.value);
			return;
		}
		error = undefined;
		line = edit(line, key);
	}

	function cancel() {
		status = 'cancelled';
		oncancel();
	}
</script>

<prompt {onkey} oncancel={cancel}>
	<Question {message} {status} {error} answer={line.value}>
		{#snippet children(rail)}
			<!-- On one line: whitespace between the spans would show up inside the input. -->
			<row {rail}>{shown.slice(0, line.cursor)}<span inverse>{under || ' '}</span><span dim={!line.value}>{shown.slice(line.cursor + under.length)}</span></row>
		{/snippet}
	</Question>
</prompt>
