/**
 * The `sdxc-pixel-art` command line as a contract: `render` draws a file of pixel art as a picture
 * and `import` stores a picture as pixel art. Help, usage errors and each handler's typed
 * `ctx.arguments` and `ctx.flags` all come from this one declaration.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "@remix-run/data-schema";
import { argument, command, commands, flag } from "@sdxc/cli";

/** A whole number of at least 1. */
const COUNT = s.number().refine((n) => Number.isInteger(n) && n >= 1, "expects a whole N ≥ 1");

/** Every command `sdxc-pixel-art` takes. */
export const PIXEL_ART_COMMANDS = commands({
	description: "sdxc-pixel-art — pixel art from JSON or code to PNG and GIF, and images to JSON",
	render: command({
		description:
			"Draw a bitmap, a sprite, a sheet or a font as a PNG, or an animation as a GIF. A TypeScript or JavaScript file is run to read what it exports, so render only code you trust; JSON is only read.",
		arguments: {
			file: argument(s.string(), {
				default: "-",
				description:
					"JSON of a bitmap or a sprite, or a module that exports a drawing or a function that makes one; - or absent reads JSON from stdin",
			}),
		},
		flags: {
			output: flag.string("output", {
				short: "o",
				valueName: "file",
				description: "Write to this .png or .gif file instead of stdout",
				heading: "Output",
			}),
			scale: flag.number("scale", {
				valueName: "N",
				default: 1,
				schema: COUNT,
				description: "Draw each pixel as a square of this many",
				heading: "Output",
			}),
			watch: flag.boolean("watch", {
				description: "Draw again each time a file in this folder changes; needs --output",
				heading: "Output",
			}),
			export: flag.string("export", {
				valueName: "name",
				description:
					"Which export of a module, or which drawing of a JSON collection. By default, the default export or the only drawing",
				heading: "Drawing",
			}),
			palette: flag.string("palette", {
				valueName: "name",
				description: "Which of its palettes to wear",
				heading: "Drawing",
			}),
			frame: flag.string("frame", {
				valueName: "name",
				description: "Which frame of a sprite a PNG shows. By default, the first",
				heading: "Sprite",
			}),
			animation: flag.string("animation", {
				valueName: "name",
				description:
					"Which animation of a sprite a GIF plays. It can be left out when there is one",
				heading: "Sprite",
			}),
			text: flag.string("text", {
				valueName: "text",
				description: "What to write with a font. By default, every letter it has",
				heading: "Font",
			}),
			maxWidth: flag.number("max-width", {
				valueName: "N",
				schema: COUNT,
				description: "Break the lines of the text to fit this width, before --scale",
				heading: "Font",
			}),
		},
		examples: [
			"render slime.json -o slime.png --scale 8",
			"render slime.ts -o walk.gif --animation walk",
			'render font.ts --text "Game over" -o title.png --watch',
			"cat slime.json | render > slime.png",
		],
	}),
	import: command({
		description:
			"Store a PNG, JPEG or WebP as the JSON of a bitmap. It keeps every pixel and color unless a flag asks to change them.",
		arguments: {
			file: argument(s.string(), {
				default: "-",
				description: "The image; - or absent reads stdin",
			}),
		},
		flags: {
			output: flag.string("output", {
				short: "o",
				valueName: "file",
				description: "Write the JSON to this file instead of stdout",
			}),
			width: flag.number("width", {
				valueName: "N",
				schema: COUNT,
				description: "Make the image this many pixels wide, in proportion",
			}),
			colors: flag.number("colors", {
				valueName: "1-256",
				schema: COUNT.refine((n) => n <= 256, "expects at most 256"),
				description: "The most colors to keep. 16 when --width or --dither is given",
			}),
			dither: flag.boolean("dither", {
				description: "Mix two colors in a pattern where the image has one between them",
			}),
		},
		examples: [
			"import slime.png -o slime.json",
			"import photo.jpg -o photo.json --width 64 --colors 16 --dither",
		],
	}),
});
