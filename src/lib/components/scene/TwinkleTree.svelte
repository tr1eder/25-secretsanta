<script lang="ts">
	import { seededRandom } from '$lib/stars';

	type Props = { src: string; glow?: boolean };
	let { src, glow = false }: Props = $props();

	// Orange garland ribbons of tree.jpg, traced as polylines in % of the square image.
	const GARLANDS: [number, number][][] = [
		[
			[43.6, 22.5],
			[46, 22.4],
			[48, 22],
			[50, 21.5],
			[52, 21.3],
			[54.6, 21.4]
		],
		[
			[42.5, 31],
			[45, 30.8],
			[47, 30.9],
			[49, 31.2],
			[51, 31.6],
			[53, 32.3],
			[55, 32.9],
			[57, 33.2],
			[59.5, 33.6]
		],
		[
			[38.5, 45.6],
			[41, 45.5],
			[43, 45.1],
			[45, 44.8],
			[47, 44.4],
			[48.5, 44]
		],
		[
			[35, 55.4],
			[38, 55.5],
			[40, 55.9],
			[42, 56.5],
			[44, 57.1],
			[46, 57.8],
			[48, 58.5],
			[50, 59.2],
			[52, 59.8],
			[54, 60.3],
			[56, 60.7],
			[58, 61],
			[60, 61.1],
			[62, 61.1],
			[64, 61],
			[66, 60.8],
			[68, 60.6]
		],
		[
			[27.5, 63.8],
			[30, 64.3],
			[32, 65],
			[34, 65.8],
			[36, 66.6],
			[38, 67.5],
			[40, 68.5],
			[42, 69.3],
			[44, 70],
			[46, 70.6],
			[48, 71],
			[49.5, 71]
		]
	];
	// White four-point sparkles painted on the tree.
	const SPARKLES: [number, number][] = [
		[51, 19],
		[48.6, 34.4],
		[54, 52.8],
		[43.7, 66.3],
		[61.8, 53]
	];
	const TOP_STAR = { x: 50, y: 10.8 };
	const COLORS = ['#fff1b8', '#ffd36e', '#fff1b8', '#ff9e80', '#fff1b8', '#ffe28a', '#ffc2d1'];

	function along(line: [number, number][], step: number): [number, number][] {
		const out: [number, number][] = [];
		let offset = step / 2;
		for (let i = 1; i < line.length; i++) {
			const [x0, y0] = line[i - 1];
			const [x1, y1] = line[i];
			const len = Math.hypot(x1 - x0, y1 - y0);
			let s = offset;
			for (; s <= len; s += step)
				out.push([x0 + ((x1 - x0) * s) / len, y0 + ((y1 - y0) * s) / len]);
			offset = s - len;
		}
		return out;
	}

	const rand = seededRandom(1224);
	const bulbs = GARLANDS.flatMap((g) => along(g, 2.4)).map(([x, y]) => ({
		x: x.toFixed(2),
		y: y.toFixed(2),
		color: COLORS[Math.floor(rand() * COLORS.length)],
		delay: (-rand() * 4).toFixed(2),
		duration: (1.3 + rand() * 2.2).toFixed(2)
	}));
	const glints = SPARKLES.map(([x, y], i) => ({
		x,
		y,
		delay: (0.4 + i * 1.3 + rand()).toFixed(2),
		duration: (4.5 + rand() * 3).toFixed(2)
	}));
</script>

