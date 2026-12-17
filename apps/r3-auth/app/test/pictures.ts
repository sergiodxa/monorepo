/**
 * Pictures for the tests of uploads, made with the codecs the server reads them with: plain
 * ones, files that lie about what they are, and a header claiming more pixels than it holds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { jpeg } from "@sdxc/jpeg";
import { png } from "@sdxc/png";
import { unwrap } from "@sdxc/result";
import { webp } from "@sdxc/webp";

/** The encoders a test picks from, by the format it wants. */
const ENCODERS = { jpeg, png, webp };

/** A one-color picture in a real file format. */
export async function makePicture(
	format: keyof typeof ENCODERS,
	width: number,
	height: number,
	color: [number, number, number] = [200, 40, 40],
): Promise<Uint8Array<ArrayBuffer>> {
	let data = new Uint8ClampedArray(width * height * 4);
	for (let offset = 0; offset < data.length; offset += 4) data.set([...color, 255], offset);
	return unwrap(await ENCODERS[format].encode({ width, height, data }).bytes());
}

/**
 * A PNG mark like a brand's: a solid block in the left half with a hard edge, and nothing but
 * transparency in the right half.
 */
export async function makeMark(width: number, height: number): Promise<Uint8Array<ArrayBuffer>> {
	let data = new Uint8ClampedArray(width * height * 4);
	for (let index = 0; index < width * height; index++) {
		if (index % width < width / 2) data.set([20, 90, 220, 255], index * 4);
	}
	return unwrap(await png.encode({ width, height, data }).bytes());
}

/** A small PNG whose header claims another size, which is all a limit on pixels reads. */
export async function claimSize(width: number, height: number): Promise<Uint8Array<ArrayBuffer>> {
	let file = await makePicture("png", 2, 2);
	let view = new DataView(file.buffer, file.byteOffset);
	view.setUint32(16, width);
	view.setUint32(20, height);
	return file;
}

/** A multipart body like a browser's for a form with a picture, or with `field` set, a logo. */
export function pictureForm(
	fields: Record<string, string>,
	file?: { bytes: Uint8Array<ArrayBuffer>; name?: string; type?: string },
	field = "picture",
): FormData {
	let form = new FormData();
	for (let [name, value] of Object.entries(fields)) form.set(name, value);
	let { bytes = new Uint8Array(), name = "", type = "application/octet-stream" } = file ?? {};
	form.set(field, new File([bytes], name || "picture", { type }));
	return form;
}
