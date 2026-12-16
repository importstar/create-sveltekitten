<!-- The frame every prompt shares: the message, the answer area (children) and the closing line. -->
<script lang="ts" module>
	export type Status = 'active' | 'submitted' | 'cancelled';
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import { symbols } from '../symbols.js';

	interface Props {
		message: string;
		status: Status;
		error?: string;
		/** The final answer. Replaces the children once the prompt is over. */
		answer: string;
		/** Receives the color of the line on the left. */
		children: Snippet<[string]>;
	}
	let { message, status, error, answer, children }: Props = $props();

	const MARKS = {
		active: [symbols.active, 'cyan'],
		submitted: [symbols.submitted, 'green'],
		cancelled: [symbols.cancelled, 'red']
	} as const;

	const [mark, color] = $derived(error ? [symbols.error, 'yellow'] : MARKS[status]);
</script>

<row></row>
<row {mark} {color}>{message}</row>
{#if status === 'active'}
	{@render children(color)}
	<row mark={symbols.barEnd} {color}><span color="yellow">{error ?? ''}</span></row>
{:else if answer}
	<row><span dim strikethrough={status === 'cancelled'}>{answer}</span></row>
{/if}
