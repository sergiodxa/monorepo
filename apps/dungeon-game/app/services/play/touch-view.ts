/**
 * What the buttons on the screen show of the game: the sword and the shield in hand, what is chosen on
 * the belt, how charged a hit is, and what the roll would do next to somebody or something.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "~/app/services/game/engine";
import type { Look } from "~/app/services/game/look";
import type { BeltItem, Fixture, Gear } from "~/app/services/game/types";
import type { TOUCH_ICONS } from "~/resources/art/touch";

import { SPIN } from "~/app/services/game/balance";
import { CHARGE_STEPS } from "~/resources/art/touch";

/** What the roll button would do now. */
export type Use = Extract<
	keyof typeof TOUCH_ICONS,
	"dodge" | "talk" | "open" | "use" | "sleep" | "pray" | "up" | "down"
>;

/** What using each thing looks like on the button. A fire gone out has nothing to give. */
const USES: Readonly<Record<Fixture["kind"], Use>> = {
	bed: "sleep",
	campfire: "sleep",
	statue: "pray",
	altar: "pray",
	"stairs-down": "down",
	dungeon: "down",
	"stairs-up": "up",
	bag: "use",
	passage: "open",
	door: "open",
	counter: "talk",
	embers: "dodge",
};

/** What the buttons show, in values that are only different when a button looks different. */
export interface TouchView {
	peaceful: boolean;
	use: Use;
	sword: Gear["sword"];
	shield: Gear["shield"];
	skin: Look["skin"];
	item: BeltItem;
	/** How many of the chosen item are left. */
	count: number;
	/** How charged the attack is, from 0 to 1 by steps, or null while it is not charging. */
	charge: number | null;
}

/** What the roll button does where the character is. */
export function useOf(game: Game): Use {
	if (game.speech !== null || game.listener() !== null) return "talk";
	let fixture = game.nearby();
	return fixture === null ? "dodge" : USES[fixture.kind];
}

/** What the buttons show at this moment of the game. */
export function viewOf(game: Game, { skin }: Look): TouchView {
	let { hero, progress, weaponsAway } = game;
	let { belt, gear } = progress;
	let { action } = hero;
	let charged = action.kind === "charge" ? Math.min(1, action.time / SPIN.hold) : null;
	return {
		peaceful: weaponsAway,
		use: useOf(game),
		sword: gear.sword,
		shield: gear.shield,
		skin,
		item: belt.selected,
		count: belt.selected === "potion" ? belt.potions : belt.stones,
		charge: charged === null ? null : Math.floor(charged * CHARGE_STEPS) / CHARGE_STEPS,
	};
}
