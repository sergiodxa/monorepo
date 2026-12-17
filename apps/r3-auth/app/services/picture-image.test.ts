/**
 * Tests of what becomes of an untrusted picture: the formats read by content, the limits on
 * bytes and pixels, the square WebP kept of a person's, and a logo kept whole with its
 * transparency and edges.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { png } from "@sdxc/png";
import { isFailure, unwrap } from "@sdxc/result";
import { webp } from "@sdxc/webp";
import { describe, expect, test } from "vitest";

import { prepareLogo, preparePicture } from "~/app/services/picture-image";
import { withoutPngMetadata } from "~/app/services/png-metadata";
import { claimSize, makeMark, makePicture } from "~/app/test/pictures";
import { LOGO_MAX_BYTES, PICTURE_MAX_BYTES } from "~/config/pictures";

/** The size of an encoded picture, read back from its header. */
function sizeOf(file: Uint8Array) {
	let { width, height } = unwrap(webp.probe(file));
	return { width, height };
}

/** Why a file was refused. */
async function problemOf(file: Uint8Array): Promise<string | null> {
	let result = await preparePicture(file);
	return isFailure(result) ? result.error.problem : null;
}

/** Splices a chunk right after a PNG's header, as software that tags pictures does. */
function withChunk(png: Uint8Array, type: string, length: number): Uint8Array {
	let chunk = new Uint8Array(12 + length);
	new DataView(chunk.buffer).setUint32(0, length);
	chunk.set(new TextEncoder().encode(type), 4);
	let end = 33;
	return new Uint8Array([...png.subarray(0, end), ...chunk, ...png.subarray(end)]);
}

describe("preparePicture", () => {
	test.each(["png", "jpeg", "webp"] as const)("turns a %s into a square WebP", async (format) => {
		let picture = unwrap(await preparePicture(await makePicture(format, 900, 600)));

		expect(sizeOf(picture)).toEqual({ width: 512, height: 512 });
	});

	test("keeps a small picture at its own size", async () => {
		let picture = unwrap(await preparePicture(await makePicture("png", 80, 60)));

		expect(sizeOf(picture)).toEqual({ width: 60, height: 60 });
	});

	test("refuses a file over the byte limit", async () => {
		let file = new Uint8Array(PICTURE_MAX_BYTES + 1);
		file.set(await makePicture("png", 4, 4));

		expect(await problemOf(file)).toBe("size");
	});

	test("refuses more pixels than the limit by the header alone", async () => {
		expect(await problemOf(await claimSize(20_000, 20_000))).toBe("size");
	});

	test("refuses what is not a picture it reads", async () => {
		expect(await problemOf(new TextEncoder().encode("<svg onload='alert(1)'/>"))).toBe("type");
		expect(await problemOf(new TextEncoder().encode("GIF89a and the rest of it"))).toBe("type");
	});

	test("refuses a picture cut short", async () => {
		let file = await makePicture("png", 200, 200);

		expect(await problemOf(file.subarray(0, 60))).toBe("damaged");
	});
});

/** A logo read back as pixels. */
async function pixelsOf(file: Uint8Array) {
	return unwrap(await webp.decode(file).image());
}

/** A square picture whose every pixel differs, which nothing can keep both exact and small. */
async function noise(side: number): Promise<Uint8Array<ArrayBuffer>> {
	let data = new Uint8ClampedArray(side * side * 4);
	let seed = 1;
	for (let index = 0; index < data.length; index++) {
		seed = (seed * 48_271) % 2_147_483_647;
		data[index] = index % 4 === 3 ? 255 : seed % 256;
	}
	return unwrap(await png.encode({ width: side, height: side, data }).bytes());
}

describe("prepareLogo", () => {
	test("keeps a wide logo whole, at most 512 pixels on its longest side", async () => {
		let logo = unwrap(await prepareLogo(await makeMark(1200, 300)));

		expect(sizeOf(logo)).toEqual({ width: 512, height: 128 });
	});

	test("keeps a small logo at its own size", async () => {
		expect(sizeOf(unwrap(await prepareLogo(await makeMark(120, 40))))).toEqual({
			width: 120,
			height: 40,
		});
	});

	test("keeps transparency and the exact pixels of an edge", async () => {
		let { data, width } = await pixelsOf(unwrap(await prepareLogo(await makeMark(64, 32))));
		let at = (x: number) => [...data.subarray((16 * width + x) * 4, (16 * width + x) * 4 + 4)];

		expect(at(31)).toEqual([20, 90, 220, 255]);
		expect(at(32)[3]).toBe(0);
	});

	test("keeps a photo as a lighter file", async () => {
		let source = await noise(512);

		let logo = unwrap(await prepareLogo(source));

		expect(logo.byteLength).toBeLessThan(source.byteLength / 2);
		expect(sizeOf(logo)).toEqual({ width: 512, height: 512 });
	});

	test("takes files a person's picture may not be, and refuses its own limits", async () => {
		let file = new Uint8Array(PICTURE_MAX_BYTES + 1);
		file.set(await makeMark(8, 8));
		expect(isFailure(await prepareLogo(file))).toBe(false);

		let problem = async (bytes: Uint8Array) => {
			let result = await prepareLogo(bytes);
			return isFailure(result) ? result.error.problem : null;
		};
		expect(await problem(new Uint8Array(LOGO_MAX_BYTES + 1))).toBe("size");
		expect(await problem(await claimSize(20_000, 20_000))).toBe("size");
		expect(await problem(new TextEncoder().encode("<svg onload='alert(1)'/>"))).toBe("type");
		expect(await problem((await makeMark(200, 200)).subarray(0, 60))).toBe("damaged");
	});
});

describe("withoutPngMetadata", () => {
	test("drops texts and an oversized profile, and the picture still reads", async () => {
		let original = await makePicture("png", 8, 8);
		let tagged = withChunk(withChunk(original, "zTXt", 64), "iCCP", 20_000);

		expect(withoutPngMetadata(tagged)).toEqual(new Uint8Array(original));
		expect(isFailure(await preparePicture(tagged))).toBe(false);
	});

	test("keeps a profile of an ordinary size", async () => {
		let tagged = withChunk(await makePicture("png", 8, 8), "iCCP", 3_000);

		expect(withoutPngMetadata(tagged)).toEqual(tagged);
	});
});
