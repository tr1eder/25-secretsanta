<script lang="ts">
	import { onMount } from 'svelte';
	import { makeStarSprites } from '$lib/stars';

	let canvas: HTMLCanvasElement;
	let shaking = $state(false);
	let impulse: (strength: number, dx?: number, dy?: number) => void = () => {};

	function shake(strength = 1) {
		impulse(strength);
		shaking = false;
		requestAnimationFrame(() => (shaking = true));
	}

	// dragging the globe sloshes the "liquid" against the drag direction
	let drag: { x: number; y: number; moved: number } | null = null;
	function onPointerDown(e: PointerEvent) {
		drag = { x: e.clientX, y: e.clientY, moved: 0 };
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
	}
	function onPointerMove(e: PointerEvent) {
		if (!drag) return;
		const dx = e.clientX - drag.x;
		const dy = e.clientY - drag.y;
		drag = { x: e.clientX, y: e.clientY, moved: drag.moved + Math.hypot(dx, dy) };
		impulse(0, -dx / 260, -dy / 260);
	}
	function onPointerUp() {
		if (drag && drag.moved < 12) shake();
		drag = null;
	}

	onMount(() => {
		const ctx = canvas.getContext('2d');
		if (!ctx) return;
		const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		const sprites = makeStarSprites(
			20,
			['#ffffff', '#ffffff', '#fff7de', '#ffd76a', '#ffffff', '#ffe7a0'],
			{ glow: 1.5 }
		);
		// everything in globe units: the sphere is the circle centre (0.5, 0.5), radius 0.5
		const RMAX = 0.475;
		const G = 0.085;
		const DRAG = 1.5;
		type P = {
			x: number;
			y: number;
			vx: number;
			vy: number;
			rot: number;
			spin: number;
			size: number;
			sprite: number;
			floor: number;
			rest: number;
			restFor: number;
			phase: number;
		};
		const spawnTop = (p: P) => {
			p.y = 0.07 + Math.random() * 0.1;
			const half = Math.sqrt(Math.max(0, RMAX ** 2 - (p.y - 0.5) ** 2));
			p.x = 0.5 + (Math.random() * 2 - 1) * half * 0.9;
			p.vx = p.vy = 0;
			p.rest = -1;
		};
		const particles: P[] = Array.from({ length: 260 }, () => {
			const p: P = {
				x: 0.5,
				y: 0.5,
				vx: 0,
				vy: 0,
				rot: Math.random() * Math.PI * 2,
				spin: (Math.random() * 2 - 1) * 4,
				size: 2.5 + Math.random() ** 2.2 * 8,
				sprite: (Math.random() * sprites.length) | 0,
				floor: 0.855 + Math.random() * 0.07,
				rest: 0,
				restFor: 2 + Math.random() * 12,
				phase: Math.random() * Math.PI * 2
			};
			// start settled on the snowy floor, so the first shake whirls everything up
			p.y = p.floor;
			const half = Math.sqrt(Math.max(0, RMAX ** 2 - (p.y - 0.5) ** 2));
			p.x = 0.5 + (Math.random() * 2 - 1) * half;
			return p;
		});

		let swirl = 0;
		let turbulence = 0;
		impulse = (strength, dx = 0, dy = 0) => {
			if (reducedMotion) return;
			if (strength) {
				swirl += (Math.random() < 0.5 ? -1 : 1) * (2.6 + Math.random() * 1.4) * strength;
				turbulence = Math.max(turbulence, 0.45 * strength);
			} else {
				swirl += dx * 8;
				turbulence = Math.min(0.45, turbulence + Math.hypot(dx, dy) * 1.5);
			}
			for (const p of particles) {
				p.rest = -1;
				const a = Math.random() * Math.PI * 2;
				const m = strength * (0.3 + Math.random() * 0.8);
				p.vx += Math.cos(a) * m + dx * (0.6 + Math.random());
				p.vy += Math.sin(a) * m - strength * 0.45 + dy * (0.6 + Math.random());
			}
		};

		let D = 0;
		let dpr = 1;
		const resize = () => {
			dpr = Math.min(window.devicePixelRatio || 1, 2);
			D = canvas.clientWidth;
			canvas.width = Math.round(D * dpr);
			canvas.height = Math.round(D * dpr);
			if (reducedMotion) draw(0);
		};

		let time = 0;
		const draw = (dt: number) => {
			time += dt;
			const relax = 1 - Math.exp(-DRAG * dt);
			swirl *= Math.exp(-0.55 * dt);
			turbulence *= Math.exp(-0.45 * dt);
			const calm = Math.abs(swirl) < 0.6 && turbulence < 0.05;
			ctx.setTransform(1, 0, 0, 1, 0, 0);
			ctx.clearRect(0, 0, canvas.width, canvas.height);
			for (const p of particles) {
				if (p.rest >= 0) {
					p.rest += dt;
					if (calm && p.rest > p.restFor) spawnTop(p);
				} else {
					// swirl = exact rotation about the centre (Euler steps would fling glitter onto the glass);
					// the core spins faster than the rim, which shears clumps into spirals
					const dx0 = p.x - 0.5;
					const dy0 = p.y - 0.5;
					const ang = swirl * dt * (1.25 - 0.85 * Math.min(1, Math.hypot(dx0, dy0) / RMAX));
					const ca = Math.cos(ang);
					const sa = Math.sin(ang);
					p.x = 0.5 + dx0 * ca - dy0 * sa;
					p.y = 0.5 + dx0 * sa + dy0 * ca;
					// own motion relaxes towards a divergence-free turbulent flow, plus slow sinking
					const fx =
						turbulence *
						(Math.sin(p.y * 9 + time * 1.7 + p.phase) +
							0.6 * Math.sin(p.y * 23 - time * 2.3 + p.phase * 2));
					const fy =
						turbulence *
						0.8 *
						(Math.cos(p.x * 8 + time * 1.3 + p.phase) +
							0.6 * Math.cos(p.x * 21 + time * 2.1 - p.phase));
					p.vx += (fx - p.vx) * relax;
					p.vy += (fy - p.vy) * relax + G * dt;
					p.x += p.vx * dt;
					p.y += p.vy * dt;
					const r = Math.hypot(p.x - 0.5, p.y - 0.5);
					if (r > RMAX) {
						const nx = (p.x - 0.5) / r;
						const ny = (p.y - 0.5) / r;
						p.x = 0.5 + nx * RMAX;
						p.y = 0.5 + ny * RMAX;
						const vn = p.vx * nx + p.vy * ny;
						if (vn > 0) {
							p.vx -= 1.3 * vn * nx;
							p.vy -= 1.3 * vn * ny;
						}
					}
					if (p.y >= p.floor) {
						p.y = p.floor;
						if (calm) {
							p.rest = 0;
							p.vx = p.vy = 0;
						} else p.vy = Math.min(p.vy, 0);
					}
					p.rot +=
						p.spin * dt * (0.4 + Math.min(2, (Math.abs(swirl) * 0.3 + Math.hypot(p.vx, p.vy)) * 6));
				}
				const s = sprites[p.sprite];
				const size = ((p.size * D) / 520) * s.scale;
				const c = Math.cos(p.rot) * dpr;
				const sn = Math.sin(p.rot) * dpr;
				ctx.setTransform(c, sn, -sn, c, p.x * D * dpr, p.y * D * dpr);
				ctx.globalAlpha = p.rest >= 0 ? 0.85 : 1;
				ctx.drawImage(s.canvas, -size / 2, -size / 2, size, size);
			}
		};

		const ro = new ResizeObserver(resize);
		ro.observe(canvas);
		resize();
		let raf = 0;
		let last = performance.now();
		const loop = (now: number) => {
			draw(Math.min(0.04, (now - last) / 1000));
			last = now;
			raf = requestAnimationFrame(loop);
		};
		let timer = 0;
		if (!reducedMotion) {
			raf = requestAnimationFrame(loop);
			timer = window.setTimeout(() => shake(1.1), 700);
		}
		return () => {
			cancelAnimationFrame(raf);
			clearTimeout(timer);
			ro.disconnect();
		};
	});
