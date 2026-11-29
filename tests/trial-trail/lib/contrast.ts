/**
 * Contrast between two colours, as WCAG 2 measures it: (lighter + 0.05) / (darker + 0.05) of the
 * relative luminances. For step 8 of the simple version, whose smaller and lighter "Before you
 * start" must keep at least 4.5:1 against the background, in light and dark.
 */

/** Relative luminance of an sRGB colour given as 0-255 channels. */
export function luminance([r, g, b]: [number, number, number]): number {
	const lin = (c: number) => {
		const v = c / 255;
		return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
	};
	return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** Relative luminance of a colour written `oklch(L C H)`, through linear sRGB (Ottosson's OKLab). */
export function oklchLuminance(text: string): number {
	const m = /oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)/.exec(text);
	if (!m) throw new Error(`Not an oklch colour: ${text}`);
	const [L, C, H] = [Number(m[1]), Number(m[2]), Number(m[3])];
	const a = C * Math.cos((H * Math.PI) / 180);
	const b = C * Math.sin((H * Math.PI) / 180);
	const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
	const mm = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
	const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
	const clip = (v: number) => Math.min(1, Math.max(0, v));
	const r = clip(4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * s);
	const g = clip(-1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * s);
	const bl = clip(-0.0041960863 * l - 0.7034186147 * mm + 1.707614701 * s);
	return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
}

/** Relative luminance of a colour written `#rrggbb`. */
export function hexLuminance(hex: string): number {
	const n = parseInt(hex.replace('#', ''), 16);
	return luminance([(n >> 16) & 255, (n >> 8) & 255, n & 255]);
}

export function ratio(one: number, other: number): number {
	const [hi, lo] = one > other ? [one, other] : [other, one];
	return (hi + 0.05) / (lo + 0.05);
}
