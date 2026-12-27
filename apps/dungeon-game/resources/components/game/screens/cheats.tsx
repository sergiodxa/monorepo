/**
 * The cheats, over the pause of whoever found them, with the window of each one that needs to know more
 * and the question before the first.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Cheat } from "~/app/services/game/cheats/cheats";
import type { Play } from "~/app/services/play/play";
import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { refusalOf } from "~/app/services/game/cheats/cheats";
import { LASTING } from "~/app/services/game/cheats/state";
import { SLOTS } from "~/app/services/game/magic/balance";
import { SPELLS } from "~/app/services/game/magic/spells";
import { ATTRIBUTES } from "~/app/services/game/progress";
import { GODS } from "~/app/services/game/types";
import { stratumOf } from "~/app/services/game/world/strata";
import { CHEAT_WINDOWS, CHEATS_ID, MARK_ID } from "~/app/services/play/cheat-desk";
import { placeText } from "~/app/services/play/world-words";

import {
	FloorWindow,
	GodWindow,
	GrowthWindow,
	LANDMARKS,
	SpellsWindow,
	STEPS,
} from "../cheat-windows";
import { CheatsMenu } from "../cheats-menu";
import { Question } from "../game-dialog";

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
				<GrowthWindow id={CHEAT_WINDOWS.growth} t={t} progress={progress} />
				<GodWindow id={CHEAT_WINDOWS.god} t={t} god={progress.god} />
				<SpellsWindow
					id={CHEAT_WINDOWS.spells}
					t={t}
					spell={desk.spell}
					level={desk.level}
					slots={progress.magic.slots}
				/>
				<Question
					id={MARK_ID}
					title={t("cheats.ask.title")}
					note={t("cheats.ask.note")}
					cancel={t("cheats.ask.cancel")}
					confirm={t("cheats.ask.confirm")}
					intent="cheat-accept"
				/>
			</>
		);
	};
}

/** What a button of the cheats does. */
type Answer = (play: Play) => void;

/** The answer of a button that uses a cheat, which may depend on what is picked in its window. */
function uses(cheat: (play: Play) => Cheat): Answer {
	return (play) => play.desk.use(cheat(play));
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
	["cheat-accept", ({ desk }) => desk.accept()],
	["trick-heads", flips("heads")],
	["trick-greens", flips("greens")],
	["cheat-coins", uses(() => ({ kind: "purse", of: "coins" }))],
	["cheat-crystals", uses(() => ({ kind: "purse", of: "crystals" }))],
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
	...SPELLS.map((spell): [string, Answer] => [
		`cheat-spell-${spell}`,
		({ desk }) => desk.pickSpell(spell),
	]),
	...STEPS.level.map((by): [string, Answer] => [
		`cheat-spell-by-${by}`,
		({ desk }) => desk.moveLevel(by),
	]),
	...Array.from({ length: SLOTS }, (_, slot): [string, Answer] => [
		`cheat-slot-${slot}`,
		uses(({ desk: { level, spell } }) => ({ kind: "spell", spell, slot, level })),
	]),
];

/** The cheats, which the pause opens. The pointer stays on what the mouse presses, in Safari too. */
export const CHEATS_SCREEN: Screen = {
	id: CHEATS_ID,
	View: CheatsView,
	intents: Object.fromEntries(
		ANSWERS.map(([intent, answer]) => [
			intent,
			(play: Play, button: HTMLButtonElement) => {
				button.focus({ preventScroll: true });
				answer(play);
			},
		]),
	),
};
