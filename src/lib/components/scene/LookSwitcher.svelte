<script lang="ts">
	// Dev-only switcher for comparing the proposed looks.
	let { look }: { look: string } = $props();
	const LOOKS = [
		{ id: 'night', label: 'Winternacht' },
		{ id: 'globe', label: 'Schneekugel' },
		{ id: 'cozy', label: 'Klassisch' }
	];
</script>

<nav class="switcher" aria-label="Design-Varianten">
	{#each LOOKS as l (l.id)}
		<a href="?v={l.id}" class:active={l.id === look} data-sveltekit-noscroll>{l.label}</a>
	{/each}
</nav>

<style>
	.switcher {
		position: fixed;
		right: 12px;
		bottom: 12px;
		z-index: 50;
		display: flex;
		gap: 2px;
		padding: 3px;
		border-radius: 999px;
		background: rgba(15, 18, 35, 0.72);
		backdrop-filter: blur(8px);
		font:
			500 12px/1 system-ui,
			sans-serif;
	}
	a {
		padding: 7px 11px;
		border-radius: 999px;
		color: rgba(255, 255, 255, 0.75);
		text-decoration: none;
	}
	a.active {
		background: #fff;
		color: #111;
	}
</style>
