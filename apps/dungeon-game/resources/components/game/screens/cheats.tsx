/**
 * The cheats, over the pause of whoever found them, with the window of each one that only needs a number
 * or a name. The spells and the equipment have screens of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { GEM_BAGS, PURSES } from "~/app/services/game/cheats/balance";
import { objectionTo, refusalOf } from "~/app/services/game/cheats/cheats";
import { LASTING } from "~/app/services/game/cheats/state";
import { ATTRIBUTES } from "~/app/services/game/progress";
import { GODS } from "~/app/services/game/types";
import { stratumOf } from "~/app/services/game/world/strata";
import {
	CHEAT_FORGE_ID,
	CHEAT_SHELF_ID,
	CHEAT_WINDOWS,
	CHEATS_ID,
} from "~/app/services/play/cheat-ids";
import { placeText } from "~/app/services/play/world-words";

import {
	FloorWindow,
	GodWindow,
	GrowthWindow,
	LANDMARKS,
	PurseWindow,
	STEPS,
} from "../cheat-windows";
import { CHEAT_OPENERS, CheatsMenu } from "../cheats-menu";

import type { Answer } from "./cheat-answers";

import { answersOf, uses } from "./cheat-answers";

/** Shows the cheats, once they were found on this device. */
export function CheatsView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { desk, engine, settings, t } = play;
		let { progress } = engine;
		if (settings.tricks === null) return null;
		return (
			<>
				<CheatsMenu
					id={id}
					t={t}
					cheats={progress.cheats}
					tricks={settings.tricks}
					refusal={refusalOf(engine, "floor")}
					windows={CHEAT_WINDOWS}
				/>
				<FloorWindow
					id={CHEAT_WINDOWS.floor}
					t={t}
					floor={desk.floor}
					place={placeText(t, stratumOf(engine.seed, desk.floor, progress.world))}
				/>
				<PurseWindow
					id={CHEAT_WINDOWS.purse}
					t={t}
					progress={progress}
					refusal={objectionTo(engine, { kind: "gems", count: 1 })}
				/>
				<GrowthWindow id={CHEAT_WINDOWS.growth} t={t} progress={progress} />
				<GodWindow id={CHEAT_WINDOWS.god} t={t} god={progress.god} />
			</>
		);
	};
}

/** Turns a cheat of the look on or off, which is seen behind the menu. */
function flips(trick: "heads" | "greens"): Answer {
	return (play) => {
		play.settings.flipTrick(trick);
		void play.update();
	};
}

/** What each button does, by its `intent`. */
const ANSWERS: ReadonlyArray<readonly [string, Answer]> = [
	[CHEAT_OPENERS.spells, ({ screens }) => void screens.open(CHEAT_SHELF_ID)],
	[CHEAT_OPENERS.forge, ({ screens }) => void screens.open(CHEAT_FORGE_ID)],
	["trick-heads", flips("heads")],
	["trick-greens", flips("greens")],
	...PURSES.flatMap((amount): Array<[string, Answer]> => [
		[`cheat-coins-${amount}`, uses(() => ({ kind: "purse", of: "coins", amount }))],
		[`cheat-crystals-${amount}`, uses(() => ({ kind: "purse", of: "crystals", amount }))],
	]),
	...GEM_BAGS.map((count): [string, Answer] => [
		`cheat-gems-${count}`,
		uses(() => ({ kind: "gems", count })),
	]),
	["cheat-bestiary", uses(() => ({ kind: "bestiary" }))],
	["cheat-floor", uses(({ desk }) => ({ kind: "floor", floor: desk.floor }))],
	["cheat-attributes-next", uses(() => ({ kind: "attributes", to: "next" }))],
	["cheat-attributes-top", uses(() => ({ kind: "attributes", to: "top" }))],
	["cheat-level", uses(() => ({ kind: "level" }))],
	...LASTING.map((cheat): [string, Answer] => [
		`cheat-${cheat}`,
		uses(({ engine }) => ({
			kind: "lasting",
			cheat,
			isOn: !engine.progress.cheats[cheat],
		})),
	]),
	...STEPS.floor.map((by): [string, Answer] => [
		`cheat-floor-by-${by}`,
		({ desk }) => desk.moveFloor(by),
	]),
	...LANDMARKS.map((floor): [string, Answer] => [
		`cheat-floor-at-${floor}`,
		({ desk }) => desk.pickFloor(floor),
	]),
	...ATTRIBUTES.map((attribute): [string, Answer] => [
		`cheat-attribute-${attribute}`,
		uses(() => ({ kind: "attribute", attribute })),
	]),
	...GODS.map((god): [string, Answer] => [`cheat-god-${god}`, uses(() => ({ kind: "god", god }))]),
];

/** The cheats, which the pause opens. The pointer stays on what the mouse presses, in Safari too. */
export const CHEATS_SCREEN: Screen = {
	id: CHEATS_ID,
	View: CheatsView,
	intents: answersOf(ANSWERS),
};