<div class="tree" class:glow>
	{#snippet halo()}
		<div class="halo" style:left="{TOP_STAR.x}%" style:top="{TOP_STAR.y}%">
			<span class="rays"></span>
			<span class="core"></span>
		</div>
	{/snippet}
	<!-- behind a cut-out tree the rays shine from behind it; an opaque image needs them on top -->
	{#if glow}
		<div class="aura"></div>
		{@render halo()}
	{/if}
	<img {src} alt="Weihnachtsbaum mit Geschenken" draggable="false" />
	{#if !glow}{@render halo()}{/if}
	{#each bulbs as b, i (i)}
		<span
			class="bulb"
			style:left="{b.x}%"
			style:top="{b.y}%"
			style:--c={b.color}
			style:animation-delay="{b.delay}s"
			style:animation-duration="{b.duration}s"
		></span>
	{/each}
	{#each glints as g, i (i)}
		<svg
			class="glint"
			viewBox="0 0 24 24"
			style:left="{g.x}%"
			style:top="{g.y}%"
			style:animation-delay="{g.delay}s"
			style:animation-duration="{g.duration}s"
			aria-hidden="true"
		>
			<path
				d="M12 0C12.8 8.6 15.4 11.2 24 12 15.4 12.8 12.8 15.4 12 24 11.2 15.4 8.6 12.8 0 12 8.6 11.2 11.2 8.6 12 0Z"
			/>
		</svg>
	{/each}
	{#if glow}<span class="bloom" style:left="{TOP_STAR.x}%" style:top="{TOP_STAR.y}%"></span>{/if}
</div>

<style>
	.tree {
		--ray: rgba(236, 168, 52, 0.3);
		--core: rgba(255, 204, 92, 0.6);
		position: relative;
		width: 100%;
		container-type: inline-size;
		user-select: none;
		-webkit-user-select: none;
	}
	.tree.glow {
		--ray: rgba(255, 226, 150, 0.3);
		--core: rgba(255, 222, 140, 0.95);
	}
	.tree img {
		position: relative;
		display: block;
		width: 100%;
		height: auto;
	}
	.aura {
		position: absolute;
		inset: 0 -8% -2%;
		background: radial-gradient(
			closest-side at 50% 54%,
			rgba(255, 190, 110, 0.34),
			rgba(255, 160, 90, 0.12) 58%,
			transparent
		);
		animation: breathe 7s ease-in-out infinite;
	}
	.halo {
		position: absolute;
		width: 42%;
		aspect-ratio: 1;
		transform: translate(-50%, -50%);
	}
	.rays {
		position: absolute;
		inset: 0;
		border-radius: 50%;
		background: repeating-conic-gradient(
			transparent 0deg 6deg,
			var(--ray) 9deg 12deg,
			transparent 15deg 22.5deg
		);
		-webkit-mask: radial-gradient(closest-side, #000 14%, transparent 100%);
		mask: radial-gradient(closest-side, #000 14%, transparent 100%);
		animation: spin 60s linear infinite;
	}
	.core {
		position: absolute;
		inset: 30%;
		border-radius: 50%;
		background: radial-gradient(closest-side, var(--core), transparent);
		animation: pulse 3.4s ease-in-out infinite;
	}
	.bulb {
		position: absolute;
		width: 1.2%;
		aspect-ratio: 1;
		border-radius: 50%;
		translate: -50% -50%;
		background: radial-gradient(circle, #fff 0 30%, var(--c) 62%);
		box-shadow:
			0 0 0.7cqw 0.2cqw var(--c),
			0 0 2.6cqw 0.7cqw color-mix(in srgb, var(--c) 45%, transparent);
		animation: twinkle ease-in-out infinite alternate;
	}
	.glint {
		position: absolute;
		width: 4.4%;
		translate: -50% -50%;
		scale: 0;
		fill: #fff;
		filter: drop-shadow(0 0 0.6cqw rgba(255, 255, 255, 0.95));
		animation: glint ease-out infinite;
	}
	.bloom {
		position: absolute;
		width: 13%;
		aspect-ratio: 1;
		translate: -50% -50%;
		border-radius: 50%;
		background: radial-gradient(
			closest-side,
			rgba(255, 244, 200, 0.7),
			rgba(255, 210, 120, 0.22) 55%,
			transparent
		);
		mix-blend-mode: screen;
		animation: pulse 3.4s ease-in-out infinite;
	}
	@keyframes twinkle {
		from {
			opacity: 0.22;
			scale: 0.7;
		}
		to {
			opacity: 1;
			scale: 1.1;
		}
	}
	@keyframes glint {
		0% {
			scale: 0;
			rotate: 0deg;
			opacity: 0;
		}
		5% {
			scale: 1;
			opacity: 1;
		}
		12% {
			scale: 0;
			rotate: 90deg;
			opacity: 0;
		}
		100% {
			scale: 0;
			opacity: 0;
		}
	}
	@keyframes pulse {
		0%,
		100% {
			opacity: 0.7;
			scale: 0.9;
		}
		50% {
			opacity: 1;
			scale: 1.08;
		}
	}
	@keyframes spin {
		to {
			rotate: 360deg;
		}
	}
	@keyframes breathe {
		0%,
		100% {
			opacity: 0.8;
		}
		50% {
			opacity: 1;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.tree * {
			animation: none !important;
		}
		.glint {
			display: none;
		}
	}
</style>
