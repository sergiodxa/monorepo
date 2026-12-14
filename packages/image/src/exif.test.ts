/**
 * Tests for the Exif reader: orientation in both byte orders, rewriting it, removing the GPS
 * directory, choosing what an encoder keeps, and malformed blocks reading as absent.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { describe, expect, test } from "vitest";

import {
	exifTiff,
	keptMetadata,
	readExifOrientation,
	withExifOrientation,
	withoutExifGPS,
} from "./exif.js";

/** One directory entry for {@link tiff}: tag, type, count and a 4-byte value or offset. */
interface Entry {
	tag: number;
	type: number;
	count: number;
	value: number;
}

/**
 * A TIFF block whose first directory holds `entries`, followed by `tail` bytes at offset
 * `8 + 2 + entries.length * 12 + 4`, where offsets in entries may point.
 */
function tiff(entries: Entry[], little = true, tail: number[] = []): Uint8Array {
	let size = 8 + 2 + entries.length * 12 + 4 + tail.length;
	let bytes = new Uint8Array(size);
	let view = new DataView(bytes.buffer);
	bytes.set(little ? [0x49, 0x49] : [0x4d, 0x4d]);
	view.setUint16(2, 42, little);
	view.setUint32(4, 8, little);
	view.setUint16(8, entries.length, little);
	entries.forEach((entry, index) => {
		let at = 10 + index * 12;
		view.setUint16(at, entry.tag, little);
		view.setUint16(at + 2, entry.type, little);
		view.setUint32(at + 4, entry.count, little);
		if (entry.type === 3 && entry.count === 1) view.setUint16(at + 8, entry.value, little);
		else view.setUint32(at + 8, entry.value, little);
	});
	bytes.set(tail, size - tail.length);
	return bytes;
}

/** The offset where {@link tiff} places its tail for `count` entries. */
function tailOffset(count: number): number {
	return 8 + 2 + count * 12 + 4;
}

/** A block with a `Make`, the orientation, and a GPS directory holding a latitude. */
function withGPS(little: boolean): Uint8Array {
	let tail = tailOffset(3);
	let gps = [
		...(little ? [1, 0] : [0, 1]),
		...entryBytes(2, 5, 3, tail + 18, little),
		0,
		0,
		0,
		0,
		...Array.from({ length: 24 }, () => 0x77),
	];
	return tiff(
		[
			{ tag: 0x010f, type: 2, count: 4, value: 0x00414141 },
			{ tag: 0x0112, type: 3, count: 1, value: 6 },
			{ tag: 0x8825, type: 4, count: 1, value: tail },
		],
		little,
		gps,
	);
}

/** One 12-byte directory entry in the given byte order. */
function entryBytes(
	tag: number,
	type: number,
	count: number,
	value: number,
	little: boolean,
): number[] {
	let bytes = new Uint8Array(12);
	let view = new DataView(bytes.buffer);
	view.setUint16(0, tag, little);
	view.setUint16(2, type, little);
	view.setUint32(4, count, little);
	view.setUint32(8, value, little);
	return [...bytes];
}

describe("readExifOrientation", () => {
	test("reads the orientation in either byte order", () => {
		for (let little of [true, false]) {
			let block = tiff([{ tag: 0x0112, type: 3, count: 1, value: 8 }], little);
			expect(readExifOrientation(block)).toBe(8);
		}
	});

	test("reads past an Exif prefix", () => {
		let block = tiff([{ tag: 0x0112, type: 3, count: 1, value: 3 }]);
		expect(readExifOrientation(new Uint8Array([0x45, 0x78, 0x69, 0x66, 0, 0, ...block]))).toBe(3);
	});

	test("reads malformed blocks and invalid values as absent", () => {
		expect(readExifOrientation(new Uint8Array(0))).toBeUndefined();
		expect(readExifOrientation(new Uint8Array([0x49, 0x49, 42, 0, 8, 0]))).toBeUndefined();
		let block = tiff([{ tag: 0x0112, type: 3, count: 1, value: 9 }]);
		expect(readExifOrientation(block)).toBeUndefined();
		let long = tiff([{ tag: 0x0112, type: 4, count: 1, value: 6 }]);
		expect(readExifOrientation(long)).toBeUndefined();
		let cut = tiff([{ tag: 0x0112, type: 3, count: 1, value: 6 }]).subarray(0, 16);
		expect(readExifOrientation(cut)).toBeUndefined();
	});

	test("never throws on random bytes", () => {
		let seed = 7;
		let random = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
		let base = withGPS(true);
		for (let run = 0; run < 500; run++) {
			let bytes = base.slice(0, Math.floor(random() * base.length) + 1);
			for (let flip = 0; flip < 4; flip++)
				bytes[Math.floor(random() * bytes.length)] = random() * 256;
			expect(() => {
				readExifOrientation(bytes);
				withoutExifGPS(bytes);
				withExifOrientation(bytes, 1);
			}).not.toThrow();
		}
	});
});

describe("withExifOrientation", () => {
	test("rewrites the orientation in a copy", () => {
		let block = withGPS(false);
		let rewritten = withExifOrientation(block, 1);
		expect(rewritten && readExifOrientation(rewritten)).toBe(1);
		expect(readExifOrientation(block)).toBe(6);
	});
});

describe("withoutExifGPS", () => {
	test("removes the GPS pointer and zeroes its directory, keeping other tags", () => {
		for (let little of [true, false]) {
			let block = withGPS(little);
			let clean = withoutExifGPS(block);
			expect(clean).toBeInstanceOf(Uint8Array);
			if (!clean) return;
			let view = new DataView(clean.buffer);
			expect(view.getUint16(8, little)).toBe(2);
			expect(view.getUint16(10, little)).toBe(0x010f);
			expect(view.getUint16(22, little)).toBe(0x0112);
			expect(readExifOrientation(clean)).toBe(6);
			expect(clean.subarray(tailOffset(3)).every((byte) => byte === 0)).toBe(true);
			expect(clean.includes(0x77)).toBe(false);
			expect(clean).toHaveLength(block.length);
		}
	});

	test("copies a block without GPS and refuses a malformed one", () => {
		let block = tiff([{ tag: 0x0112, type: 3, count: 1, value: 2 }]);
		expect(withoutExifGPS(block)).toEqual(block);
		let broken = tiff([{ tag: 0x8825, type: 4, count: 1, value: 9000 }]);
		expect(withoutExifGPS(broken)).toBeUndefined();
	});
});

describe("keptMetadata", () => {
	/** A profile header naming `space` as its data color space. */
	function profile(space: string): Uint8Array {
		let bytes = new Uint8Array(132);
		bytes.set(new TextEncoder().encode(space), 16);
		return bytes;
	}

	test("keeps an RGB profile and the Exif without GPS", () => {
		let icc = profile("RGB ");
		let kept = keptMetadata({
			format: "jpeg",
			width: 1,
			height: 1,
			alpha: false,
			metadata: { icc, exif: withGPS(true), xmp: new Uint8Array([1]) },
		});
		expect(kept.icc).toBe(icc);
		expect(kept.exif && exifTiff(kept.exif)).toBeDefined();
		expect(kept.exif?.includes(0x77)).toBe(false);
		expect(Object.keys(kept).sort()).toEqual(["exif", "icc"]);
	});

	test("leaves out a CMYK profile and a malformed Exif block", () => {
		let kept = keptMetadata({
			format: "jpeg",
			width: 1,
			height: 1,
			alpha: false,
			metadata: { icc: profile("CMYK"), exif: new Uint8Array([1, 2, 3]) },
		});
		expect(kept).toEqual({});
	});
});
