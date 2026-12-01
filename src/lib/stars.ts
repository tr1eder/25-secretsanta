// Jittered 5-point stars: the signature "snowflake" of the page.

/** Standard normal deviate (Box-Muller). */
export function gaussian(): number {
	const u1 = Math.random() || Number.MIN_VALUE;
	const u2 = Math.random();
	return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

/** Deterministic PRNG, so server and client render identical markup. */
export function seededRandom(seed: number): () => number {
	let a = seed | 0;
	return () => {
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** Outline of a star with radius 1 centred on (0,0); outer and inner nodes are slightly jittered. */
export function starPoints(jitter = 0.12, rand: () => number = Math.random): [number, number][] {
	const pts: [number, number][] = [];
	for (let k = 0; k < 5; k++) {
		const aOuter = (Math.PI / 180) * (-90 + k * 72);
		const aInner = aOuter + Math.PI / 5;
		const ro = 1 + (rand() * 2 - 1) * jitter;
		const ri = 0.45 * (1 + (rand() * 2 - 1) * jitter * 0.6);
		pts.push([Math.cos(aOuter) * ro, Math.sin(aOuter) * ro]);
		pts.push([Math.cos(aInner) * ri, Math.sin(aInner) * ri]);
	}
	return pts;
}

/** CSS `url(...)` of a star SVG (used for the polka dots of the gift). */
export function makeStarDataUri(jitter = 0.12, color = '#ffffff'): string {
	const d = `M${starPoints(jitter)
		.map(([x, y]) => `${(12 + x * 10).toFixed(3)},${(12 + y * 10).toFixed(3)}`)
		.join('L')}Z`;
	const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path fill='${color}' d='${d}'/></svg>`;
	return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
}

export type StarSprite = {
	canvas: HTMLCanvasElement;
	/** draw the sprite at `size * scale` px so the star itself is `size` px wide */
	scale: number;
};

/**
 * Pre-rendered star sprites for canvas particle systems (drawing a bitmap is much
 * cheaper than filling a path with a blurred shadow every frame).
 */
export function makeStarSprites(
	n: number,
	colors: string[],
	{ glow = 0, shadow = '' }: { glow?: number; shadow?: string } = {}
): StarSprite[] {
	const S = 64;
	const pad = glow ? Math.min(20, 4 + glow * 2) : shadow ? 7 : 2;
	const r = S / 2 - pad;
	return Array.from({ length: n }, (_, i) => {
		const canvas = document.createElement('canvas');
		canvas.width = S;
		canvas.height = S;
		const ctx = canvas.getContext('2d');
		if (ctx) {
			const color = colors[i % colors.length];
			const path = new Path2D();
			starPoints(Math.abs(gaussian()) * 0.12).forEach(([x, y], k) =>
				k ? path.lineTo(S / 2 + x * r, S / 2 + y * r) : path.moveTo(S / 2 + x * r, S / 2 + y * r)
			);
			path.closePath();
			ctx.fillStyle = color;
			if (glow) {
				ctx.shadowColor = color;
				ctx.shadowBlur = glow * 2;
				ctx.fill(path);
			} else if (shadow) {
				ctx.shadowColor = shadow;
				ctx.shadowBlur = 4;
				ctx.shadowOffsetY = 1.5;
				ctx.fill(path);
			}
			ctx.shadowColor = 'transparent';
			ctx.fill(path);
		}
		return { canvas, scale: S / (2 * r) };
	});
}
