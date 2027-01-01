/**
 * The `sdxc-stories` command line as a contract: browsing an app's stories is the program
 * itself, `check` renders each of them once, `screenshot` takes their pictures and `diff` compares them
 * with another version's. All of them work
 * on the app in the current folder.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "@remix-run/data-schema";
import { argument, command, commands, flag } from "@sdxc/cli";

import { DEFAULT_CONDITIONS } from "./conditions.js";
import { MAX_GRID, MIN_GRID } from "./ui/grid.js";

/** Heads the flags that change how a story is drawn, apart from those about its files. */
const RENDERING = "How stories are drawn";

/** A whole number from `min` to `max`. */
function between(min: number, max: number) {
	return s
		.number()
		.refine((n) => Number.isInteger(n) && n >= min && n <= max, `expects ${min} to ${max}`);
}

/** How stories are drawn, for every command that takes their pictures. */
const DRAWING_FLAGS = {
	width: flag
		.string("width", {
			short: "w",
			valueName: "WIDTH",
			heading: RENDERING,
			description:
				"Width in pixels or the name of a viewport, such as xs; commas or repeats take several (default: 1280)",
		})
		.list(),
	scheme: flag.string("scheme", {
		short: "s",
		valueName: "SCHEME",
		default: "light",
		schema: s.enum_(["light", "dark", "both"]),
		heading: RENDERING,
		description: "Color scheme: light, dark or both",
	}),
	dir: flag.string("dir", {
		short: "d",
		valueName: "DIRECTION",
		schema: s.enum_(["ltr", "rtl", "both"]),
		heading: RENDERING,
		description: "Direction: ltr, rtl or both; the page's own when left out",
	}),
	height: flag.number("height", {
		valueName: "N",
		default: DEFAULT_CONDITIONS.height,
		schema: between(1, 16_384),
		heading: RENDERING,
		description: "Height of the window; a longer page is still taken whole",
	}),
	scale: flag.number("scale", {
		valueName: "N",
		default: DEFAULT_CONDITIONS.scale,
		schema: between(1, 4),
		heading: RENDERING,
		description: "Picture pixels per CSS pixel, to see fine detail",
	}),
	textSize: flag.number("text-size", {
		valueName: "PERCENT",
		default: DEFAULT_CONDITIONS.textSize,
		schema: between(50, 400),
		heading: RENDERING,
		description: "Browser text size, which rem and em follow",
	}),
	touch: flag.boolean("touch", {
		heading: RENDERING,
		description: "A touch screen: a coarse pointer and no hover",
	}),
	moreContrast: flag.boolean("more-contrast", {
		heading: RENDERING,
		description: "prefers-contrast: more",
	}),
	reducedTransparency: flag.boolean("reduced-transparency", {
		heading: RENDERING,
		description: "prefers-reduced-transparency: reduce",
	}),
	forcedColors: flag.boolean("forced-colors", {
		heading: RENDERING,
		description: "forced-colors: active, as Windows contrast themes do",
	}),
	print: flag.boolean("print", {
		heading: RENDERING,
		description: "The page with its print styles",
	}),
	grid: flag.number("grid", {
		short: "g",
		valueName: "N",
		schema: between(MIN_GRID, MAX_GRID),
		heading: RENDERING,
		description: "Draw a grid over the page with cells of N pixels, to check alignment",
	}),
};

/** Everything `sdxc-stories` takes. */
export const STORIES_COMMANDS = commands({
	description: "sdxc-stories — browse the *.stories.tsx files of the app in this folder",
	flags: {
		port: flag.number("port", {
			short: "p",
			valueName: "N",
			default: 4000,
			schema: s
				.number()
				.refine((n) => Number.isInteger(n) && n >= 0 && n < 65_536, "expects a port"),
			description: "Port to listen on, on this machine only; 0 picks a free one",
		}),
	},
	check: command({
		description: "Render every story once and list the ones that fail",
		flags: {
			json: flag.boolean("json", { description: "Print the report as JSON" }),
		},
	}),
	screenshot: command({
		description: "Write a picture of each story and print its path",
		arguments: {
			stories: argument.variadic(s.string(), {
				description:
					"Stories as views/list/empty, or a view, a story file or a folder for all of its stories; every story when left out",
			}),
		},
		flags: {
			...DRAWING_FLAGS,
			out: flag.string("out", {
				short: "o",
				valueName: "FOLDER",
				default: "node_modules/.cache/sdxc-stories",
				description: "Folder to write the pictures to",
			}),
			json: flag.boolean("json", { description: "Print the report as JSON" }),
		},
	}),
	diff: command({
		description: "Draw the stories of this version and of another one, and show what changed",
		arguments: {
			ref: argument(s.string(), {
				description: "Branch, tag or commit to compare with, from where this work split from it",
			}),
			stories: argument.variadic(s.string(), {
				description:
					"Stories as views/list/empty, or a view, a story file or a folder for all of its stories; every story when left out",
			}),
		},
		flags: {
			...DRAWING_FLAGS,
			out: flag.string("out", {
				short: "o",
				valueName: "FOLDER",
				default: "node_modules/.cache/sdxc-stories/diff",
				description: "Folder to write the page and its pictures to",
			}),
			json: flag.boolean("json", { description: "Print the report as JSON" }),
		},
	}),
});
