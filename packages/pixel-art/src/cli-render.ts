/**
 * The `sdxc-pixel-art render` handler: takes the pixels out of a drawing, makes them larger and
 * writes them as a PNG, or as a GIF for an animation. What it wrote goes to stderr, so stdout carries
 * only the picture.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { extname } from "node:path";
import process from "node:process";

import type { ExitError, UsageError } from "@sdxc/cli";
import type { GIF } from "@sdxc/gif";
import type { Result } from "@sdxc/result";

import { createCommand, exit, success, usage } from "@sdxc/cli";
import { encodeAnimation } from "@sdxc/gif/encode-animation";
import { encode } from "@sdxc/png/encode";
import { isFailure } from "@sdxc/result";

import type { Bitmap } from "./bitmap.js";
import type { Drawing } from "./cli-drawing.js";
import type { Font } from "./font.js";
import type { Sprite } from "./sprite.js";

import { PIXEL_ART_COMMANDS } from "./cli-contract.js";
import { readDrawing } from "./cli-drawing.js";
import { writeOutput } from "./cli-files.js";
import { runOnChange } from "./cli-watch.js";

/** How many letters a line of a whole font has room for, by the height of the letters. */
const LETTERS_A_LINE = 16;

/** The most pixels a picture can have after `--scale`, over all its frames. */
const MAX_PIXELS = 2 ** 26;

/** The flags that choose what to draw. */
interface Choice {
	animation?: string;
	frame?: string;
	maxWidth?: number;
	palette?: string;
	text?: string;
}

/** The kind of drawing each flag is for. */
const FLAG_KINDS = {
	animation: "sprite",
	frame: "sprite",
	maxWidth: "font",
	text: "font",
} as const;

/** Each pixel as a square of `times` by `times`. */
function enlarge({ data, height, width }: Bitmap.Pixels, times: number): Bitmap.Pixels {
	let source = new Uint32Array(data.buffer, data.byteOffset, width * height);
	let across = width * times;
	let target = new Uint32Array(across * height * times);
	for (let y = 0; y < height; y++) {
		let start = y * times * across;
		for (let x = 0; x < width; x++)
			target.fill(source[y * width + x] as number, start + x * times, start + (x + 1) * times);
		for (let copy = 1; copy < times; copy++)
			target.copyWithin(start + copy * across, start, start + across);
	}
	return { width: across, height: height * times, data: new Uint8ClampedArray(target.buffer) };
}

/** What a font writes: the text asked for, or all its letters in lines of about one width. */
function write(font: Font, { maxWidth, text }: Choice): Bitmap {
	if (text !== undefined) return font.write(text, { maxWidth });
	let letters = [...font].filter(([letter]) => letter.trim() !== "");
	let widest = Math.max(1, ...letters.map(([, { width }]) => width));
	let line = maxWidth ?? Math.max(widest, font.height * LETTERS_A_LINE);
	return font.write(letters.map(([letter]) => letter).join(" "), { maxWidth: line });
}

/** The one picture a PNG shows of a drawing. */
function pictureOf({ kind, value }: Drawing, choice: Choice): Bitmap.Pixels {
	if (kind === "sheet") return value.toImage();
	let bitmap: Bitmap;
	if (kind === "font") bitmap = write(value, choice);
	else if (kind === "sprite") bitmap = value.frame(choice.frame ?? (value.frames[0] as string));
	else bitmap = value;
	return (choice.palette === undefined ? bitmap : bitmap.recolor(choice.palette)).toImage();
}

/** The name of the animation to play, or why none can be told. */
function animationOf(sprite: Sprite, asked: string | undefined): Result<string, UsageError> {
	let names = Object.keys(sprite.animations);
	if (asked !== undefined && names.includes(asked)) return success(asked);
	if (names.length === 0)
		return usage("The sprite has no animation, so write its frames as a .png");
	if (asked === undefined && names.length === 1) return success(names[0] as string);
	let has = `it has ${names.join(", ")}`;
	if (asked !== undefined) return usage(`The sprite has no animation ${asked}; ${has}`);
	return usage(`Choose an animation of the sprite with --animation; ${has}`);
}

