/**
 * Documents written with their image work on a thread compared with the same documents written
 * inline, observed once and reported as plain data, so Node, the Bun probe, Chromium and workerd
 * run the same scenarios: every image path, `maxDpi`, many images, an abort and a closed pool.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Image, ImageCodec } from "@sdxc/image";

import { decoded } from "@sdxc/image";
import { encode as encodeJPEG } from "@sdxc/jpeg/encode";
import { encode as encodePNG } from "@sdxc/png/encode";
import { isFailure, unwrap } from "@sdxc/result";
import { Pool } from "@sdxc/threads";
import { encode as encodeWebP } from "@sdxc/webp/encode";

import { PDF } from "./pdf.js";

/** What the scenarios saw; every `same` field is true when threaded matched inline. */
export interface Observations {
	documents: Array<{ name: string; same: boolean; length: number }>;
	many: { images: number; same: boolean };
	/** The pixel width each `maxDpi` scenario's file stores, by scenario name. */
	capped: Record<string, number>;
	aborted: { code: string | undefined; ms: number; next: boolean };
	closed: { code: string | undefined; next: boolean };
}

/** One image a scenario draws: how to read it, and the box it is drawn in. */
interface Scenario {
	name: string;
	read: () => Promise<Uint8Array | Image>;
	options?: PDF.ImageReadOptions;
	/** Width in points of the box the page draws it in. */
	width: number;
}

/**
 * Value noise with hard-edged panels and an alpha ramp in one corner, `width` × `height`, the
 * same on every runtime.
 *
 * @param alpha - Whether the corner fades out.
 */
export function picture(width: number, height: number, alpha = false): Image {
	let data = new Uint8ClampedArray(width * height * 4);
	let seed = 0x2545f491;
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			seed ^= seed << 13;
			seed ^= seed >>> 17;
			seed ^= seed << 5;
			let grain = (seed >>> 0) % 24;
			let panel = (Math.floor(x / 80) + Math.floor(y / 60)) % 2 === 0;
			let at = (y * width + x) * 4;
			data[at] = (panel ? 200 : (x * 255) / width) + grain;
			data[at + 1] = (y * 255) / height;
			data[at + 2] = panel ? 40 : 160 + grain;
			data[at + 3] = alpha && x < width / 4 && y < height / 4 ? (x * 255 * 4) / width : 255;
		}
	}
	return { width, height, data };
}

/** Whether two byte arrays hold the same bytes. */
function equal(a: Uint8Array, b: Uint8Array): boolean {
	if (a.length !== b.length || a.length === 0) return false;
	for (let index = 0; index < a.length; index++) if (a[index] !== b[index]) return false;
	return true;
}

/** Every image path a document takes, at sizes small enough to run quickly. */
function scenarios(): Scenario[] {
	let photo = picture(640, 480);
	let faded = picture(640, 480, true);
	return [
		{
			name: "opaque PNG",
			read: async () => unwrap(await encodePNG(photo, { thread: false }).bytes()),
			width: 400,
		},
		{
			name: "PNG with alpha",
			read: async () => unwrap(await encodePNG(faded, { thread: false }).bytes()),
			width: 400,
		},
		{
			name: "palette PNG with transparency",
			read: async () => unwrap(await encodePNG(faded, { palette: true, thread: false }).bytes()),
			width: 400,
		},
		{
			name: "lossy WebP with alpha",
			read: async () => unwrap(await encodeWebP(faded, { quality: 70, thread: false }).bytes()),
			options: { quality: 80 },
			width: 400,
		},
		{
			name: "lossless WebP",
			read: async () => unwrap(await encodeWebP(photo, { lossless: true, thread: false }).bytes()),
			width: 400,
		},
		{
			name: "decoded pixels",
			read: async () => faded,
			width: 400,
		},
		{
			name: "decoded pixels as a JPEG",
			read: async () => faded,
			options: { quality: 75 },
			width: 400,
		},
		{
			name: "PNG capped by maxDpi",
			read: async () => unwrap(await encodePNG(faded, { thread: false }).bytes()),
			options: { maxDpi: 72 },
			width: 200,
		},
		{
			name: "JPEG capped by maxDpi",
			read: async () => unwrap(await encodeJPEG(photo, { thread: false }).bytes()),
			options: { maxDpi: 96, quality: 80 },
			width: 160,
		},
		{
			name: "decoded pixels capped by maxDpi",
			read: async () => photo,
			options: { maxDpi: 150 },
			width: 120,
		},
	];
}

