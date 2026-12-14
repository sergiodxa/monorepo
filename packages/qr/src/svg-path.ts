/**
 * Turns a symbol into SVG path data: one rectangle per horizontal run of dark modules, in
 * a coordinate space of one unit per module with the quiet zone included. It returns
 * attribute values, so the caller's renderer owns the markup.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { QR } from "./encode.js";

/** How `toSVGPath` frames the symbol. */
export interface SvgPathOptions {
	/**
	 * Light modules around the symbol. The standard asks for 4; a smaller value suits a code
	 * inside a light container that already provides the margin.
	 *
	 * @default 4
	 */
	margin?: number;
}

/** Attribute values for an `<svg viewBox>` holding one `<path d>`. */
export interface SvgPath {
	/** Every dark module, as `M x y h w v 1 h -w z` rectangles merged along each row. */
	d: string;
	/** `0 0 size size`. */
	viewBox: string;
	/** Modules a side, quiet zone included. */
	size: number;
}

/** Path data for `symbol`, offset by `margin` so the viewBox includes the quiet zone. */
export function svgPath(
	symbol: Pick<QR, "size" | "isDark">,
	options: SvgPathOptions = {},
): SvgPath {
	let { size } = symbol;
	let dark = new Uint8Array(size * size);
	for (let y = 0; y < size; y++) {
		for (let x = 0; x < size; x++) dark[y * size + x] = symbol.isDark(x, y) ? 1 : 0;
	}
	return modulesPath(size, dark, options);
}

/** Path data for a row-major grid of `size` × `size` modules, one for dark. */
export function modulesPath(size: number, dark: Uint8Array, options: SvgPathOptions = {}): SvgPath {
	let { margin = 4 } = options;
	let d = "";

	for (let y = 0; y < size; y++) {
		let row = y * size;
		let top = ` ${y + margin}h`;
		for (let x = 0; x < size; x++) {
			if (dark[row + x] === 0) continue;
			let start = x;
			while (x < size && dark[row + x] === 1) x++;
			let width = x - start;
			d += `M${start + margin}${top}${width}v1h-${width}z`;
		}
	}

	let side = size + margin * 2;
	return { d, viewBox: `0 0 ${side} ${side}`, size: side };
}
