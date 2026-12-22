/**
 * The game's keyboard map, in one list the rail cards, the status bar, the shortcuts window and
 * the key handler all read, laid out the way city builders taught players: Q/A/Z for zones, B to
 * bulldoze, `/` to pause. Keys match the character typed, so the map holds on any layout.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BuildingCategory } from "~/app/services/simulation/catalog";

import type { Tool } from "./tools";

import { networkMenu } from "./rail";
import { PLACEABLE_TYPES } from "./tools";

/** What a key press asks of the game. */
export type KeyAction =
	| { kind: "tool"; tool: Tool }
	/** Picks the first tool, or the next one when a tool of the list is already picked. */
	| { kind: "cycle"; group: string; tools: Tool[] }
	| { kind: "pause" }
	| { kind: "pace"; by: 1 | -1 }
	| { kind: "zoom"; by: 1 | -1 }
	/** One of five zoom levels, 1 the farthest. */
	| { kind: "zoom-level"; level: number }
	| { kind: "scroll"; dx: -1 | 0 | 1; dy: -1 | 0 | 1 }
	| { kind: "shortcuts" };

/** The headings the shortcuts window groups bindings under, in its order. */
export type KeyGroup = "zones" | "land" | "transport" | "networks" | "services" | "camera" | "time";

/** One key and what it does. `shift` matters only for letters, whose case says it. */
export interface KeyBinding {
	key: string;
	shift?: boolean;
	group: KeyGroup;
	action: KeyAction;
}

/**
 * Keys kept for tools still to come, so no binding takes them now: the denser zones (W/E, S/D,
 * X/C, and Shift+E, Shift+D for towers), highway, rail, subway, police, fire, waste, and Page
 * Up/Down for turning the map. Alt+R, the bus stop, rides a modifier the map never binds.
 */
export const RESERVED_KEYS: ReadonlyArray<{ key: string; shift?: boolean }> = [
	{ key: "w" },
	{ key: "e" },
	{ key: "s" },
	{ key: "d" },
	{ key: "x" },
	{ key: "c" },
	{ key: "e", shift: true },
	{ key: "d", shift: true },
	{ key: "r", shift: true },
	{ key: "t" },
	{ key: "t", shift: true },
	{ key: "p" },
	{ key: "f" },
	{ key: "y" },
	{ key: "PageUp" },
	{ key: "PageDown" },
];

/** The zoom each number key jumps to, 1 the farthest. */
export const ZOOM_LEVELS: ReadonlyArray<number> = [3, 6, 12, 24, 48];

/** The build tools for every placeable type in `categories`, in catalog order. */
function buildTools(categories: ReadonlyArray<BuildingCategory>): Tool[] {
	return PLACEABLE_TYPES.filter((type) => categories.includes(type.category)).map(
		(type): Tool => `build:${type.id}`,
	);
}

/** The producers of a network the engine lists, as build tools. */
function producersOf(network: string): Tool[] {
	let listing = networkMenu().find((entry) => entry.id === network);
	return (listing?.producers ?? []).map((id): Tool => `build:${id}`);
}

