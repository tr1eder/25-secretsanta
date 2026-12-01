<script lang="ts">
	import { onMount } from 'svelte';
	import { seededRandom } from '$lib/stars';

	let canvas: HTMLCanvasElement;

	// --- static landscape (seeded so SSR and hydration agree) ---
	const rand = seededRandom(2412);
	const ridgeY = (x: number) => 318 + 9 * Math.sin(x / 140) + 6 * Math.sin(x / 47 + 1);
	const snowY = (x: number) => 382 + 7 * Math.sin(x / 170 + 0.5) + 4 * Math.sin(x / 61);
	const smooth = (f: (x: number) => number) =>
		`M0,${f(0).toFixed(1)} ` +
		Array.from({ length: 81 }, (_, i) => `L${i * 20},${f(i * 20).toFixed(1)}`).join(' ') +
		' L1600,420 L0,420 Z';

	const pine = (x: number, y: number, h: number) => {
		const p = (dx: number, dy: number) => `${(x + dx * h).toFixed(1)},${(y - dy * h).toFixed(1)}`;
		return `M${p(0, 1)} L${p(0.26, 0.58)} L${p(0.13, 0.58)} L${p(0.37, 0.24)} L${p(0.19, 0.24)} L${p(0.44, 0)} L${p(-0.44, 0)} L${p(-0.19, 0.24)} L${p(-0.37, 0.24)} L${p(-0.13, 0.58)} L${p(-0.26, 0.58)} Z`;
	};
	const ridgePines: string[] = [];
	for (let x = 8; x < 1600; x += 14 + rand() * 30) {
		if (rand() < 0.22) x += 60; // clearings
		ridgePines.push(pine(x, ridgeY(x) + 3, 14 + rand() * 22));
	}
	const nearPines = [
		[40, 74],
		[92, 52],
		[1520, 62],
		[1574, 84]
	].map(([x, h]) => pine(x, snowY(x) + 6, h));
	const chalets = [1150, 1250, 1362, 1455].map((x, i) => ({
		x,
		y: snowY(x) + 3,
		s: [1, 0.8, 1.1, 0.75][i],
		lit: [true, true, i !== 2, true]
	}));

	const FAR =
		'M0,300 L40,262 L75,280 L120,228 L150,246 L195,190 L232,226 L262,205 L300,240 L345,176 L380,204 L420,150 L452,178 L478,160 L520,214 L566,186 L610,232 L660,196 L700,220 L742,170 L776,190 L812,140 L846,172 L880,150 L928,206 L970,178 L1008,124 L1030,82 L1046,52 L1058,50 L1066,62 L1074,84 L1096,120 L1124,156 L1160,136 L1196,170 L1240,148 L1290,196 L1330,170 L1376,204 L1420,160 L1460,186 L1500,150 L1540,190 L1600,170 L1600,420 L0,420 Z';
	// shaded east faces (moonlight comes from the upper left)
	const FAR_SHADE = [
		'M1058,50 L1066,62 L1074,84 L1096,120 L1124,156 L1052,300 Z',
		'M812,140 L846,172 L818,300 Z',
		'M420,150 L452,178 L424,300 Z',
		'M345,176 L380,204 L350,300 Z',
		'M195,190 L232,226 L200,300 Z',
		'M742,170 L776,190 L748,300 Z',
		'M1240,148 L1290,196 L1246,300 Z',
		'M1500,150 L1540,190 L1506,300 Z',
		'M1420,160 L1460,186 L1426,300 Z',
		'M880,150 L928,206 L886,300 Z'
	].join(' ');

	onMount(() => {
		const ctx = canvas.getContext('2d');
		if (!ctx) return;
		const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		let w = 0;
		let h = 0;
		let dpr = 1;
		type Star = { x: number; y: number; r: number; a: number; hz: number; ph: number };
		let stars: Star[] = [];
		type Meteor = { x: number; y: number; vx: number; vy: number; life: number; age: number };
		const meteors: Meteor[] = [];
		let nextMeteor = 1.2;

		const resize = () => {
			dpr = Math.min(window.devicePixelRatio || 1, 2);
			w = window.innerWidth;
			h = window.innerHeight;
			canvas.width = Math.round(w * dpr);
			canvas.height = Math.round(h * dpr);
			stars = Array.from({ length: Math.round((w * h) / 3800) }, () => ({
				x: Math.random() * w,
				y: Math.random() ** 1.4 * h * 0.8,
				r: 0.35 + Math.random() ** 4 * 1.5,
				a: 0.35 + Math.random() * 0.65,
				hz: 0.2 + Math.random() * 1.4,
				ph: Math.random() * Math.PI * 2
			}));
			if (reducedMotion) draw(0);
		};

		let t = 0;
		const draw = (dt: number) => {
			t += dt;
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			ctx.clearRect(0, 0, w, h);
			ctx.fillStyle = '#fff';
			for (const s of stars) {
				ctx.globalAlpha = s.a * (0.62 + 0.38 * Math.sin(t * s.hz * Math.PI * 2 + s.ph));
				ctx.beginPath();
				ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
				ctx.fill();
			}
			if (reducedMotion) return;
			nextMeteor -= dt;
			if (nextMeteor <= 0) {
				const dir = Math.random() < 0.5 ? -1 : 1;
				const speed = 750 + Math.random() * 450;
				const angle = (18 + Math.random() * 20) * (Math.PI / 180);
				meteors.push({
					x: w * (0.15 + Math.random() * 0.7),
					y: h * (0.02 + Math.random() * 0.3),
					vx: dir * Math.cos(angle) * speed,
					vy: Math.sin(angle) * speed,
					life: 0.6 + Math.random() * 0.5,
					age: 0
				});
				nextMeteor = 2.5 + Math.random() * 5;
			}
			for (let i = meteors.length - 1; i >= 0; i--) {
				const m = meteors[i];
				m.age += dt;
				m.x += m.vx * dt;
				m.y += m.vy * dt;
				if (m.age > m.life) {
					meteors.splice(i, 1);
					continue;
				}
				const fade = Math.sin((m.age / m.life) * Math.PI);
				const tail = 0.16;
				const g = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * tail, m.y - m.vy * tail);
				g.addColorStop(0, `rgba(255,255,255,${0.95 * fade})`);
				g.addColorStop(1, 'rgba(255,255,255,0)');
				ctx.globalAlpha = 1;
				ctx.strokeStyle = g;
				ctx.lineWidth = 1.6;
				ctx.lineCap = 'round';
				ctx.beginPath();
				ctx.moveTo(m.x, m.y);
				ctx.lineTo(m.x - m.vx * tail, m.y - m.vy * tail);
				ctx.stroke();
				ctx.globalAlpha = fade;
				ctx.beginPath();
				ctx.arc(m.x, m.y, 1.8, 0, Math.PI * 2);
				ctx.fill();
			}
		};

		resize();
		window.addEventListener('resize', resize);
		let raf = 0;
		let last = performance.now();
		const loop = (now: number) => {
			draw(Math.min(0.05, (now - last) / 1000));
			last = now;
			raf = requestAnimationFrame(loop);
		};
		if (!reducedMotion) raf = requestAnimationFrame(loop);
		return () => {
			cancelAnimationFrame(raf);
			window.removeEventListener('resize', resize);
		};
	});
