/**
 * The frame every window of the game shares: a gold band lit from the upper left inside a dark edge,
 * with its corners cut by whole pixels, on the night blue of the title's menu.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { css } from "remix/component";

import type { Voice, VoiceFrame } from "~/resources/art/voices";

import { addressOf } from "~/resources/art/paths";
import { VOICE_FRAMES, VOICES } from "~/resources/art/voices";

import { PixelIcon, px } from "./pixel-icon";

/** The colors of the windows and of what is written on them. */
export const INK = {
	/** The inside of a window, and a place sunk into it. */
	window: "#141844",
	well: "#0b0d2a",
	/** The line under the light of the frame. */
	seam: "#0a0818",
	/** The row the player is on. */
	row: "#2a3380",
	text: "#f0ecff",
	quiet: "#b4c0ec",
	faint: "#6670a8",
	gold: "#ffdf6a",
	rise: "#b0f080",
} as const;

/** The bands of the frame from the inside out, by the light that falls on each side. */
const BANDS = [
	{ distance: 1, lit: "#e8c870", shaded: "#e8c870" },
	{ distance: 2, lit: "#fff0b0", shaded: "#a06c34" },
	{ distance: 3, lit: "#1a1030", shaded: "#1a1030" },
] as const;

/** How many pixels the frame takes around a window. */
export const FRAME = BANDS.length;

/**
 * The frame as shadows without blur. Each band is the window moved by its distance in every direction
 * that adds up to it, which leaves the corners stepped.
 */
const FRAME_SHADOW = BANDS.flatMap(({ distance, lit, shaded }) => {
	let shadows: string[] = [];
	for (let x = -distance; x <= distance; x++) {
		let y = distance - Math.abs(x);
		for (let side of y === 0 ? [0] : [-y, y]) {
			let isLit = side < 0 || (side === 0 && x < 0);
			shadows.push(`${px(x)} ${px(side)} 0 0 ${isLit ? lit : shaded}`);
		}
	}
	return shadows;
}).join(", ");

/** The looks of a window, for a box that is one without being a panel. */
export const FRAMED = {
	border: `${px(1)} solid ${INK.seam}`,
	background: INK.window,
	boxShadow: FRAME_SHADOW,
	color: INK.text,
} as const;

/** The room between the frame of a window and what it holds, for a menu and for a line or two. */
export const PADDING = { menu: `${px(7)} ${px(8)}`, snug: `${px(3)} ${px(6)}` } as const;

/** The room between the outer edge of a window and what it holds, the same with any frame. */
const ROOM = { menu: { block: 11, inline: 12 }, snug: { block: 7, inline: 10 } } as const;

/** The least pixels between what a snug window holds and what stands on its edge. */
const CLEAR = 1;

/** The picture of each frame, ready for a style. */
const PICTURES = Object.fromEntries(
	VOICES.map((voice) => {
		let { grid, palette } = VOICE_FRAMES[voice];
		return [voice, `url("${addressOf(grid, palette)}")`];
	}),
) as Record<Voice, string>;

/**
 * The room a voice leaves inside its frame. What stands on the frame takes its height from the room over
 * and under the words, so a window with a voice is as tall as a menu with the same content.
 */
function paddingOf({ crest, edge }: VoiceFrame, isSnug: boolean): string {
	let { block, inline } = isSnug ? ROOM.snug : ROOM.menu;
	let inside = crest === null ? 0 : crest.grid.length - crest.out + CLEAR;
	let below =
		crest === null ? block : Math.max(edge, isSnug && crest.edge === "bottom" ? inside : 0);
	let above = Math.max(
		edge,
		block * 2 - below - (crest?.out ?? 0),
		isSnug && crest?.edge === "top" ? inside : 0,
	);
	let beside = Math.max(inline, edge) - edge;
	return `${px(above - edge)} ${px(beside)} ${px(below - edge)}`;
}

namespace Panel {
	export interface Props {
		/** Whether it holds a line or two instead of a menu. */
		snug?: boolean;
		/** Whose words it holds, which its frame tells. A window of the player's own things has none. */
		voice?: Voice;
		children: RemixNode;
	}
}

/** Shows a window around its content. */
export function Panel(handle: Handle<Panel.Props>) {
	return () => {
		let { children, snug = false, voice } = handle.props;
		if (voice !== undefined) {
			return (
				<VoicePanel snug={snug} voice={voice}>
					{children}
				</VoicePanel>
			);
		}
		return (
			<div
				style={{ padding: snug ? PADDING.snug : PADDING.menu }}
				mix={css({ boxSizing: "border-box", margin: px(FRAME), ...FRAMED })}
			>
				{children}
			</div>
		);
	};
}

namespace VoicePanel {
	export interface Props {
		snug: boolean;
		voice: Voice;
		children: RemixNode;
	}
}

/** The window of somebody's words, in the frame that tells whose they are. */
function VoicePanel(handle: Handle<VoicePanel.Props>) {
	return () => {
		let { children, snug, voice } = handle.props;
		let frame = VOICE_FRAMES[voice];
		let { crest, edge, palette } = frame;
		return (
			<div
				data-voice={voice}
				style={{
					padding: paddingOf(frame, snug),
					marginBlock: crest?.edge === "top" ? `${px(crest.out)} 0` : `0 ${px(crest?.out ?? 0)}`,
					borderWidth: px(edge),
					borderImageSource: PICTURES[voice],
					borderImageSlice: `${edge} fill`,
				}}
				mix={css({
					boxSizing: "border-box",
					position: "relative",
					borderStyle: "solid",
					borderColor: "transparent",
					borderImageRepeat: "stretch",
					imageRendering: "pixelated",
					color: INK.text,
				})}
			>
				{crest === null ? null : (
					<div
						aria-hidden="true"
						style={{
							[crest.edge === "top" ? "insetBlockStart" : "insetBlockEnd"]: px(-edge - crest.out),
							insetInlineStart:
								crest.from === null
									? `round(50% - ${px(crest.grid[0]!.length / 2)}, 1px)`
									: px(crest.from - edge),
						}}
						mix={css({ position: "absolute", pointerEvents: "none" })}
					>
						<PixelIcon grid={crest.grid} palette={palette} />
					</div>
				)}
				{children}
			</div>
		);
	};
}

namespace Heading {
	export interface Props {
		id?: string;
		children: RemixNode;
	}
}

/** The name of a window or of a part of it. */
export function Heading(handle: Handle<Heading.Props>) {
	return () => (
		<h2 id={handle.props.id} mix={css({ margin: "0", color: INK.gold })}>
			{handle.props.children}
		</h2>
	);
}
