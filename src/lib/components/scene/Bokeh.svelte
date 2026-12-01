<script lang="ts">
	import { seededRandom } from '$lib/stars';

	const rand = seededRandom(1712);
	const COLORS = [
		'rgba(255, 196, 92, 0.55)',
		'rgba(255, 140, 90, 0.4)',
		'rgba(255, 226, 150, 0.5)',
		'rgba(120, 200, 150, 0.32)',
		'rgba(255, 110, 110, 0.35)'
	];
	const orbs = Array.from({ length: 22 }, () => ({
		x: (rand() * 100).toFixed(1),
		y: (rand() * 100).toFixed(1),
		size: (2 + rand() ** 2 * 9).toFixed(2),
		blur: (rand() * 10).toFixed(1),
		color: COLORS[Math.floor(rand() * COLORS.length)],
		duration: (14 + rand() * 20).toFixed(1),
		delay: (-rand() * 30).toFixed(1)
	}));
</script>

<div class="bokeh" aria-hidden="true">
	{#each orbs as o, i (i)}
		<span
			style:left="{o.x}%"
			style:top="{o.y}%"
			style:width="{o.size}vmax"
			style:--c={o.color}
			style:filter="blur({o.blur}px)"
			style:animation-duration="{o.duration}s"
			style:animation-delay="{o.delay}s"
		></span>
	{/each}
</div>

<style>
	.bokeh {
		position: fixed;
		inset: 0;
		z-index: 0;
		overflow: hidden;
		pointer-events: none;
		background:
			radial-gradient(ellipse at 28% 45%, #8c1c2c 0%, transparent 60%),
			radial-gradient(ellipse at 80% 10%, #5c1020 0%, transparent 55%),
			linear-gradient(160deg, #4a0b16 0%, #2a0610 60%, #1a040b 100%);
	}
	span {
		position: absolute;
		aspect-ratio: 1;
		border-radius: 50%;
		translate: -50% -50%;
		background: radial-gradient(circle, var(--c) 0%, var(--c) 45%, transparent 70%);
		mix-blend-mode: screen;
		animation: float ease-in-out infinite alternate;
	}
	@keyframes float {
		from {
			translate: -50% -50%;
			opacity: 0.35;
		}
		to {
			translate: calc(-50% + 3vw) calc(-50% - 6vh);
			opacity: 1;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		span {
			animation: none;
		}
	}
</style>
