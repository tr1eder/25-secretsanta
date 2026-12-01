<script lang="ts">
	import '@fontsource-variable/fraunces/soft.css';
	import '@fontsource/great-vibes';
	import { Input } from '$lib/components/ui/input';
	import { Button } from '$lib/components/ui/button';
	import { deserialize } from '$app/forms';
	import { dev } from '$app/environment';
	import { page } from '$app/state';
	import Eye from '@lucide/svelte/icons/eye';
	import EyeOff from '@lucide/svelte/icons/eye-off';
	import { makeStarDataUri } from '$lib/stars';
	import Bokeh from '$lib/components/scene/Bokeh.svelte';
	import Garland from '$lib/components/scene/Garland.svelte';
	import LookSwitcher from '$lib/components/scene/LookSwitcher.svelte';
	import NightSky from '$lib/components/scene/NightSky.svelte';
	import SnowGlobe from '$lib/components/scene/SnowGlobe.svelte';
	import StarSnow from '$lib/components/scene/StarSnow.svelte';
	import TwinkleTree from '$lib/components/scene/TwinkleTree.svelte';

	const GIFT_RED = '#a11e2c';
	const DARK_RED = '#830f10';
	const RIBBON = '#e48f4f';

	// Proposed looks, switchable via ?v=night|globe|cozy until one is picked.
	const LOOKS = ['night', 'globe', 'cozy'] as const;
	type Look = (typeof LOOKS)[number];
	const look: Look = $derived.by(() => {
		const v = page.url.searchParams.get('v') as Look;
		return LOOKS.includes(v) ? v : 'night';
	});
	$effect(() => {
		document.documentElement.dataset.look = look;
	});

	const giftStar = makeStarDataUri(0.1);
	const SPARK_PATH =
		'M12 0C12.8 8.6 15.4 11.2 24 12 15.4 12.8 12.8 15.4 12 24 11.2 15.4 8.6 12.8 0 12 8.6 11.2 11.2 8.6 12 0Z';
	const SPARKS = [
		{ x: -2, y: 12, size: 0.3, delay: 0 },
		{ x: 20, y: -6, size: 0.2, delay: 1.1 },
		{ x: 57, y: -4, size: 0.24, delay: 2.3 },
		{ x: 99, y: 8, size: 0.28, delay: 0.6 },
		{ x: 76, y: 96, size: 0.18, delay: 1.7 },
		{ x: 33, y: 98, size: 0.16, delay: 2.9 }
	];

	const { data } = $props() as { data?: { qname?: string; qpwd?: string } };

	// User state
	let name = $state(data?.qname ?? '');
	let password = $state(data?.qpwd ?? '');
	let showPassword = $state(false);

	// Result state
	let answer = $state('');
	let lidGroup: SVGGElement | null = null;
	let animLidPos = $state({ x: 0, y: 0, rot: 0 });
	const LID_PIVOT = { cx: 110, cy: 72 };

	// Admin state
	let showAdmin = $state(false);
	let adminPwd = $state('');
	let admAddParticipant = $state('');
	let participants: string[] = $state([]);
	let hoveredIndex = $state(-1);
	let adminNewMatching = $state<{ W: string; CIPHER: string }[]>([]);

	function toggleAdmin() {
		showAdmin = !showAdmin;
	}

	function translateLid(x: number, y: number) {
		return `${x + animLidPos.x} ${y + animLidPos.y}`;
	}

	function sleep(ms: number) {
		return new Promise((r) => setTimeout(r, ms));
	}

	async function animateLid() {
		// wiggle left/right then lift
		const seq = [
			{ x: 1, y: 0, rot: 0 },
			{ x: -0.3, y: 0, rot: 0 },
			{ x: 0.5, y: 0, rot: 0 },
			{ x: -0.5, y: 0, rot: 0 },
			{ x: 1, y: 0, rot: 1 },
			{ x: -2, y: 0, rot: -5 },
			{ x: 1, y: -3, rot: 4 },
			{ x: -2, y: 0, rot: 0 },
			{ x: 1, y: 0, rot: 1 },
			{ x: -1, y: 0, rot: 0 },
			{ x: 1, y: 0, rot: 1 },
			{ x: -4, y: 0, rot: -1 },
			{ x: 5, y: 0, rot: -2 },
			{ x: -6, y: 0, rot: 2 },
			{ x: 8, y: 0, rot: -4 },
			{ x: -5, y: 0, rot: 0 },
			{ x: 4, y: 0, rot: 6 },
			{ x: -7, y: 0, rot: -3 },
			{ x: 14, y: -1, rot: 3 },
			{ x: -11, y: 0, rot: -4 },
			{ x: 10, y: -10, rot: 3 },
			{ x: 7, y: -15, rot: -8 },
			{ x: -5, y: -20, rot: 7 },
			{ x: 20, y: -40, rot: 9 } // final open
		];
		for (const step of seq) {
			animLidPos = step;
			await sleep(100);
		}
	}

	async function handleSubmit(event: Event) {
		event.preventDefault();
		if (name === '' || password === '') {
			alert('Please fill out both fields');
			return;
		}

		// call the server-side action
		const formData = new FormData();
		formData.append('name', name);
		formData.append('password', password);
		const response = await fetch(`?/wichtelkind`, {
			method: 'POST',
			body: formData
		});
		const data = deserialize(await response.text());

		if (data.type === 'success') {
			if (data.data?.error) {
				alert(data.data.error.toString());
				return;
			}
			const wichtelkind = data.data?.wichtelkind as string | false;
			if (!wichtelkind) {
				alert('Incorrect name or password');
				return;
			}
			// answer = `You're the Secret Santa of ${wichtelkind}.`;
			answer = wichtelkind;
			await animateLid();
		} else if (data.type === 'failure') {
			alert(data.data?.message?.toString() || 'Unknown error');
		} else {
			alert('Unknown error');
		}
	}

	async function handleAdminSubmit(event: Event) {
		event.preventDefault();
		const formData = new FormData();
		formData.append('adminPwd', adminPwd);
		formData.append('participants', JSON.stringify(participants));
		fetch('?/adminComputeSantas', {
			method: 'POST',
			body: formData
		})
			.then((response) => response.text())
			.then((serialized) => {
				const data = deserialize(serialized);
				if (data.type === 'success') {
					if (data.data?.error) {
						alert(data.data.error.toString());
						return;
					}
					const matching = data.data?.matching as { W: string; CIPHER: string }[];
					adminNewMatching = matching;
				} else if (data.type === 'failure') {
					alert(data.data?.message?.toString() || 'Unknown error');
				} else {
					alert('Unknown error');
				}
			});
	}

	function handleAddParticipant(event: Event) {
		event.preventDefault();
		if (admAddParticipant === '') return;
		participants = [...participants, admAddParticipant];
		admAddParticipant = '';
	}

	function getMatchURL(match: { W: string; CIPHER: string }): string {
		const baseUrl = window.location.origin + window.location.pathname;
		const url = new URL(baseUrl);
		url.searchParams.append('name', match.W);
		url.searchParams.append('password', match.CIPHER);
		return url.toString();
	}
