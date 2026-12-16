<script lang="ts">
	import { symbols } from '../symbols.js';
	import type { CancelReason } from '../terminal.js';

	interface Props {
		message: string;
		oninterrupt: () => void;
	}
	let { message, oninterrupt }: Props = $props();

	let frame = $state(0);
	let result = $state.raw<{ status: 'done' | 'failed'; message: string }>();

	$effect(() => {
		if (result) return;
		const timer = setInterval(() => frame++, 80);
		return () => clearInterval(timer);
	});

	const [mark, color] = $derived.by(() => {
		if (!result) return [symbols.spin[frame % symbols.spin.length], 'magenta'];
		return result.status === 'done' ? [symbols.submitted, 'green'] : [symbols.cancelled, 'red'];
	});

	export function settle(status: 'done' | 'failed', message: string) {
		result = { status, message };
	}

	// Escape, or stdin that ends, is no reason to stop the work.
	function oncancel(reason: CancelReason) {
		if (reason === 'interrupt') oninterrupt();
	}
</script>

<row></row>
<row {mark} {color} {oncancel}>{result?.message ?? message}</row>
