<script lang="ts">
	import { symbols } from '../symbols.js';
	import { textWidth, wrapText } from '../width.js';

	interface Props {
		body: string;
		title: string;
		columns: number;
	}
	let { body, title, columns }: Props = $props();

	// Around a line: the bar and 2 spaces on the left, 2 spaces and the border on the right.
	const lines = $derived(['', ...wrapText(body, columns - 6), '']);
	const inner = $derived(Math.max(textWidth(title), ...lines.map(textWidth)));
	const pad = (line: string) => ' '.repeat(inner - textWidth(line));
</script>

<row></row>
<row mark={symbols.submitted} color="green"
	>{title} <span color="gray">{symbols.dash.repeat(inner - textWidth(title) + 1)}{symbols.cornerTop}</span></row
>
{#each lines as line}
	<row><span dim>{line}</span>{pad(line)}{'  '}<span color="gray">{symbols.bar}</span></row>
{/each}
<row mark={symbols.tee + symbols.dash.repeat(inner + 4) + symbols.cornerBottom} color="gray"></row>