</script>

<div class="night" aria-hidden="true">
	<div class="aurora">
		<span class="a1"></span>
		<span class="a2"></span>
		<span class="a3"></span>
	</div>
	<canvas bind:this={canvas}></canvas>
	<div class="moon"></div>

	<div class="sleigh">
		<svg viewBox="-150 -4 350 60">
			<defs>
				<linearGradient id="trail" x1="0" x2="1">
					<stop offset="0" stop-color="#ffd98a" stop-opacity="0" />
					<stop offset="1" stop-color="#ffe7b0" stop-opacity="0.9" />
				</linearGradient>
			</defs>
			<path d="M-150 52 Q-60 50 28 40" stroke="url(#trail)" stroke-width="2.2" fill="none" />
			<g class="sparks">
				<circle cx="-20" cy="46" r="1.4" />
				<circle cx="-62" cy="49" r="1.1" />
				<circle cx="-104" cy="51" r="0.9" />
				<circle cx="2" cy="40" r="1.2" />
			</g>
			<g class="rig">
				<path
					d="M88 22 Q104 26 112 30 L144 29 L176 28"
					fill="none"
					stroke-width="1"
					stroke="currentColor"
				/>
				{#each [112, 144, 176] as rx, i (rx)}
					<g transform="translate({rx} {30 - i})">
						<ellipse cx="0" cy="0" rx="10" ry="4.6" />
						<path d="M6 -2 L12 -9 L15 -9 L11 0 Z" />
						<ellipse cx="15.5" cy="-10" rx="4.2" ry="2.4" />
						<g stroke="currentColor" fill="none" stroke-linecap="round">
							<path
								stroke-width="1.1"
								d="M14 -12 L12 -18 M12.5 -16 L9.5 -17.5 M16 -12 L17 -18 M16.6 -16 L19.5 -17.2"
							/>
							<path stroke-width="1.6" d="M6 2 L12 7 M3.5 3 L8.5 9 M-6 2 L-12 6 M-8 2 L-13.5 8" />
							<path stroke-width="1.4" d="M-10 -1 L-13 -3.5" />
						</g>
					</g>
				{/each}
				<path d="M38 22 Q35 8 46 6 Q53 8 51 22 Z" />
				<path d="M54 22 Q55 14 62 14 Q69 14 70 22 Z" />
				<circle cx="62" cy="11.5" r="4.6" />
				<path d="M57 10 Q61 1 70 2 L72 6 Z" />
				<circle cx="72.5" cy="5.5" r="1.7" />
				<path
					d="M30 34 Q28 18 40 17 L52 21 L78 21 Q86 21 88 17 L93 17 Q93 30 84 36 L40 38 Q32 38 30 34 Z"
				/>
				<g stroke="currentColor" fill="none" stroke-linecap="round">
					<path stroke-width="2" d="M24 44 L86 44 Q97 44 99 35" />
					<path stroke-width="1.6" d="M40 38 L38 44 M76 37 L78 44" />
				</g>
			</g>
		</svg>
	</div>

	<svg class="land" viewBox="0 0 1600 420" preserveAspectRatio="xMidYMax slice">
		<defs>
			<linearGradient id="rock" gradientUnits="userSpaceOnUse" x1="0" y1="40" x2="0" y2="330">
				<stop offset="0" stop-color="#f4f6ff" />
				<stop offset="0.4" stop-color="#cdd5f7" />
				<stop offset="0.47" stop-color="#4b5390" />
				<stop offset="1" stop-color="#232a5c" />
			</linearGradient>
			<linearGradient id="snowfield" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#e6edff" />
				<stop offset="1" stop-color="#97a8d6" />
			</linearGradient>
			<filter id="window-glow" x="-200%" y="-200%" width="500%" height="500%">
				<feGaussianBlur stdDeviation="3.5" result="b" />
				<feMerge>
					<feMergeNode in="b" />
					<feMergeNode in="b" />
					<feMergeNode in="SourceGraphic" />
				</feMerge>
			</filter>
		</defs>
		<path d={FAR} fill="url(#rock)" opacity="0.92" />
		<path d={FAR_SHADE} fill="#0a0f33" opacity="0.32" />
		<path d={smooth(ridgeY)} fill="#10163d" />
		<path d={ridgePines.join(' ')} fill="#10163d" />
		<path d={smooth(snowY)} fill="url(#snowfield)" />
		{#each chalets as c, i (i)}
			<g transform="translate({c.x} {c.y}) scale({c.s})">
				<g class="smoke" style:animation-delay="{i * -1.3}s">
					<circle cx="15" cy="-52" r="4" />
					<circle cx="17" cy="-60" r="5" />
					<circle cx="14" cy="-70" r="6" />
				</g>
				<rect x="12" y="-50" width="6" height="14" fill="#221a31" />
				<rect x="-22" y="-26" width="44" height="26" fill="#3a2a40" />
				<path d="M-29 -24 L0 -47 L29 -24 Z" fill="#221a31" />
				<path d="M-31 -22 L0 -49 L31 -22 L27 -21 L0 -43 L-27 -21 Z" fill="#f1f4ff" />
				{#if c.lit}
					<g filter="url(#window-glow)" class="win" style:animation-delay="{i * 1.7}s">
						<rect x="-15" y="-18" width="9" height="9" rx="1" fill="#ffcf70" />
						<rect x="6" y="-18" width="9" height="9" rx="1" fill="#ffc35c" />
					</g>
				{:else}
					<rect x="-15" y="-18" width="9" height="9" rx="1" fill="#1d1630" />
					<rect x="6" y="-18" width="9" height="9" rx="1" fill="#1d1630" />
				{/if}
			</g>
		{/each}
		<path d={nearPines.join(' ')} fill="#0b1030" />
	</svg>
</div>

<style>
	.night {
		position: fixed;
		inset: 0;
		z-index: 0;
		overflow: hidden;
		pointer-events: none;
		background: linear-gradient(180deg, #03060f 0%, #0a1030 36%, #19214f 70%, #2c2c66 100%);
	}
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.aurora {
		position: absolute;
		inset: -10% -10% 30% -10%;
		opacity: 0.85;
	}
	.aurora span {
		position: absolute;
		border-radius: 50%;
		filter: blur(46px);
		mix-blend-mode: screen;
	}
	.a1 {
		left: 0%;
		top: 14%;
		width: 62%;
		height: 30%;
		background: radial-gradient(closest-side, rgba(45, 212, 191, 0.55), transparent);
		animation: drift-a 26s ease-in-out infinite alternate;
	}
	.a2 {
		left: 42%;
		top: 4%;
		width: 58%;
		height: 30%;
		background: radial-gradient(closest-side, rgba(139, 92, 246, 0.5), transparent);
		animation: drift-b 33s ease-in-out infinite alternate;
	}
	.a3 {
		left: 18%;
		top: 26%;
		width: 74%;
		height: 20%;
		background: radial-gradient(closest-side, rgba(74, 222, 128, 0.42), transparent);
		rotate: -7deg;
		animation: drift-c 21s ease-in-out infinite alternate;
	}
	.moon {
		position: absolute;
		top: clamp(18px, 9vh, 90px);
		left: clamp(14px, 5vw, 90px);
		width: clamp(52px, 6.5vw, 104px);
		aspect-ratio: 1;
		border-radius: 50%;
		background:
			radial-gradient(circle at 62% 38%, rgba(200, 190, 160, 0.35) 0 9%, transparent 10%),
			radial-gradient(circle at 38% 64%, rgba(200, 190, 160, 0.3) 0 13%, transparent 14%),
			radial-gradient(circle at 70% 70%, rgba(200, 190, 160, 0.25) 0 6%, transparent 7%),
			radial-gradient(circle at 35% 30%, #fffef6, #f4edd3 60%, #ddd2ad);
		box-shadow:
			0 0 30px 6px rgba(255, 246, 210, 0.35),
			0 0 140px 50px rgba(170, 190, 255, 0.12);
	}
	.sleigh {
		position: absolute;
		left: 0;
		top: 0;
		width: clamp(170px, 18vw, 260px);
		color: #ffdf9a;
		fill: #ffdf9a;
		filter: drop-shadow(0 0 6px rgba(255, 214, 130, 0.75));
		animation: fly 38s linear 2.5s infinite;
		translate: -40vw 30vh;
	}
	.sleigh .rig {
		animation: bob 1.1s ease-in-out infinite alternate;
	}
	.sleigh .sparks circle {
		fill: #fff3cf;
		animation: spark 0.9s ease-in-out infinite alternate;
	}
	.sleigh .sparks circle:nth-child(2n) {
		animation-delay: -0.45s;
	}
	.land {
		position: absolute;
		left: 0;
		bottom: 0;
		width: 100%;
		height: clamp(220px, 40vh, 420px);
	}
	.win {
		animation: flicker 7s steps(1) infinite;
	}
	.smoke {
		fill: rgba(205, 214, 245, 0.18);
		animation: smoke 6s ease-out infinite;
	}
	@keyframes drift-a {
		to {
			translate: 12% 6%;
			scale: 1.15 0.85;
		}
	}
	@keyframes drift-b {
		to {
			translate: -14% 10%;
			scale: 0.9 1.2;
		}
	}
	@keyframes drift-c {
		to {
			translate: 8% -10%;
			rotate: 4deg;
		}
	}
	@keyframes fly {
		0% {
			translate: -30vw 34vh;
			rotate: -7deg;
		}
		42% {
			translate: 112vw 8vh;
			rotate: -7deg;
		}
		100% {
			translate: 112vw 8vh;
			rotate: -7deg;
		}
	}
	@keyframes bob {
		to {
			translate: 0 3px;
		}
	}
	@keyframes spark {
		from {
			opacity: 0.2;
		}
		to {
			opacity: 1;
		}
	}
	@keyframes flicker {
		0%,
		100% {
			opacity: 1;
		}
		47% {
			opacity: 0.55;
		}
		49% {
			opacity: 1;
		}
		83% {
			opacity: 0.75;
		}
		85% {
			opacity: 1;
		}
	}
	@keyframes smoke {
		from {
			opacity: 0;
			translate: 0 6px;
		}
		30% {
			opacity: 1;
		}
		to {
			opacity: 0;
			translate: 6px -26px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.night * {
			animation: none !important;
		}
		.sleigh {
			display: none;
		}
	}
</style>
