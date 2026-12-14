/**
 * The inputs every PDF benchmark draws: invoice rows whose descriptions wrap to two or three
 * lines, a serif font pair, a small logo, and the poster's large photo-like images, generated
 * from fixed seeds so every library and every run receives the same bytes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { readFileSync } from "node:fs";

import type { Image } from "@sdxc/image";

import { encode as encodeJPEG } from "@sdxc/jpeg/encode";
import { encode as encodePNG } from "@sdxc/png/encode";
import { unwrap } from "@sdxc/result";

/** Words invoice descriptions are drawn from. */
const WORDS = [
	"design",
	"review",
	"implementation",
	"backend",
	"frontend",
	"migration",
	"integration",
	"onboarding",
	"workshop",
	"audit",
	"accessibility",
	"performance",
	"profiling",
	"caching",
	"database",
	"schema",
	"deployment",
	"monitoring",
	"documentation",
	"localization",
	"billing",
	"webhook",
	"refactor",
	"testing",
	"analytics",
	"dashboard",
	"export",
	"pipeline",
];

/** Invoice rows a letter page holds below the table header. */
export const ROWS_PER_PAGE = 22;

/** One line item of the invoice. */
export interface Row {
	description: string;
	quantity: number;
	unit: string;
	amount: string;
	total: number;
}

/** The serif regular and bold faces every library embeds. */
export interface Fonts {
	regular: Uint8Array;
	bold: Uint8Array;
	regularPath: string;
	boldPath: string;
}

/** A Park–Miller generator, so the rows and pixels are the same in every process. */
function random(seed: number): () => number {
	let state = seed;
	return () => {
		state = (state * 16807) % 2147483647;
		return state / 2147483647;
	};
}

/** An amount as US dollars with thousands separators. */
export function money(value: number): string {
	return `$${value.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
}

/** The rows of an invoice of about `pages` letter pages. */
export function invoiceRows(pages: number): Row[] {
	let next = random(7);
	let rows: Row[] = [];
	for (let index = 0; index < pages * ROWS_PER_PAGE - 4; index++) {
		let target = 60 + Math.floor(next() * 70);
		let words: string[] = [];
		while (words.join(" ").length < target) {
			words.push(WORDS[Math.floor(next() * WORDS.length)] ?? "design");
		}
		let text = words.join(" ");
		let quantity = 1 + Math.floor(next() * 12);
		let price = Math.round((50 + next() * 400) * 100) / 100;
		rows.push({
			description: `${text[0]?.toUpperCase()}${text.slice(1)}, phase ${index + 1}, including client sync and handoff notes.`,
			quantity,
			unit: money(price),
			amount: money(quantity * price),
			total: quantity * price,
		});
	}
	return rows;
}

/** CMU Serif roman and bold, read from the blog's fonts. */
export function fonts(): Fonts {
	let directory = new URL("../../../apps/blog/resources/fonts/cmu-serif/", import.meta.url);
	let regularPath = new URL("cmunrm.ttf", directory).pathname;
	let boldPath = new URL("cmunbx.ttf", directory).pathname;
	return {
		regular: new Uint8Array(readFileSync(regularPath)),
		bold: new Uint8Array(readFileSync(boldPath)),
		regularPath,
		boldPath,
	};
}

/**
 * Photo-like RGBA: overlapping color gradients with fine noise, which compresses the way a
 * photograph does rather than the way flat art does. With `alpha`, a radial fade to clear.
 */
export function photo(width: number, height: number, seed: number, alpha: boolean): Image {
	let next = random(seed);
	let data = new Uint8ClampedArray(width * height * 4);
	let [cx, cy] = [width / 2, height / 2];
	let radius = Math.hypot(cx, cy);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let index = (y * width + x) * 4;
			let noise = next() * 24 - 12;
			data[index] = (x / width) * 200 + 30 + noise;
			data[index + 1] = (y / height) * 180 + 40 + noise;
			data[index + 2] = 128 + 90 * Math.sin((x + y) / 140) + noise;
			let fade = 1 - Math.hypot(x - cx, y - cy) / radius;
			data[index + 3] = alpha ? Math.min(255, fade * 400) : 255;
		}
	}
	return { width, height, data };
}

/** A JPEG of {@link photo}, quality 90. */
export async function photoJPEG(width: number, height: number): Promise<Uint8Array> {
	return unwrap(await encodeJPEG(photo(width, height, 11, false), { quality: 90 }).bytes());
}

/** A PNG of {@link photo} with its radial transparency. */
export async function photoPNG(width: number, height: number): Promise<Uint8Array> {
	return unwrap(await encodePNG(photo(width, height, 13, true), { alpha: "keep" }).bytes());
}

/** The blog's lossy 2400×1029 WebP artwork. */
export function artworkWebP(): Uint8Array {
	return new Uint8Array(
		readFileSync(
			new URL("../../../apps/blog/public/apps/malfoid/puzzle/hero/wide-2400.webp", import.meta.url),
		),
	);
}

/** A 240×80 logo with transparent corners, the size an invoice header draws. */
export async function logoPNG(): Promise<Uint8Array> {
	return await photoPNG(240, 80);
}
