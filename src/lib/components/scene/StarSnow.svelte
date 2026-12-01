<script lang="ts">
	import { onMount } from 'svelte';
	import { makeStarSprites } from '$lib/stars';

	type Props = {
		/** flakes for a 1440x900 area; scaled with the canvas area */
		count?: number;
		colors?: string[];
		glow?: number;
		shadow?: string;
		minSize?: number;
		maxSize?: number;
		speed?: number;
		/** flakes swerve around the pointer */
		interactive?: boolean;
		fixed?: boolean;
		z?: number;
	};
	let {
		count = 160,
		colors = ['#ffffff'],
		glow = 0,
		shadow = '',
		minSize = 2,
		maxSize = 16,
		speed = 1,
		interactive = false,
		fixed = true,
		z = 0
	}: Props = $props();

	let canvas: HTMLCanvasElement;

	type Flake = {
		x: number;
		y: number;
		vx: number;
		vy: number;
		size: number;
		fall: number;
		rot: number;
		spin: number;
		sway: number;
		swayHz: number;
		phase: number;
		sprite: number;
		alpha: number;
	};

	onMount(() => {
		const ctx = canvas.getContext('2d');
		if (!ctx) return;
		const sprites = makeStarSprites(24, colors, { glow, shadow });
		const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		let w = 0;
		let h = 0;
		let dpr = 1;
		let flakes: Flake[] = [];

		const make = (anywhere: boolean): Flake => {
			const depth = Math.random() ** 1.8; // mostly small, distant flakes; a few big, close ones
			const size = minSize + depth * (maxSize - minSize);
			return {
				x: Math.random() * w,
				y: anywhere ? Math.random() * h : -maxSize - Math.random() * 60,
				vx: 0,
				vy: 0,
				size,
				fall: (20 + depth * 62) * speed * (0.75 + Math.random() * 0.5),
				rot: Math.random() * Math.PI * 2,
				spin: ((Math.random() < 0.5 ? -1 : 1) * Math.PI * 2) / (5 + Math.random() * 35),
				sway: 4 + Math.random() * 14 * (0.4 + depth),
				swayHz: 0.12 + Math.random() * 0.3,
				phase: Math.random() * Math.PI * 2,
				sprite: (Math.random() * sprites.length) | 0,
				alpha: 0.45 + depth * 0.55
			};
		};

		const pointer = { x: -1e4, y: -1e4 };
		const onPointer = (e: PointerEvent) => {
			const r = canvas.getBoundingClientRect();
			pointer.x = e.clientX - r.left;
			pointer.y = e.clientY - r.top;
		};
		const onLeave = () => {
			pointer.x = pointer.y = -1e4;
		};

		let t = 0;
		const draw = (dt: number) => {
			t += dt;
			ctx.setTransform(1, 0, 0, 1, 0, 0);
			ctx.clearRect(0, 0, canvas.width, canvas.height);
			const damp = Math.exp(-2.2 * dt);
			for (const f of flakes) {
				if (interactive) {
					const dx = f.x - pointer.x;
					const dy = f.y - pointer.y;
					const d = Math.hypot(dx, dy);
					if (d < 110 && d > 0.1) {
						const push = (1 - d / 110) * 1400 * dt;
						f.vx += (dx / d) * push;
						f.vy += (dy / d) * push * 0.6;
					}
				}
				f.vx *= damp;
				f.vy *= damp;
				f.x += f.vx * dt;
				f.y += (f.fall + f.vy) * dt;
				f.rot += f.spin * dt;
				if (f.y - f.size > h) Object.assign(f, make(false));
				if (f.x < -40) f.x += w + 80;
				else if (f.x > w + 40) f.x -= w + 80;

				const x = f.x + Math.sin(t * f.swayHz * Math.PI * 2 + f.phase) * f.sway;
				const s = sprites[f.sprite];
				const d = f.size * s.scale;
				const c = Math.cos(f.rot) * dpr;
				const sn = Math.sin(f.rot) * dpr;
				ctx.setTransform(c, sn, -sn, c, x * dpr, f.y * dpr);
				ctx.globalAlpha = f.alpha;
				ctx.drawImage(s.canvas, -d / 2, -d / 2, d, d);
			}
		};

		const resize = () => {
			const r = canvas.getBoundingClientRect();
			dpr = Math.min(window.devicePixelRatio || 1, 2);
			w = r.width;
			h = r.height;
			canvas.width = Math.max(1, Math.round(w * dpr));
			canvas.height = Math.max(1, Math.round(h * dpr));
			const target = Math.round(count * Math.min(1.6, Math.max(0.35, (w * h) / (1440 * 900))));
			while (flakes.length < target) flakes.push(make(true));
			flakes.length = target;
			if (reducedMotion) draw(0);
		};

		const ro = new ResizeObserver(resize);
		ro.observe(canvas);
		resize();

		let raf = 0;
		let last = performance.now();
		const loop = (now: number) => {
			draw(Math.min(0.05, (now - last) / 1000));
			last = now;
			raf = requestAnimationFrame(loop);
		};
		if (!reducedMotion) {
			raf = requestAnimationFrame(loop);
			if (interactive) {
				window.addEventListener('pointermove', onPointer, { passive: true });
				document.addEventListener('pointerleave', onLeave);
			}
		}

		return () => {
			cancelAnimationFrame(raf);
			ro.disconnect();
			window.removeEventListener('pointermove', onPointer);
			document.removeEventListener('pointerleave', onLeave);
		};
	});
</script>

<canvas
	bind:this={canvas}
	class="star-snow"
	style:position={fixed ? 'fixed' : 'absolute'}
	style:z-index={z}
	aria-hidden="true"
></canvas>

<style>
	.star-snow {
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
		display: block;
	}
</style>
