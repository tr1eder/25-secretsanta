<script lang="ts">
	// A swagged string of fairy lights across the top of the page.
	const SWAG = 400;
	const sagAt = (x: number) => {
		const u = (x % SWAG) / SWAG;
		return 4 + 46 * 4 * u * (1 - u);
	};
	const wire = Array.from(
		{ length: 161 },
		(_, i) => `${i ? 'L' : 'M'}${i * 10},${sagAt(i * 10).toFixed(1)}`
	).join(' ');
	const COLORS = ['#e8443a', '#f6c445', '#2fa36b', '#3a8ee8', '#f08bd0'];
	const bulbs = Array.from({ length: 40 }, (_, i) => {
		const x = 20 + i * 40;
		return { x, y: sagAt(x), color: COLORS[i % COLORS.length], delay: (i * 0.17).toFixed(2) };
	});
</script>

<svg class="garland" viewBox="0 0 1600 80" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
	<path d={wire} stroke="#2f3a2c" stroke-width="2" fill="none" />
	{#each bulbs as b (b.x)}
		<g transform="translate({b.x} {b.y})">
			<g class="bulb" style:--c={b.color} style:animation-delay="{b.delay}s, {b.delay}s">
				<rect x="-3.5" y="-1" width="7" height="7" rx="1.5" fill="#3d4838" />
				<ellipse cx="0" cy="14" rx="6.5" ry="9.5" fill={b.color} class="glass" />
				<ellipse cx="-2.2" cy="11" rx="1.6" ry="3.6" fill="#fff" opacity="0.55" />
			</g>
		</g>
	{/each}
</svg>

<style>
	.garland {
		position: absolute;
		top: 0;
		left: 0;
		width: 100%;
		height: 80px;
		z-index: 1;
		pointer-events: none;
		overflow: visible;
	}
	.bulb {
		transform-box: fill-box;
		transform-origin: 50% 0;
		animation:
			swing 3.4s ease-in-out infinite alternate,
			blink 2.6s ease-in-out infinite;
	}
	.glass {
		filter: drop-shadow(0 0 6px var(--c));
	}
	@keyframes swing {
		from {
			rotate: -7deg;
		}
		to {
			rotate: 7deg;
		}
	}
	@keyframes blink {
		0%,
		100% {
			opacity: 1;
		}
		50% {
			opacity: 0.45;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.bulb {
			animation: none;
		}
	}
</style>
