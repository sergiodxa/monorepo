/**
 * The bookcase of the cheats, over their menu, with the window of the book the player takes from it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { SLOTS } from "~/app/services/game/magic/balance";
import { SPELL_ELEMENTS } from "~/app/services/game/magic/spells";
import { CHEAT_SHELF_ID, CHEAT_WINDOWS } from "~/app/services/play/cheat-ids";
import { CHEAT_BRANCH_INTENT, CHEAT_SHELVES_INTENT } from "~/app/services/play/cheat-shelf";

import { SpellShelves, SpellWindow } from "../cheat-spells";
import { STEPS } from "../cheat-windows";

import type { Answer } from "./cheat-answers";

import { answersOf, uses } from "./cheat-answers";

/** Shows the bookcase while it is open, and the window of a book over it. */
export function CheatSpellsView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { desk, engine, overlay, t } = play;
		let { isOpen, level, shelves, spell } = desk.shelf;
		let { magic } = engine.progress;
		if (!isOpen) return null;
		return (
			<>
				<SpellShelves
					id={id}
					t={t}
					magic={magic}
					branch={shelves.branch}
					spell={shelves.spell}
					device={overlay.shown.device}
				/>
				<SpellWindow id={CHEAT_WINDOWS.spell} t={t} spell={spell} level={level} magic={magic} />
			</>
		);
	};
}

/** What each button does, by its `intent`. */
const ANSWERS: ReadonlyArray<readonly [string, Answer]> = [
	[CHEAT_SHELVES_INTENT, ({ desk }) => void desk.shelf.shelves.stepOut()],
	...SPELL_ELEMENTS.map((element): [string, Answer] => [
		`${CHEAT_BRANCH_INTENT}${element}`,
		({ desk }) => void desk.shelf.shelves.enter(element),
	]),
	...STEPS.level.map((by): [string, Answer] => [
		`cheat-spell-by-${by}`,
		({ desk }) => desk.shelf.moveLevel(by),
	]),
	...Array.from({ length: SLOTS }, (_, slot): [string, Answer] => [
		`cheat-slot-${slot}`,
		uses(({ desk }) => ({
			kind: "spell",
			spell: desk.shelf.spell,
			slot,
			level: desk.shelf.level,
		})),
	]),
];

/** The bookcase with every spell. */
export const CHEAT_SPELLS_SCREEN: Screen = {
	id: CHEAT_SHELF_ID,
	View: CheatSpellsView,
	opened: ({ desk }) => desk.shelf.open(),
	stepBack: ({ desk }) => desk.shelf.shelves.stepOut(),
	left: ({ desk }) => desk.shelf.leave(),
	point: ({ desk }, { value }) => {
		if (value !== CHEAT_SHELVES_INTENT) desk.shelf.shelves.follow(value);
	},
	offer: ({ desk }, id) => void desk.shelf.take(id),
	intents: answersOf(ANSWERS),
};
