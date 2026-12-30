/**
 * What the buttons on the screen show of the game: what each hand strikes or blocks with, the item on
 * the belt, how charged a hit is, and what the roll would do next to somebody or something.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "~/app/services/game/engine";
import type { Look } from "~/app/services/game/look";
import type { MountId } from "~/app/services/game/mounts/kinds";
import type {
	BeltItem,
	Fixture,
	Gear,
	Hand,
	FocusItem,
	ShieldItem,
	WeaponItem,
} from "~/app/services/game/types";
import type { TOUCH_ICONS } from "~/resources/art/touch";

import { countOf } from "~/app/services/game/belt";
import { twoHanderOf } from "~/app/services/game/gear";
import { canSwitchMount, riddenBy } from "~/app/services/game/mounts/riding";
import { guardHand, heldIn } from "~/app/services/game/weapons/hands";
import { isShooting } from "~/app/services/game/weapons/moves";
import { CHARGE_STEPS } from "~/resources/art/touch";

import type { Status } from "./hud-layout";
import type { SpellView } from "./magic-view";

import { helpableOf } from "./company-view";
import { spellsOf } from "./magic-view";
import { chargeOf } from "./render/stance";
import { isOfWorld, WORLD_USES } from "./world-words";

/** What the roll button would do now. */
export type Use = Extract<
	keyof typeof TOUCH_ICONS,
	| "dodge"
	| "talk"
	| "open"
	| "use"
	| "sleep"
	| "pray"
	| "up"
	| "down"
	| `mount-${MountId}`
	| `alight-${MountId}`
>;

/** What using each thing looks like on the button. A fire gone out has nothing to give. */
const USES: Readonly<Record<Fixture["kind"], Use>> = {
	bed: "sleep",
	campfire: "sleep",
	statue: "pray",
	"high-altar": "use",
	memorial: "use",
	"notice-board": "use",
	"street-board": "use",
	"stairs-down": "down",
	dungeon: "down",
	"stairs-up": "up",
	"lair-stairs": "down",
	bag: "use",
	passage: "open",
	door: "open",
	counter: "talk",
	embers: "dodge",
	chest: "open",
	bookcase: "open",
	showcase: "open",
	loot: "use",
};

/** What a hand holds: a weapon, a shield, an object for spells, or nothing but its fist. */
export type HandView =
	| Pick<WeaponItem, "type" | "weapon" | "material">
	| Pick<ShieldItem, "type" | "material">
	| Pick<FocusItem, "type" | "focus" | "material">
	| { type: "fist" };

/** What the button of a hand shows; a weapon for two hands is in both. */
function handOf(gear: Gear, hand: Hand): HandView | null {
	let own = gear[hand];
	if (own?.type === "shield") return { type: "shield", material: own.material };
	if (own?.type === "focus") return { type: "focus", focus: own.focus, material: own.material };
	let held = heldIn(gear, hand);
	let item = held === null && guardHand(gear) === hand ? twoHanderOf(gear) : held?.item;
	if (item) return { type: "weapon", weapon: item.weapon, material: item.material };
	return held === null ? null : { type: "fist" };
}

/** What the buttons show, in values that are only different when a button looks different. */
export interface TouchView {
	peaceful: boolean;
	use: Use;
	/** What each hand does, or null while it has nothing to do. */
	right: HandView | null;
	left: HandView | null;
	/** The buttons of the hands that hold something that shoots, which a finger aims by dragging from them. */
	aims: ReadonlyArray<"attack" | "block">;
	skin: Look["skin"];
	item: BeltItem;
	/** How many of the chosen item are left. */
	count: number;
	/** How charged the attack is, from 0 to 1 by steps, or null while it is not charging. */
	charge: number | null;
	/** The spell of each place, or null for a free one, which has no button. */
	spells: ReadonlyArray<SpellView | null>;
}

/** What the roll button does where the character is. */
export function useOf(game: Game): Use {
	if (game.speech === null && helpableOf(game) !== null) return "use";
	if (game.speech !== null || game.listener() !== null) return "talk";
	let fixture = game.nearby();
	if (fixture === null) {
		let { mount } = game.hero;
		if (mount == null || !canSwitchMount(game)) return "dodge";
		return riddenBy(game.hero) === null ? `mount-${mount.kind}` : `alight-${mount.kind}`;
	}
	return isOfWorld(fixture) ? WORLD_USES[fixture.kind] : USES[fixture.kind];
}

/** Whether a hand holds something that shoots. */
export function shoots(gear: Gear, hand: Hand): boolean {
	let held = heldIn(gear, hand);
	return held !== null && isShooting(held.weapon);
}

/** The buttons that aim: the ones of the hands with something that shoots. */
function aimsOf(gear: Gear): TouchView["aims"] {
	return [
		...(shoots(gear, "right") ? (["attack"] as const) : []),
		...(shoots(gear, "left") ? (["block"] as const) : []),
	];
}

/** What the buttons show at this moment of the game. */
export function viewOf(game: Game, { skin }: Look): TouchView {
	let { hero, progress, weaponsAway } = game;
	let { belt } = progress;
	let { action } = hero;
	let isIdle = riddenBy(hero) !== null && progress.gear.left?.type === "shield";
	let charged = action.kind === "charge" ? chargeOf(hero, action) : null;
	return {
		peaceful: weaponsAway,
		use: useOf(game),
		right: handOf(progress.gear, "right"),
		left: isIdle ? null : handOf(progress.gear, "left"),
		aims: aimsOf(progress.gear),
		skin,
		item: belt.selected,
		count: countOf(belt, belt.selected),
		charge: charged === null ? null : Math.floor(charged * CHARGE_STEPS) / CHARGE_STEPS,
		spells: spellsOf(game),
	};
}

/** What the page tells the controls on each frame. */
export interface TouchScene {
	/** What the buttons show, or null while there is nothing to play. */
	view: TouchView | null;
	/** Whether the controls have an area of their own below the game. */
	upright: boolean;
	/** What a finger can touch of the status of the game. */
	status: Status;
}

/** Shows a moment of the game on the controls. */
export type ShowTouch = (scene: TouchScene) => void;