</script>

<div class="page look-{look}">
	{#if look === 'night'}
		<NightSky />
	{:else if look === 'globe'}
		<Bokeh />
	{:else}
		<Garland />
	{/if}

	<header class="title-row my-6 text-4xl font-bold sm:text-5xl md:text-6xl lg:text-7xl">
		<div class="title-wrap">
			<h1 class="title"><span class="t-main">Secret Santa</span> <span class="t-year">2026</span></h1>
			{#if look !== 'cozy'}
				{#each SPARKS as s, i (i)}
					<svg
						class="spark"
						viewBox="0 0 24 24"
						style:left="{s.x}%"
						style:top="{s.y}%"
						style:width="{s.size}em"
						style:animation-delay="{s.delay}s"
						aria-hidden="true"
					>
						<path d={SPARK_PATH} />
					</svg>
				{/each}
			{/if}
		</div>
		<button onclick={toggleAdmin} class="admin-toggle text-xl sm:text-2xl md:text-3xl lg:text-4xl"
			>🎅🎄</button
		>
	</header>
	<div class="two-col">
		<div class="left">
			{#if look === 'globe'}
				<SnowGlobe />
			{:else}
				<TwinkleTree
					src={look === 'night' ? '/tree-cutout.webp' : '/tree.jpg'}
					glow={look === 'night'}
				/>
			{/if}
		</div>
		<div class="right">
			<p>Wir wichteln wieder &mdash; und so geht's:</p>

			<form onsubmit={handleSubmit} class="space-y-4">
				<div class="flex space-x-2">
					<Input
						id="name"
						type="text"
						bind:value={name}
						placeholder="Name"
						class="mt-1 block w-1/2 border-0 bg-orange-100"
					/>

					<div class="relative mt-1 w-1/2">
						<Input
							id="password"
							type={showPassword ? 'text' : 'password'}
							bind:value={password}
							placeholder="Password"
							class="block w-full border-0 bg-orange-100 pr-10"
						/>
						<button
							type="button"
							class="absolute right-2 top-1/2 -translate-y-1/2 p-1"
							aria-label={showPassword ? 'Hide password' : 'Show password'}
							onclick={() => (showPassword = !showPassword)}
						>
							<!-- icon shows the current state: crossed-out eye while the password is hidden -->
							{#if showPassword}
								<Eye class="h-5 w-5" />
							{:else}
								<EyeOff class="h-5 w-5" />
							{/if}
						</button>
					</div>
					<Button
						id="submit"
						type="submit"
						class="mt-1 {name !== '' && password !== ''
							? 'block'
							: 'hidden'} w-1/5 cursor-pointer bg-red-900">Submit</Button
					>
				</div>
			</form>

			<p class="mt-3">
				1. Login: Benutzername und Passwort oben eintragen, falls noch nicht geschehen. Submit →
				Wichtelkind erfahren.
			</p>
			<p class="mt-1">
				2. Regeln: 1 Geschenk, unter 50 CHF, eingepackt und angeschrieben, so, dass der Absender
				unerkannt bleibt.
			</p>
			<p class="mt-1">3. Finale: Wir raten gemeinsam am Heilig Abend 24.12.</p>

			<!-- Old Answer (rendered plainly in a rounded div) -->
			<!-- <div
				id="answer"
				class="mt-4 {answer === '' ? 'hidden' : 'block'} w-full rounded-md bg-orange-100 px-3 py-2"
			>
				{answer}
			</div> -->

			<div class="gift-vector mt-6 w-full justify-center {answer === '' ? 'hidden' : 'flex'}">
				<svg viewBox="0 0 220 200" width="220" height="200" aria-label="Present">
					<!-- place this inside the main <svg> BEFORE the box body path so it renders behind the box -->
					<text x="110" y="75" text-anchor="middle" font-weight="bold" pointer-events="none">
						{answer}
					</text>
					<defs>
						<pattern id="polka" width="20" height="20" patternUnits="userSpaceOnUse">
							<rect width="20" height="20" fill={GIFT_RED} />
							<image
								x="0"
								y="0"
								width="12"
								height="12"
								href={giftStar.replace(/^url\(["']?/, '').replace(/["']?\)$/, '')}
								preserveAspectRatio="xMidYMid slice"
							/>
						</pattern>
					</defs>

					<!-- Lid + bow grouped so we animate transform -->
					<g
						bind:this={lidGroup}
						transform="translate({animLidPos.x} {animLidPos.y}) rotate({animLidPos.rot} {LID_PIVOT.cx} {LID_PIVOT.cy})"
						class="lid"
					>
						<path d="M42 60 L178 60 L178 84 L42 84 Z" fill={GIFT_RED} />
						<rect x="96" y="58" width="28" height="26" fill={RIBBON} />
						<path
							fill={RIBBON}
							d="M116 58
               C 98 40, 68 42, 56 60
               C 46 75, 62 88, 80 82
               C 92 78, 104 70, 116 58 Z"
						/>
						<path
							fill={RIBBON}
							d="M104 58
               C 122 40, 152 42, 164 60
               C 174 75, 158 88, 140 82
               C 128 78, 116 70, 104 58 Z"
						/>
					</g>

					<!-- Box body -->
					<path d="M50 84 H170 L180 200 H40 Z" fill="url(#polka)" />
					<g class="lidshadow">
						<path
							d="M49.5 84 L170.5 84 L170.5 {Math.max(
								84,
								Number(translateLid(170.5, 91).split(' ')[1])
							)} L49.5 {Math.max(84, Number(translateLid(49.5, 91).split(' ')[1]))} Z"
							fill={DARK_RED}
						/>
					</g>
					<rect x="96" y="84" width="28" height="116" fill={RIBBON} />
				</svg>
			</div>

			<div id="admin" class={showAdmin ? 'block' : 'hidden'}>
				<p class="mb-2 mt-6 font-bold">Admin Console</p>

				<form onsubmit={handleAdminSubmit} class="gap-x-0.5 gap-y-2">
					<div class="flex flex-wrap">
						<Input
							id="admAddParticipant"
							type="text"
							bind:value={admAddParticipant}
							onkeypress={(e) => e.key === 'Enter' && handleAddParticipant(e)}
							placeholder="Add Participant"
							class="w-30 mr-2 mt-1 border-0 bg-emerald-50"
						/>
						{#each participants as participant, i}
							<Button
								id="participant-{participant}"
								type="button"
								class="m-0.5 mt-1 block cursor-pointer border-0 bg-emerald-800 px-3"
								onclick={() => participants.splice(i, 1)}
								onmouseenter={(e) => (hoveredIndex = i)}
								onmouseleave={(e) => (hoveredIndex = -1)}
							>
								{hoveredIndex === i ? 'Remove' : participants[i]}
							</Button>
						{/each}
					</div>
					<div class="flex">
						<Input
							id="adminPwd"
							type="password"
							bind:value={adminPwd}
							placeholder="Admin Password"
							class="w-3/10 mt-1 border-0 bg-orange-100"
						/>
						<Button
							id="admin-submit"
							type="submit"
							disabled={adminPwd === '' || Array.from(new Set(participants)).length < 2}
							class="w-7/10 ml-2 mt-1 cursor-pointer border-0 bg-red-900"
						>
							Compute Secret Santas
						</Button>
					</div>
				</form>

				{#each adminNewMatching as match}
					<div
						class="mt-2 w-full rounded-md bg-orange-100 px-3 py-2"
						style="overflow-wrap: anywhere; word-break: break-word; white-space: normal;"
					>
						<p>Wichtel: {match.W}</p>
						<p>Passwort: {match.CIPHER}</p>
						<Button class="mt-1 " onclick={() => navigator.clipboard.writeText(getMatchURL(match))}>
							Copy URL
						</Button>
					</div>
				{/each}
			</div>
		</div>
	</div>

	{#if look === 'night'}
		<StarSnow count={170} glow={5} interactive z={2} />
	{:else if look === 'cozy'}
		<StarSnow
			count={110}
			colors={['#f2b84b', '#ffffff', '#e8a33d', '#ffffff']}
			shadow="rgba(150, 90, 30, 0.5)"
			interactive
			z={2}
		/>
	{/if}
	{#if dev}<LookSwitcher {look} />{/if}
</div>

<style>
	:global(body) {
		background-color: #fffaf4;
		font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
	}
	:global(html[data-look='night']),
	:global(html[data-look='night'] body) {
		background-color: #03060f;
	}
	:global(html[data-look='globe']),
	:global(html[data-look='globe'] body) {
		background-color: #2a0610;
	}

	/* stacking: backdrop (0) < tree (1) < falling stars (2) < card (3) < title (4) */
	.page {
		position: relative;
		display: flex;
		flex-direction: column;
		min-height: 100vh;
		isolation: isolate;
		overflow: clip;
	}

	.title-row {
		position: relative;
		z-index: 4;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		width: 100%;
		padding: 0 1rem;
		text-align: center;
	}
	.title-wrap {
		position: relative;
	}
	.title {
		margin: 0;
		line-height: 1.1;
	}
	.look-night .title,
	.look-cozy .title {
		font-family: 'Fraunces Variable', Georgia, serif;
		font-variation-settings: 'SOFT' 100;
		letter-spacing: -0.015em;
	}
	.look-night .title {
		font-weight: 650;
		background: linear-gradient(
			100deg,
			#b47a1f 0%,
			#f3d07a 18%,
			#fff7dc 28%,
			#f3d07a 38%,
			#c58b2b 55%,
			#f6dc95 75%,
			#b47a1f 100%
		);
		background-size: 250% 100%;
		-webkit-background-clip: text;
		background-clip: text;
		color: transparent;
		filter: drop-shadow(0 4px 22px rgba(255, 190, 90, 0.3));
		animation:
			sheen 9s linear infinite,
			rise 1.1s cubic-bezier(0.2, 0.8, 0.2, 1) both;
	}
	.look-globe .title {
		animation: rise 1.1s cubic-bezier(0.2, 0.8, 0.2, 1) both;
	}
	.look-globe .t-main {
		font-family: 'Great Vibes', cursive;
		font-weight: 400;
		font-size: 1.3em;
		color: #fff1dc;
		text-shadow: 0 0 26px rgba(255, 196, 120, 0.45);
	}
	.look-globe .t-year {
		margin-left: 0.15em;
		font-family: 'Fraunces Variable', Georgia, serif;
		font-size: 0.55em;
		font-weight: 600;
		letter-spacing: 0.12em;
		vertical-align: 0.3em;
		color: #f0c66c;
	}
	.look-cozy .title {
		font-weight: 800;
		color: #8f1d2c;
	}
	.look-cozy .t-year {
		color: #1f6b47;
	}
	.spark {
		position: absolute;
		translate: -50% -50%;
		fill: #ffe6a6;
		filter: drop-shadow(0 0 6px rgba(255, 220, 140, 0.9));
		pointer-events: none;
		animation: spark 3.2s ease-in-out infinite both;
	}
	.admin-toggle {
		flex-shrink: 0;
		white-space: nowrap;
	}
	.admin-toggle:hover {
		animation: wiggle 0.6s ease-in-out;
	}

	.two-col {
		flex: 1;
		display: grid;
		gap: 1rem;
		min-height: 320px;
		grid-template-columns: 1fr 1fr;
		grid-template-areas: 'left right';
		align-items: start;
	}

	.left {
		grid-area: left;
		position: relative;
		z-index: 1;
		margin: 1rem;
	}
	/* keep the whole tree on screen; at night it stands on the snow field at the bottom */
	.look-night .left,
	.look-cozy .left {
		justify-self: center;
		width: calc(100% - 2rem);
		max-width: calc(100vh - 9rem);
	}
	.look-night .left {
		align-self: end;
		margin-bottom: -6%;
	}
	.look-cozy .title-row {
		margin-top: 5.5rem;
	}
	.right {
		grid-area: right;
		position: relative;
		z-index: 3;
		margin: 1rem;
		padding: 1.5rem 1.75rem 1.75rem;
		border-radius: 1.5rem;
		background: rgba(255, 250, 244, 0.97);
		box-shadow:
			0 30px 80px -28px rgba(0, 0, 0, 0.7),
			inset 0 0 0 1px rgba(255, 255, 255, 0.6);
	}
	.look-cozy .right {
		background: #fff;
		box-shadow:
			0 18px 50px -24px rgba(120, 60, 20, 0.35),
			inset 0 0 0 1px rgba(160, 100, 40, 0.12);
	}

	/* On narrow screens: single column, right above left */
	@media (max-width: 800px) {
		.two-col {
			grid-template-columns: 1fr;
			grid-template-areas:
				'right'
				'left';
			min-height: auto;
		}
	}

	@keyframes sheen {
		to {
			background-position: -250% 0;
		}
	}
	@keyframes rise {
		from {
			opacity: 0;
			translate: 0 0.4em;
			filter: blur(8px);
		}
	}
	@keyframes spark {
		0%,
		100% {
			scale: 0.2;
			opacity: 0;
			rotate: 0deg;
		}
		50% {
			scale: 1;
			opacity: 1;
			rotate: 45deg;
		}
	}
	@keyframes wiggle {
		25% {
			rotate: -10deg;
		}
		50% {
			rotate: 8deg;
		}
		75% {
			rotate: -4deg;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.title,
		.spark,
		.admin-toggle:hover {
			animation: none !important;
		}
	}

	.lid {
		transition: transform 0.3s cubic-bezier(0.35, 0.15, 0.25, 1);
		will-change: transform;
	}
	.lidshadow {
		transition: transform 0.3s cubic-bezier(0.35, 0.15, 0.25, 1);
		will-change: transform;
	}
</style>
