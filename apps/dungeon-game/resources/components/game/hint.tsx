/**
 * A button of the game as it looks on the device in use, next to what it does: a key with its letter,
 * the button of a PlayStation controller by its shape, or the drawing on the button of a screen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { css } from "remix/component";

import type { Device } from "~/app/services/play/input";
import type { Use } from "~/app/services/play/touch-view";
import type { Drawing } from "~/resources/art/item";
import type { Grid, Palette } from "~/resources/art/sprite";

import { ICONS } from "~/resources/art/gear";
import { TOUCH_ICONS } from "~/resources/art/touch";

import { PixelIcon, px } from "./pixel-icon";

/** What the player can do, in the order the controls are listed. */
export const ACTIONS = [
	"move",
	"block",
	"attack",
	"dodge",
	"item",
	"swap",
	"run",
	"pause",
] as const;

/** Something the player can do. */
export type Action = (typeof ACTIONS)[number];

/** The keys of each action. */
const KEYS: Readonly<Record<Action, ReadonlyArray<string>>> = {
	move: ["←", "↑", "↓", "→"],
	block: ["A"],
	attack: ["S"],
	dodge: ["D"],
	item: ["F"],
	swap: ["R"],
	run: ["Shift"],
	pause: ["Q", "Esc"],
};

/** The buttons on the shoulders of the controller, which have their names printed on them. */
const SHOULDERS: Readonly<Partial<Record<Action, string>>> = {
	attack: "R1",
	block: "L1",
	item: "R2",
	run: "L2",
};

/** The colors of the controller's buttons. */
const PAD_PAINT: Palette = {
	o: "#0a0818",
	k: "#2a2c48",
	l: "#565a88",
	x: "#a8c4ff",
	w: "#f0ecff",
};

/** The left stick, seen from above, with the letter a PlayStation game marks it with. */
const STICK: Grid = [
	"....ooooo....",
	"..oolllllo...",
	".olkkkkkkko..",
	".okkwkkkkko..",
	"olkkwkkkkkko.",
	"okkkwkkkkkko.",
	"okkkwkkkkkko.",
	"okkkwwwwkkko.",
	".okkkkkkkko..",
	".okkkkkkkko..",
	"..ookkkkoo...",
	"....oooo.....",
];

const CROSS: Grid = [
	"....ooooo....",
	"..oolllllo...",
	".olkkkkkkko..",
	".okxkkkkxko..",
	"olkkxkkxkkko.",
	"okkkkxxkkkko.",
	"okkkkxxkkkko.",
	"okkkxkkxkkko.",
	".okxkkkkxko..",
	".okkkkkkkko..",
	"..ookkkkoo...",
	"....oooo.....",
];

/** The four arrows of the controller, with the ones to the left and to the right lit. */
const ARROWS: Grid = [
	"....ooooo....",
	"...olllllo...",
	"...olkkklo...",
	"oooolkkkloooo",
	"olllllklllllo",
	"olkwkkkkkwklo",
	"olwwkkkkkwwlo",
	"olkwkkkkkwklo",
	"olllllklllllo",
	"oooolkkkloooo",
	"...olkkklo...",
	"...olllllo...",
	"....ooooo....",
];

/** The small button with three lines that pauses. */
const LINES: Grid = [
	"..ooooooo..",
	".olllllllo.",
	"olkkkkkkkko",
	"okkwwwwwkko",
	"okkkkkkkkko",
	"okkwwwwwkko",
	"okkkkkkkkko",
	"okkwwwwwkko",
	"okkkkkkkkko",
	"okkkkkkkkko",
	".okkkkkkko.",
	"..ooooooo..",
];

/** What each action looks like on the screen. The roll shows its use when it has another one. */
const ON_SCREEN: Readonly<Record<Action, Drawing>> = {
	move: TOUCH_ICONS.walk,
	run: TOUCH_ICONS.run,
	attack: TOUCH_ICONS.attack,
	block: TOUCH_ICONS.block,
	dodge: TOUCH_ICONS.dodge,
	item: ICONS.potion,
	swap: TOUCH_ICONS.swap,
	pause: TOUCH_ICONS.pause,
};

namespace Cap {
	export interface Props {
		/** Whether it is a shoulder button of the controller instead of a key. */
		shoulder?: boolean;
		children: RemixNode;
	}
}

/** A key, or a shoulder button, with what is printed on it. */
function Cap(handle: Handle<Cap.Props>) {
	return () => {
		let { children, shoulder = false } = handle.props;
		let [face, side, ink] = shoulder
			? ["#2a2c48", "#565a88", "#f0ecff"]
			: ["#e8e4ff", "#8d88b8", "#1a1030"];
		let light = shoulder ? `inset 0 ${px(1)} 0 ${side}` : `inset 0 ${px(-2)} 0 ${side}`;
		return (
			<kbd
				style={{
					background: face,
					color: ink,
					boxShadow: [
						light,
						`0 ${px(-1)} 0 #0a0818`,
						`0 ${px(1)} 0 #0a0818`,
						`${px(-1)} 0 0 #0a0818`,
						`${px(1)} 0 0 #0a0818`,
					].join(", "),
				}}
				mix={css({
					display: "block",
					boxSizing: "border-box",
					blockSize: px(12),
					minInlineSize: px(11),
					margin: `${px(1)} ${px(1)} 0`,
					paddingInline: `${px(3)} ${px(2)}`,
					font: "inherit",
					lineHeight: px(10),
					textAlign: "start",
					textShadow: "none",
				})}
			>
				{children}
			</kbd>
		);
	};
}

namespace Button {
	export interface Props {
		action: Action;
		device: Device;
		/** The name of the left stick in the player's language. */
		stick: string;
		/** What the roll does here, for the drawing on the screen. */
		use?: Use;
	}
}

/** The button of an action, as it looks on a device. */
export function Button(handle: Handle<Button.Props>) {
	return () => {
		let { action, device, stick, use } = handle.props;
		let shoulder = SHOULDERS[action];
		if (device === "touch") {
			let { grid, palette } = use === undefined ? ON_SCREEN[action] : TOUCH_ICONS[use];
			return (
				<span mix={css({ display: "flex", marginBlock: px(-4), alignSelf: "center" })}>
					<PixelIcon grid={grid} palette={palette} />
				</span>
			);
		}
		if (device === "keyboard") {
			return (
				<span mix={css({ display: "flex", gap: px(1) })}>
					{KEYS[action].map((key) => (
						<Cap key={key}>{key}</Cap>
					))}
				</span>
			);
		}
		if (shoulder !== undefined) return <Cap shoulder>{shoulder}</Cap>;
		if (action === "swap") return <PixelIcon grid={ARROWS} palette={PAD_PAINT} label="← →" />;
		if (action === "move") return <PixelIcon grid={STICK} palette={PAD_PAINT} label={stick} />;
		if (action === "pause") return <PixelIcon grid={LINES} palette={PAD_PAINT} label="Options" />;
		return <PixelIcon grid={CROSS} palette={PAD_PAINT} label="✕" />;
	};
}

namespace Hint {
	export interface Props extends Button.Props {
		/** What the button does here. */
		children: RemixNode;
	}
}

/** Shows a button and its use. */
export function Hint(handle: Handle<Hint.Props>) {
	return () => {
		let { action, children, device, stick, use } = handle.props;
		return (
			<span mix={css({ display: "flex", gap: px(5) })}>
				<Button action={action} device={device} stick={stick} use={use} />
				<span>{children}</span>
			</span>
		);
	};
}
