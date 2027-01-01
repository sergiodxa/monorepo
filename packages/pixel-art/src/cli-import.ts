/**
 * The `sdxc-pixel-art import` handler: reads an image and stores it as the JSON `Bitmap.fromJSON`
 * takes. An image that is pixel art already keeps every pixel, and any flag that changes it goes
 * through `pixelate`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createCommand, exit, success } from "@sdxc/cli";
import { Images } from "@sdxc/image";
import { jpeg } from "@sdxc/jpeg";
import { png } from "@sdxc/png";
import { isFailure } from "@sdxc/result";
import { webp } from "@sdxc/webp";

import { Bitmap } from "./bitmap.js";
import { PIXEL_ART_COMMANDS } from "./cli-contract.js";
import { readBytes, writeOutput } from "./cli-files.js";
import { pixelate } from "./pixelate.js";

/** The formats it reads, told apart by their content. */
const IMAGES = new Images([png, jpeg, webp]);

/** Writes one line of JSON. It exits 2 for a file that is no image, or has too many colors. */
export default createCommand(PIXEL_ART_COMMANDS.import, async (ctx) => {
	let { colors, dither, output, width } = ctx.flags;
	let { file } = ctx.arguments;
	let name = file === "-" ? "<stdin>" : file;
	let bytes = await readBytes(ctx, file);
	if (isFailure(bytes)) return bytes;
	let image = await IMAGES.decode(bytes.data).image();
	if (isFailure(image)) return exit(2, `${name}: ${image.error.message}`);

	let isChanged = dither || width !== undefined || colors !== undefined;
	let bitmap = isChanged
		? await pixelate(image.data, { colors, dither, width })
		: Bitmap.from(image.data);
	if (isFailure(bitmap)) return exit(2, `${name}: ${bitmap.error.message}`);

	let written = await writeOutput(ctx, output, `${JSON.stringify(bitmap.data)}\n`);
	if (isFailure(written)) return written;
	let { data } = bitmap;
	let count = Object.keys(data.colors).length;
	if (output !== undefined)
		ctx.stderr(`Wrote ${output}: ${data.width}×${data.height}, ${count} colors\n`);
	return success();
});