</script>

<div class="globe-wrap">
	<div
		class="globe"
		class:shaking
		role="button"
		tabindex="0"
		aria-label="Schneekugel schütteln"
		onpointerdown={onPointerDown}
		onpointermove={onPointerMove}
		onpointerup={onPointerUp}
		onpointercancel={() => (drag = null)}
		onkeydown={(e) => {
			if (e.key === 'Enter' || e.key === ' ') {
				e.preventDefault();
				shake();
			}
		}}
		onanimationend={() => (shaking = false)}
	>
		<div class="sphere">
			<div class="inside">
				<div class="floor"></div>
				<img src="/tree-cutout.webp" alt="Weihnachtsbaum mit Geschenken" draggable="false" />
				<canvas bind:this={canvas}></canvas>
			</div>
			<div class="glass"></div>
		</div>
		<svg class="base" viewBox="0 0 400 132" aria-hidden="true">
			<defs>
				<linearGradient id="globe-wood" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stop-color="#6b2f1d" />
					<stop offset="1" stop-color="#2b120b" />
				</linearGradient>
				<linearGradient id="globe-brass" x1="0" y1="0" x2="1" y2="0">
					<stop offset="0" stop-color="#9c6b22" />
					<stop offset="0.35" stop-color="#f6d98c" />
					<stop offset="0.55" stop-color="#d9a441" />
					<stop offset="1" stop-color="#8a5a1a" />
				</linearGradient>
			</defs>
			<path d="M58 6 Q200 -14 342 6 L354 30 Q200 10 46 30 Z" fill="url(#globe-brass)" />
			<path d="M46 30 Q200 10 354 30 L374 108 Q200 128 26 108 Z" fill="url(#globe-wood)" />
			<path d="M46 30 Q200 10 354 30" stroke="#f3d48a" stroke-width="2" fill="none" opacity="0.8" />
			<path d="M26 108 Q200 128 374 108 L382 120 Q200 142 18 120 Z" fill="url(#globe-brass)" />
			<rect x="122" y="52" width="156" height="44" rx="10" fill="url(#globe-brass)" />
			<rect
				x="127"
				y="57"
				width="146"
				height="34"
				rx="7"
				fill="none"
				stroke="#7a4a14"
				stroke-width="1"
			/>
			<text x="200" y="83" text-anchor="middle" class="plaque">Wichteln 2026</text>
		</svg>
	</div>
	<p class="hint">klick mich &mdash; ich bin eine Schneekugel</p>