/** Every binding, grouped as the shortcuts window shows them. */
export const KEY_BINDINGS: ReadonlyArray<KeyBinding> = [
	{ key: "q", group: "zones", action: { kind: "tool", tool: "zone:residential" } },
	{ key: "a", group: "zones", action: { kind: "tool", tool: "zone:commercial" } },
	{ key: "z", group: "zones", action: { kind: "tool", tool: "zone:industrial" } },
	{ key: "m", group: "zones", action: { kind: "tool", tool: "zone:mixed" } },
	{ key: "v", group: "zones", action: { kind: "tool", tool: "zone:none" } },
	{ key: "b", group: "land", action: { kind: "tool", tool: "demolish" } },
	{ key: "g", group: "land", action: { kind: "tool", tool: "grade" } },
	{ key: "r", group: "transport", action: { kind: "tool", tool: "road" } },
	{
		key: "l",
		group: "networks",
		action: { kind: "cycle", group: "electricity", tools: producersOf("electricity") },
	},
	{
		key: "i",
		group: "networks",
		action: { kind: "cycle", group: "water", tools: producersOf("water") },
	},
	{
		key: "h",
		group: "services",
		action: { kind: "cycle", group: "health", tools: buildTools(["health"]) },
	},
	{
		key: "k",
		group: "services",
		action: { kind: "cycle", group: "education", tools: buildTools(["education"]) },
	},
	{
		key: "j",
		group: "services",
		action: { kind: "cycle", group: "park", tools: buildTools(["park"]) },
	},
	{ key: "Escape", group: "camera", action: { kind: "tool", tool: "inspect" } },
	{ key: "+", group: "camera", action: { kind: "zoom", by: 1 } },
	{ key: "-", group: "camera", action: { kind: "zoom", by: -1 } },
	...ZOOM_LEVELS.map((_, index): KeyBinding => ({
		key: String(index + 1),
		group: "camera",
		action: { kind: "zoom-level", level: index + 1 },
	})),
	{ key: "ArrowUp", group: "camera", action: { kind: "scroll", dx: 0, dy: -1 } },
	{ key: "ArrowDown", group: "camera", action: { kind: "scroll", dx: 0, dy: 1 } },
	{ key: "ArrowLeft", group: "camera", action: { kind: "scroll", dx: -1, dy: 0 } },
	{ key: "ArrowRight", group: "camera", action: { kind: "scroll", dx: 1, dy: 0 } },
	{ key: "/", group: "time", action: { kind: "pause" } },
	{ key: ",", group: "time", action: { kind: "pace", by: -1 } },
	{ key: ".", group: "time", action: { kind: "pace", by: 1 } },
	{ key: "?", group: "time", action: { kind: "shortcuts" } },
];

/** Keys some layouts type for a bound one: `=` sits under `+`, and numpad keys send their own. */
const ALIASES: Readonly<Record<string, string>> = { "=": "+", _: "-" };

/** A binding's identity: the letter lowercased with its shift, or the character as typed. */
function identity(key: string, shift = false): string {
	return /^[a-z]$/i.test(key) ? `${key.toLowerCase()}${shift ? "+shift" : ""}` : key;
}

/**
 * The action a key press asks for, or null for a key the game leaves alone: presses with Ctrl,
 * Cmd or Alt stay the browser's, and presses while typing in a field reach the field.
 */
export function actionForKey(event: {
	key: string;
	shiftKey: boolean;
	altKey: boolean;
	ctrlKey: boolean;
	metaKey: boolean;
	target: EventTarget | null;
}): KeyAction | null {
	if (event.altKey || event.ctrlKey || event.metaKey || isTyping(event.target)) return null;
	let key = ALIASES[event.key] ?? event.key;
	let pressed = identity(key, /^[a-z]$/i.test(key) && event.shiftKey);
	return (
		KEY_BINDINGS.find((binding) => identity(binding.key, binding.shift) === pressed)?.action ?? null
	);
}

/** The key that picks `tool`, directly or by cycling, as the rail card shows it. */
export function keyForTool(tool: Tool): string | undefined {
	let binding = KEY_BINDINGS.find(
		({ action }) =>
			(action.kind === "tool" && action.tool === tool) ||
			(action.kind === "cycle" && action.tools.includes(tool)),
	);
	return binding === undefined ? undefined : keyLabel(binding);
}

/** The key that runs the first binding of `kind`, as a control's hint shows it. */
export function keyFor(kind: KeyAction["kind"], by?: 1 | -1): string {
	let binding = KEY_BINDINGS.find(
		({ action }) =>
			action.kind === kind && (by === undefined || ("by" in action && action.by === by)),
	);
	return binding === undefined ? "" : keyLabel(binding);
}

/** How a binding's key prints: letters in capitals, arrows as arrows. */
export function keyLabel(binding: { key: string; shift?: boolean }): string {
	let arrows: Record<string, string> = {
		ArrowUp: "↑",
		ArrowDown: "↓",
		ArrowLeft: "←",
		ArrowRight: "→",
		Escape: "Esc",
	};
	let key =
		arrows[binding.key] ?? (binding.key.length === 1 ? binding.key.toUpperCase() : binding.key);
	return binding.shift === true ? `⇧${key}` : key;
}

/** Whether a key press lands in something that takes text, where letters are the player's typing. */
function isTyping(target: EventTarget | null): boolean {
	if (typeof Element === "undefined" || !(target instanceof Element)) return false;
	return target.closest("input, textarea, select, [contenteditable]") !== null;
}

/** Whether two bindings would answer the same press. */
export function sameKey(a: { key: string; shift?: boolean }, b: { key: string; shift?: boolean }) {
	return identity(a.key, a.shift) === identity(b.key, b.shift);
}
