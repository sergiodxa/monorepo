/**
 * A box filter onto a small fixed grid, fed band by band: each cell averages the source pixels
 * it covers, weighting color by alpha, so a hash reads a large image without holding it. A
 * source smaller than the grid repeats its nearest pixels instead of leaving cells empty.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ImageBand } from "../image.js";

/** The first and last output cell each source column or row falls in, inclusive. */
interface Spans {
	first: Int32Array;
	last: Int32Array;
}

/**
 * Sums of alpha-weighted color, alpha and pixel count per cell of a `columns` × `rows` grid
 * laid over a `width` × `height` source; read with {@link BoxGrid.rgba} once every band is in.
 */
export class BoxGrid {
	readonly columns: number;
	readonly rows: number;
	/** Per cell: red × alpha, green × alpha, blue × alpha, alpha, pixel count. */
	readonly sums: Float64Array;
	#x: Spans;
	#y: Spans;
	#row: Float64Array;

	/**
	 * @param width - The source's width in pixels
	 * @param height - The source's height in pixels
	 * @param columns - The grid's width in cells
	 * @param rows - The grid's height in cells
	 */
	constructor(width: number, height: number, columns: number, rows: number) {
		this.columns = columns;
		this.rows = rows;
		this.sums = new Float64Array(columns * rows * 5);
		this.#x = spans(width, columns);
		this.#y = spans(height, rows);
		this.#row = new Float64Array(columns * 5);
	}

	/** Adds a band's rows to the cells they cover. */
	add(band: ImageBand): void {
		let { data, width } = band;
		let row = this.#row;
		let first = this.#x.first;
		let last = this.#x.last;
		for (let line = 0; line < band.height; line++) {
			row.fill(0);
			let offset = line * width * 4;
			for (let x = 0; x < width; x++) {
				let index = offset + x * 4;
				let a = data[index + 3] as number;
				let r = (data[index] as number) * a;
				let g = (data[index + 1] as number) * a;
				let b = (data[index + 2] as number) * a;
				let to = last[x] as number;
				for (let cell = first[x] as number; cell <= to; cell++) {
					let at = cell * 5;
					row[at] = (row[at] as number) + r;
					row[at + 1] = (row[at + 1] as number) + g;
					row[at + 2] = (row[at + 2] as number) + b;
					row[at + 3] = (row[at + 3] as number) + a;
					row[at + 4] = (row[at + 4] as number) + 1;
				}
			}
			this.#addRow(band.y + line);
		}
	}

	/**
	 * The grid as straight RGBA bytes, each cell rounded: color is the alpha-weighted mean of
	 * its pixels (0 where every one is transparent) and alpha their mean alpha.
	 */
	rgba(): Uint8ClampedArray {
		let cells = this.columns * this.rows;
		let out = new Uint8ClampedArray(cells * 4);
		let sums = this.sums;
		for (let cell = 0; cell < cells; cell++) {
			let at = cell * 5;
			let alpha = sums[at + 3] as number;
			let count = sums[at + 4] as number;
			if (alpha > 0) {
				out[cell * 4] = Math.round((sums[at] as number) / alpha);
				out[cell * 4 + 1] = Math.round((sums[at + 1] as number) / alpha);
				out[cell * 4 + 2] = Math.round((sums[at + 2] as number) / alpha);
			}
			out[cell * 4 + 3] = count > 0 ? Math.round(alpha / count) : 0;
		}
		return out;
	}

	/** Adds the row sums of source row `y` to every grid row it falls in. */
	#addRow(y: number): void {
		let row = this.#row;
		let sums = this.sums;
		let length = this.columns * 5;
		let to = this.#y.last[y] as number;
		for (let cell = this.#y.first[y] as number; cell <= to; cell++) {
			let base = cell * length;
			for (let index = 0; index < length; index++) {
				sums[base + index] = (sums[base + index] as number) + (row[index] as number);
			}
		}
	}
}

/**
 * Which cells each of `size` source pixels falls in when `cells` cells span them: one cell
 * when shrinking, and every cell whose nearest source pixel it is when enlarging.
 */
function spans(size: number, cells: number): Spans {
	let first = new Int32Array(size).fill(cells);
	let last = new Int32Array(size).fill(-1);
	for (let cell = 0; cell < cells; cell++) {
		let from = Math.floor((cell * size) / cells);
		let to = Math.max(from + 1, Math.floor(((cell + 1) * size) / cells));
		for (let pixel = from; pixel < to; pixel++) {
			if (cell < (first[pixel] as number)) first[pixel] = cell;
			if (cell > (last[pixel] as number)) last[pixel] = cell;
		}
	}
	return { first, last };
}
