/**
 * The grimoire the character is reading, which opens by itself and closes with the spell learned or
 * with the book kept for later.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Play } from "~/app/services/play/play";
import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { spellName } from "~/app/services/play/magic-texts";

import { FORGET_INTENTS, GrimoireMenu } from "../grimoire-menu";

/** The dialog of the book. */
const GRIMOIRE_ID = "grimoire-menu";

/** Shows the book being read, while there is one. */
export function GrimoireView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { engine, t } = play;
		if (engine.reading === null) return null;
		return (
			<GrimoireMenu
				id={id}
				t={t}
				spell={engine.reading.spell}
				magic={engine.progress.magic}
				isShelved={engine.reading.isShelved ?? false}
			/>
		);
	};
}

/** Learns the spell of the book, in the place of another when one is given, and keeps it at once. */
function learn(play: Play, forgotten?: number): void {
	let { bookcase, engine, notices, playthrough, screens } = play;
	let { reading } = engine;
	if (reading === null) return;
	if (forgotten !== undefined) screens.close(`${GRIMOIRE_ID}-${FORGET_INTENTS[forgotten]!}`);
	screens.close(GRIMOIRE_ID);
	let answer = forgotten === undefined ? engine.learn() : engine.forget(forgotten);
	if (answer !== "learned") return void play.update();
	if (reading.isShelved === true) return bookcase.tellLearned(reading.spell);
	playthrough.save();
	notices.say(() => play.t("magic.learned", { spell: spellName(play.t, reading.spell) }));
}

/** The book. */
export const GRIMOIRE_SCREEN: Screen = {
	id: GRIMOIRE_ID,
	View: GrimoireView,
	isCalled: ({ engine }) => engine.reading !== null,
	left: (play) => {
		play.engine.closeReading();
		void play.update();
	},
	intents: {
		learn: (play) => learn(play),
		"take-book": ({ bookcase, screens }) => {
			screens.close(GRIMOIRE_ID);
			bookcase.takeBack();
		},
		...Object.fromEntries(
			FORGET_INTENTS.map((intent, slot) => [intent, (play: Play) => learn(play, slot)]),
		),
	},
};
