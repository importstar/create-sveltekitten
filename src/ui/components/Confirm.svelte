<script lang="ts">
	import type { ConfirmOptions } from '../../ui.js';
	import type { Key } from '../line-editor.js';
	import { symbols } from '../symbols.js';
	import Question, { type Status } from './Question.svelte';

	interface Props extends ConfirmOptions {
		onsubmit: (value: boolean) => void;
		oncancel: () => void;
	}
	let { message, initialValue = true, onsubmit, oncancel }: Props = $props();

	// svelte-ignore state_referenced_locally
	let yes = $state(initialValue);
	let status = $state<Status>('active');

	const TOGGLE = new Set(['up', 'down', 'left', 'right', 'h', 'j', 'k', 'l']);

	function submit() {
		status = 'submitted';
		onsubmit(yes);
	}

	function onkey({ name = '' }: Key) {
		if (TOGGLE.has(name)) yes = !yes;
		else if (name === 'return' || name === 'enter') submit();
		else if (name === 'y' || name === 'n') {
			yes = name === 'y';
			submit();
		}
	}

	function cancel() {
		status = 'cancelled';
		oncancel();
	}
</script>

{#snippet choice(label: string, chosen: boolean)}
	<span color={chosen ? 'green' : undefined} dim={!chosen}>{chosen ? symbols.on : symbols.off}</span>
	<span dim={!chosen}>{label}</span>
{/snippet}

<prompt {onkey} oncancel={cancel}>
	<Question {message} {status} answer={yes ? 'Yes' : 'No'}>
		{#snippet children(rail)}
			<row {rail}>{@render choice('Yes', yes)} <span dim>/</span> {@render choice('No', !yes)}</row>
		{/snippet}
	</Question>
</prompt>