/** Every frame of an animation in its order, which plays forever when it loops. */
function framesOf(sprite: Sprite, name: string, palette: string | undefined): GIF.Frames {
	let { duration, frames, loop = true } = sprite.animations[name] as Sprite.Animation;
	let images = new Map<string, Bitmap.Pixels>();
	for (let frame of frames) {
		let bitmap = sprite.frame(frame);
		if (!images.has(frame))
			images.set(frame, (palette === undefined ? bitmap : bitmap.recolor(palette)).toImage());
	}
	return {
		frames: frames.map((frame) => ({ image: images.get(frame) as Bitmap.Pixels, duration })),
		plays: loop ? Infinity : 1,
	};
}

/** Why some flags do not go with a drawing, or `null` when they do. */
function misuse(drawing: Drawing, choice: Choice, isGIF: boolean): string | null {
	for (let [flag, kind] of Object.entries(FLAG_KINDS)) {
		if (choice[flag as keyof Choice] === undefined || drawing.kind === kind) continue;
		let name = flag === "maxWidth" ? "max-width" : flag;
		return `--${name} is for a ${kind}, and this is a ${drawing.kind}`;
	}
	if (choice.palette !== undefined && drawing.kind === "sheet")
		return "--palette is for one drawing, and a sheet has many; recolor them in the code";
	if (isGIF && drawing.kind !== "sprite")
		return `A GIF is for a sprite, and this is a ${drawing.kind}; write it as a .png`;
	if (isGIF && choice.frame !== undefined)
		return "--frame is for a PNG; a GIF plays an --animation";
	if (!isGIF && choice.animation !== undefined)
		return "--animation is for a GIF; write it as a .gif, or choose a --frame";
	return null;
}

/** The bytes of a GIF or a PNG, and its size for the message. */
async function draw(
	drawing: Drawing,
	choice: Choice,
	{ isGIF, scale }: { isGIF: boolean; scale: number },
): Promise<Result<{ bytes: Uint8Array; about: string }, Error | ExitError | UsageError>> {
	let pictures: GIF.Frames;
	try {
		if (isGIF && drawing.kind === "sprite") {
			let name = animationOf(drawing.value, choice.animation);
			if (isFailure(name)) return name;
			pictures = framesOf(drawing.value, name.data, choice.palette);
		} else pictures = { frames: [{ image: pictureOf(drawing, choice), duration: 1 }] };
	} catch (error) {
		return exit(2, (error as Error).message);
	}

	let { frames, plays } = pictures;
	let [{ image }] = frames as [GIF.Frame];
	let width = image.width * scale;
	let height = image.height * scale;
	if (width * height * frames.length > MAX_PIXELS)
		return usage(`--scale ${scale} makes it ${width}×${height}, which is too large`);
	let larger = frames.map(({ duration, image }) => ({
		duration,
		image: enlarge(image as Bitmap.Pixels, scale),
	}));
	let bytes = await (
		isGIF
			? encodeAnimation({ frames: larger, plays }, { dither: false })
			: encode((larger[0] as GIF.Frame).image)
	).bytes();
	if (isFailure(bytes)) return bytes;
	let count = isGIF ? `, ${frames.length} frames` : "";
	return success({ bytes: bytes.data, about: `${width}×${height}${count}` });
}

/**
 * Draws a file. `.gif`, or `--animation` without `--output`, asks for a GIF and anything else for a
 * PNG. It exits 2 for a drawing it cannot read and for a flag that does not go with it.
 */
export default createCommand(PIXEL_ART_COMMANDS.render, async (ctx) => {
	let { export: asked, output, scale, watch, ...choice } = ctx.flags;
	let { file } = ctx.arguments;
	let type = output === undefined ? null : extname(output).toLowerCase();
	if (type !== null && type !== ".png" && type !== ".gif")
		return usage(`--output must end in .png or .gif, got ${output}`);
	if (watch) {
		if (output === undefined || file === "-")
			return usage("--watch needs a file to draw and an --output to write");
		return await runOnChange(ctx, file);
	}
	if (output === undefined && process.stdout.isTTY)
		return usage("Pass --output <file>, since a picture is not text for a terminal");

	let drawing = await readDrawing(ctx, file, asked);
	if (isFailure(drawing)) return drawing;
	let isGIF = type === ".gif" || (type === null && choice.animation !== undefined);
	let problem = misuse(drawing.data, choice, isGIF);
	if (problem !== null) return usage(problem);

	let drawn = await draw(drawing.data, choice, { isGIF, scale });
	if (isFailure(drawn)) return drawn;
	let written = await writeOutput(ctx, output, drawn.data.bytes);
	if (isFailure(written)) return written;
	if (output !== undefined) ctx.stderr(`Wrote ${output}: ${drawn.data.about}\n`);
	return success();
});