/**
 * The file a one-image document writes with its image work where `thread` says.
 *
 * @param scenario - The image and its box.
 * @param source - The image read once, so both runs embed the same file.
 */
async function documentBytes(
	scenario: Scenario,
	source: Uint8Array | Image,
	thread: ImageCodec.Thread,
): Promise<Uint8Array> {
	let pdf = new PDF({ thread });
	let input = source instanceof Uint8Array ? source : decoded(source);
	let image = await pdf.image(input, scenario.options);
	if (isFailure(image)) return new Uint8Array(0);
	pdf.page().image(image.data, { x: 20, y: 20, width: scenario.width });
	return await pdf.bytes();
}

/** The `/Width` of the first image XObject a file stores, or 0. */
function storedWidth(file: Uint8Array): number {
	let text = new TextDecoder("latin1").decode(file);
	let match = /\/Subtype \/Image \/Width (\d+)/.exec(text);
	return Number(match?.[1] ?? 0);
}

/** A document of `count` images, each drawn on a page of its own. */
async function manyImages(
	files: Uint8Array[],
	count: number,
	thread: ImageCodec.Thread,
): Promise<Uint8Array> {
	let pdf = new PDF({ thread });
	let images = await Promise.all(
		Array.from({ length: count }, (_, index) =>
			pdf.image(files[index % files.length] as Uint8Array, { maxDpi: index % 2 ? 96 : undefined }),
		),
	);
	for (let image of images) {
		if (isFailure(image)) return new Uint8Array(0);
		pdf.page().image(image.data, { x: 20, y: 20, width: 240 });
	}
	return await pdf.bytes();
}

/** Runs every scenario on the current runtime. */
export async function observe(): Promise<Observations> {
	let documents: Observations["documents"] = [];
	let capped: Observations["capped"] = {};
	let files: Uint8Array[] = [];
	for (let scenario of scenarios()) {
		let source = await scenario.read();
		if (source instanceof Uint8Array) files.push(source);
		let inline = await documentBytes(scenario, source, false);
		let threaded = await documentBytes(scenario, source, true);
		documents.push({ name: scenario.name, same: equal(inline, threaded), length: threaded.length });
		if (scenario.options?.maxDpi !== undefined) capped[scenario.name] = storedWidth(threaded);
	}
	let manyInline = await manyImages(files, 24, false);
	let manyThreaded = await manyImages(files, 24, true);
	let large = unwrap(await encodePNG(picture(2400, 1600, true), { thread: false }).bytes());
	let controller = new AbortController();
	let pending = new PDF({ thread: true }).image(large, { signal: controller.signal });
	await new Promise((resolve) => setTimeout(resolve, 5));
	let started = performance.now();
	controller.abort(new Error("Not needed"));
	let aborted = await pending;
	let ms = performance.now() - started;
	let [file = new Uint8Array(0)] = files;
	let next = await new PDF({ thread: true }).image(file);
	let pool = new Pool({ size: 1 });
	let closing = new PDF({ thread: pool }).image(large);
	await new Promise((resolve) => setTimeout(resolve, 5));
	pool.close();
	let closed = await closing;
	let afterClose = await new PDF({ thread: pool }).image(file);
	pool.close();
	return {
		documents,
		many: { images: 24, same: equal(manyInline, manyThreaded) },
		capped,
		aborted: {
			code: isFailure(aborted) ? aborted.error.code : undefined,
			ms,
			next: !isFailure(next),
		},
		closed: {
			code: isFailure(closed) ? closed.error.code : undefined,
			next: !isFailure(afterClose),
		},
	};
}
