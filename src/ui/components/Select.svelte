<script lang="ts">
	import type { SelectOptions } from '../../ui.js';
	import type { Key } from '../line-editor.js';
	import { symbols } from '../symbols.js';
	import Question, { type Status } from './Question.svelte';

	interface Props extends SelectOptions<string> {
		onsubmit: (value: string) => void;
		oncancel: () => void;
	}
	let { message, options, initialValue, onsubmit, oncancel }: Props = $props();

	// svelte-ignore state_referenced_locally
	let index = $state(Math.max(0, options.findIndex((o) => o.value === initialValue)));
	let status = $state<Status>('active');

	function onkey({ name }: Key) {
		if (name === 'up' || name === 'left' || name === 'k' || name === 'h') {
			index = (index + options.length - 1) % options.length;
		} else if (name === 'down' || name === 'right' || name === 'j' || name === 'l') {
			index = (index + 1) % options.length;
		} else if (name === 'return' || name === 'enter') {
			status = 'submitted';
			onsubmit(options[index].value);
		}
	}

	function cancel() {
		status = 'cancelled';
		oncancel();
	}
</script>

<prompt {onkey} oncancel={cancel}>
	<Question {message} {status} answer={options[index].label}>
		{#snippet children(rail)}
			{#each options as { value, label, hint }, i (value)}
				{#if i === index}
					<row {rail}><span color="green">{symbols.on}</span> {label}<span dim>{hint ? ` (${hint})` : ''}</span></row>
				{:else}
					<row {rail}><span dim>{symbols.off} {label}</span></row>
				{/if}
			{/each}
			<row {rail}><span dim>↑/↓ to navigate • Enter: confirm</span></row>
		{/snippet}
	</Question>
</prompt>