</div>

<style>
	.globe-wrap {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding-top: 0.5rem;
		user-select: none;
		-webkit-user-select: none;
	}
	.globe {
		position: relative;
		width: min(100%, 520px);
		cursor: grab;
		touch-action: none;
		outline: none;
		transform-origin: 50% 92%;
	}
	.globe:active {
		cursor: grabbing;
	}
	.globe:focus-visible .glass {
		box-shadow:
			0 0 0 3px rgba(255, 224, 150, 0.9),
			inset -18px -26px 50px rgba(10, 20, 60, 0.35);
	}
	.globe.shaking {
		animation: shake 0.95s cubic-bezier(0.36, 0.07, 0.19, 0.97);
	}
	.sphere {
		position: relative;
		width: 100%;
		aspect-ratio: 1;
		border-radius: 50%;
		filter: drop-shadow(0 30px 40px rgba(0, 0, 0, 0.45));
	}
	.inside {
		position: absolute;
		inset: 0;
		border-radius: 50%;
		overflow: hidden;
		background:
			radial-gradient(circle at 50% 62%, rgba(255, 214, 150, 0.35), transparent 45%),
			radial-gradient(circle at 50% 30%, #3557ad 0%, #1f3175 48%, #111a45 100%);
	}
	.inside img {
		position: absolute;
		left: 3%;
		top: 3.5%;
		width: 94%;
		pointer-events: none;
	}
	.floor {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		height: 12%;
		background: linear-gradient(#dbe5fb, #a6b7e2);
	}
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.glass {
		position: absolute;
		inset: 0;
		border-radius: 50%;
		pointer-events: none;
		background:
			radial-gradient(ellipse 26% 18% at 31% 22%, rgba(255, 255, 255, 0.5), transparent 70%),
			radial-gradient(ellipse 7% 5% at 70% 80%, rgba(255, 255, 255, 0.35), transparent 70%),
			radial-gradient(
				circle,
				transparent 64%,
				rgba(255, 255, 255, 0.08) 69%,
				rgba(255, 255, 255, 0.3) 70.6%,
				transparent 71%
			);
		box-shadow:
			inset 0 0 0 2px rgba(255, 255, 255, 0.28),
			inset -18px -26px 50px rgba(10, 20, 60, 0.35),
			inset 14px 18px 40px rgba(255, 255, 255, 0.16);
	}
	.glass::after {
		content: '';
		position: absolute;
		inset: 6%;
		border-radius: 50%;
		border-right: 3px solid rgba(255, 255, 255, 0.32);
		rotate: 18deg;
		filter: blur(1px);
	}
	.base {
		position: relative;
		display: block;
		width: 76%;
		margin: -10% auto 0;
		filter: drop-shadow(0 18px 18px rgba(0, 0, 0, 0.45));
	}
	.plaque {
		font-family: 'Great Vibes', cursive;
		font-size: 27px;
		fill: #4a1f0e;
	}
	.hint {
		margin-top: 0.9rem;
		font-family: 'Great Vibes', cursive;
		font-size: 1.6rem;
		color: rgba(255, 238, 205, 0.8);
		animation: hint 3.2s ease-in-out infinite;
	}
	@keyframes shake {
		10% {
			rotate: -8deg;
		}
		24% {
			rotate: 7deg;
		}
		38% {
			rotate: -5deg;
		}
		52% {
			rotate: 4deg;
		}
		68% {
			rotate: -2deg;
		}
		84% {
			rotate: 1deg;
		}
		100% {
			rotate: 0deg;
		}
	}
	@keyframes hint {
		0%,
		100% {
			opacity: 0.55;
		}
		50% {
			opacity: 1;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.globe.shaking,
		.hint {
			animation: none;
		}
	}
</style>
