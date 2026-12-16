<script lang="ts">
	interface Props {
		mark: string;
		color: string;
		message: string;
		messageColor?: string;
		/** Opens the session: nothing above it to connect to. */
		first?: boolean;
		/** Ends the session: a blank line instead of a connecting one. */
		last?: boolean;
	}
	let { mark, color, message, messageColor, first = false, last = false }: Props = $props();
</script>

{#if !first}<row></row>{/if}
<row {mark} {color}><span color={messageColor}>{message}</span></row>
{#if last}<row mark=""></row>{/if}
