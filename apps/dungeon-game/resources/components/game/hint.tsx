/**
 * A button of the game as it looks on the device in use, next to what it does: a key with its letter,
 * the button of a PlayStation controller by its shape, or the drawing on the button of a screen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { css } from "remix/component";

import type { SpellId } from "~/app/services/game/magic/spells";
import type { Hand } from "~/app/services/game/types";
import type { Device } from "~/app/services/play/input";
import type { Use } from "~/app/services/play/touch-view";
import type { Drawing } from "~/resources/art/item";
import type { Grid, Palette } from "~/resources/art/sprite";

import { ICONS } from "~/resources/art/gear";
import { SPELL_ICONS } from "~/resources/art/spells/looks/index";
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
	"spells",
	"aim",
	"run",
	"map",
	"pause",
] as const;

/** Casting the spell of each place, from the first to the last. */
export const SPELL_ACTIONS = ["spell-1", "spell-2", "spell-3"] as const;

/** Something the player can do. */
export type Action = (typeof ACTIONS)[number] | (typeof SPELL_ACTIONS)[number];

/** The action whose button is the one of each hand. */
export const HAND_ACTIONS = { left: "block", right: "attack" } as const satisfies Record<
	Hand,
	Action
>;

/** Whether an action has a button of its own on a device: only the controller has a stick to aim. */
export function isOnDevice(action: Action, device: Device): boolean {
	return action !== "aim" || device === "gamepad";
}

