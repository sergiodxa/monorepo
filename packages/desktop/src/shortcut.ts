/**
 * The keyboard shortcut type: modifiers in the order macOS shows them (⌃⌥⇧⌘), then one key,
 * so every combination has one spelling and a typo fails to typecheck. `parseShortcut`
 * turns text typed at run time, aliases included, into that spelling.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The modifiers of a shortcut, each followed by `+`, in ⌃⌥⇧⌘ order. */
export type ShortcutModifiers = `${"ctrl+" | ""}${"option+" | ""}${"shift+" | ""}${"cmd+" | ""}`;

/** A key a shortcut ends with: a letter, digit, punctuation key, named key or F1–F20. */
export type ShortcutKey =
	| "a"
	| "b"
	| "c"
	| "d"
	| "e"
	| "f"
	| "g"
	| "h"
	| "i"
	| "j"
	| "k"
	| "l"
	| "m"
	| "n"
	| "o"
	| "p"
	| "q"
	| "r"
	| "s"
	| "t"
	| "u"
	| "v"
	| "w"
	| "x"
	| "y"
	| "z"
	| "0"
	| "1"
	| "2"
	| "3"
	| "4"
	| "5"
	| "6"
	| "7"
	| "8"
	| "9"
	| "-"
	| "="
	| "["
	| "]"
	| ";"
	| "'"
	| ","
	| "."
	| "/"
	| "\\"
	| "`"
	| "space"
	| "return"
	| "tab"
	| "escape"
	| "backspace"
	| "delete"
	| "up"
	| "down"
	| "left"
	| "right"
	| "home"
	| "end"
	| "pageup"
	| "pagedown"
	| `f${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20}`;

/**
 * A keyboard shortcut such as `"cmd+n"`, `"shift+cmd+s"` or `"ctrl+option+cmd+space"`.
 * Modifiers come in ⌃⌥⇧⌘ order, so `"cmd+shift+s"` is a type error; `parseShortcut` fixes it.
 */
export type Shortcut = `${ShortcutModifiers}${ShortcutKey}`;

/** Modifier names `parseShortcut` reads, by the spelling a {@link Shortcut} uses. */
const MODIFIER_ALIASES: Record<string, "ctrl" | "option" | "shift" | "cmd"> = {
	ctrl: "ctrl",
	control: "ctrl",
	option: "option",
	opt: "option",
	alt: "option",
	shift: "shift",
	cmd: "cmd",
	command: "cmd",
	meta: "cmd",
};

/** Key names `parseShortcut` reads besides the ones a {@link Shortcut} spells. */
const KEY_ALIASES: Record<string, ShortcutKey> = {
	enter: "return",
	esc: "escape",
	minus: "-",
	forwarddelete: "delete",
};

/** Every single-character and named key, for checking text at run time. */
const KEYS = new Set<string>([
	..."abcdefghijklmnopqrstuvwxyz0123456789-=[];',./\\`".split(""),
	"space",
	"return",
	"tab",
	"escape",
	"backspace",
	"delete",
	"up",
	"down",
	"left",
	"right",
	"home",
	"end",
	"pageup",
	"pagedown",
	...Array.from({ length: 20 }, (_, index) => `f${index + 1}`),
]);

/** The order modifiers take in a {@link Shortcut}. */
const MODIFIER_ORDER = ["ctrl", "option", "shift", "cmd"] as const;

/**
 * Reads `text` typed at run time, such as a combination stored in a setting, in any case
 * and modifier order and with aliases (`alt`, `command`, `esc`), as its one {@link Shortcut}
 * spelling; `null` for an unknown key or modifier, or a modifier given twice.
 *
 * @example parseShortcut("Cmd+Alt+N"); // "option+cmd+n"
 */
export function parseShortcut(text: string): Shortcut | null {
	let parts = text.trim().toLowerCase().split("+");
	let last = parts.pop();
	if (last === undefined) return null;
	let key = KEY_ALIASES[last] ?? last;
	if (!KEYS.has(key)) return null;
	let modifiers = new Set<string>();
	for (let part of parts) {
		let modifier = MODIFIER_ALIASES[part];
		if (!modifier || modifiers.has(modifier)) return null;
		modifiers.add(modifier);
	}
	let prefix = MODIFIER_ORDER.filter((modifier) => modifiers.has(modifier))
		.map((modifier) => `${modifier}+`)
		.join("");
	return `${prefix}${key}` as Shortcut;
}