/** The keys of each action. */
const KEYS: Readonly<Record<Action, ReadonlyArray<string>>> = {
	move: ["←", "↑", "↓", "→"],
	block: ["A"],
	attack: ["S"],
	dodge: ["D"],
	item: ["F"],
	swap: ["G"],
	spells: ["W", "E", "R"],
	"spell-1": ["W"],
	"spell-2": ["E"],
	"spell-3": ["R"],
	aim: [],
	run: ["Shift"],
	map: ["Tab"],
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

/** The right stick, with its own letter. */
const AIM_STICK: Grid = [
	"....ooooo....",
	"..oolllllo...",
	".olkkkkkkko..",
	".okwwwkkkko..",
	"olkwkkwkkkko.",
	"okkwkkwkkkko.",
	"okkwwwkkkkko.",
	"okkwkwkkkkko.",
	".okwkkwkkko..",
	".okkkkkkkko..",
	"..ookkkkoo...",
	"....oooo.....",
];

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

const SQUARE: Grid = [
	"....ooooo....",
	"..oolllllo...",
	".olkkkkkkko..",
	".okxxxxxxko..",
	"olkxkkkkxkko.",
	"okkxkkkkxkko.",
	"okkxkkkkxkko.",
	"okkxkkkkxkko.",
	".okxxxxxxko..",
	".okkkkkkkko..",
	"..ookkkkoo...",
	"....oooo.....",
];

const TRIANGLE: Grid = [
	"....ooooo....",
	"..oolllllo...",
	".olkkxxkkko..",
	".okkkxxkkko..",
	"olkkxkkxkkko.",
	"okkkxkkxkkko.",
	"okkxkkkkxkko.",
	"okkxkkkkxkko.",
	".okxxxxxxko..",
	".okkkkkkkko..",
	"..ookkkkoo...",
	"....oooo.....",
];

const CIRCLE: Grid = [
	"....ooooo....",
	"..oolllllo...",
	".olkkxxkkko..",
	".okkxkkxkko..",
	"olkxkkkkxkko.",
	"okkxkkkkxkko.",
	"okkxkkkkxkko.",
	"okkxkkkkxkko.",
	".okkxkkxkko..",
	".okkkxxkkko..",
	"..ookkkkoo...",
	"....oooo.....",
];

/** The button of each spell, in the color a PlayStation controller gives its shape. */
const SPELL_CAPS = [
	{ grid: SQUARE, palette: { ...PAD_PAINT, x: "#f0a0d8" }, label: "□" },
	{ grid: TRIANGLE, palette: { ...PAD_PAINT, x: "#78e0b8" }, label: "△" },
	{ grid: CIRCLE, palette: { ...PAD_PAINT, x: "#ff8878" }, label: "○" },
] as const;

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

/** The touchpad, seen from above, with a finger's place lit. */
const TOUCHPAD: Grid = [
	"..oooooooooooooo..",
	".ollllllllllllllo.",
	"olkkkkkkkkkkkkkkko",
	"okkkkkkkwwkkkkkkko",
	"okkkkkkwwwwkkkkkko",
	"okkkkkkwwwwkkkkkko",
	"okkkkkkkwwkkkkkkko",
	"okkkkkkkkkkkkkkkko",
	".okkkkkkkkkkkkkko.",
	"..okkkkkkkkkkkko..",
	"...oooooooooooo...",
];

/** The map in the corner, which a finger touches to see all of it. */
const ROOMS: Grid = [
	".....oooooo.....",
	".....osssso.....",
	".....osssso.....",
	".....osssso.....",
	"oooooooooooooooo",
	"ossssoyyyyosssso",
	"ossssoyyyyosssso",
	"ossssoyyyyosssso",
	"oooooooooooooooo",
];

const ROOMS_PAINT: Palette = { o: "#0a0818", s: "#9a94c4", y: "#ffe48a" };

/** What each action looks like on the screen. The roll shows its use when it has another one. */
const ON_SCREEN: Readonly<Record<Action, Drawing>> = {
	move: TOUCH_ICONS.walk,
	run: TOUCH_ICONS.run,
	attack: TOUCH_ICONS.attack,
	block: TOUCH_ICONS.block,
	dodge: TOUCH_ICONS.dodge,
	item: ICONS.potion,
	swap: TOUCH_ICONS.swap,
	map: { grid: ROOMS, palette: ROOMS_PAINT },
	spells: SPELL_ICONS.fireball,
	"spell-1": SPELL_ICONS.fireball,
	"spell-2": SPELL_ICONS.fireball,
	"spell-3": SPELL_ICONS.fireball,
	aim: TOUCH_ICONS.walk,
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

/** Which of the three spells an action casts, as a range that is empty for any other action. */
function slotOf(action: Action): [from: number, to: number] {
	let slot = SPELL_ACTIONS.findIndex((one) => one === action);
	return [Math.max(0, slot), slot + 1];
}

namespace Button {
	export interface Props {
		action: Action;
		device: Device;
		/** The name of the stick it is on, in the player's language. */
		stick: string;
		/** What the roll does here, for the drawing on the screen. */
		use?: Use;
		/** The spell it casts, for the drawing on the screen. */
		spell?: SpellId;
	}
}

/** The button of an action, as it looks on a device. */
export function Button(handle: Handle<Button.Props>) {
	return () => {
		let { action, device, spell, stick, use } = handle.props;
		let shoulder = SHOULDERS[action];
		if (device === "touch") {
			let shown = use === undefined ? ON_SCREEN[action] : TOUCH_ICONS[use];
			let { grid, palette } = spell === undefined ? shown : SPELL_ICONS[spell];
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
		let caps = action === "spells" ? SPELL_CAPS : SPELL_CAPS.slice(...slotOf(action));
		if (caps.length > 0) {
			return (
				<span mix={css({ display: "flex", gap: px(1) })}>
					{caps.map(({ grid, label, palette }) => (
						<PixelIcon key={label} grid={grid} palette={palette} label={label} />
					))}
				</span>
			);
		}
		if (shoulder !== undefined) return <Cap shoulder>{shoulder}</Cap>;
		if (action === "swap") return <PixelIcon grid={ARROWS} palette={PAD_PAINT} label="← →" />;
		if (action === "aim") return <PixelIcon grid={AIM_STICK} palette={PAD_PAINT} label={stick} />;
		if (action === "move") return <PixelIcon grid={STICK} palette={PAD_PAINT} label={stick} />;
		if (action === "map") return <PixelIcon grid={TOUCHPAD} palette={PAD_PAINT} label="Touchpad" />;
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
		let { action, children, device, spell, stick, use } = handle.props;
		return (
			<span mix={css({ display: "flex", gap: px(5) })}>
				<Button action={action} device={device} stick={stick} use={use} spell={spell} />
				<span>{children}</span>
			</span>
		);
	};
}

/** What a menu understands on every device: pressing what the pointer is on, and going back. */
const MENU_BUTTONS = {
	accept: { key: "Enter", pad: { grid: CROSS, palette: PAD_PAINT, label: "✕" } },
	back: { key: "Esc", pad: SPELL_CAPS[2] },
} as const;

namespace MenuHint {
	export interface Props {
		does: keyof typeof MENU_BUTTONS;
		device: Device;
		/** What it does here. */
		children: RemixNode;
	}
}

/** Shows a button of the menus and its use, or nothing under a finger, which presses things themselves. */
export function MenuHint(handle: Handle<MenuHint.Props>) {
	return () => {
		let { children, device, does } = handle.props;
		if (device === "touch") return null;
		let { key, pad } = MENU_BUTTONS[does];
		return (
			<span mix={css({ display: "flex", gap: px(4) })}>
				{device === "keyboard" ? (
					<Cap>{key}</Cap>
				) : (
					<PixelIcon grid={pad.grid} palette={pad.palette} label={pad.label} />
				)}
				<span>{children}</span>
			</span>
		);
	};
}
