/**
 * The spells the character knows, which the pause opens.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Play } from "~/app/services/play/play";
import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { canMend } from "~/app/services/game/casting";

import { MOVE_INTENTS, SpellsMenu } from "../spells-menu";

/** The dialog of the spells, which the pause opens. */
export const SPELLS_ID = "spells-menu";

/** Shows the spells of the playthrough in progress. */
export function SpellsView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { engine, overlay, t } = play;
		return (
			<SpellsMenu
				id={id}
				t={t}
				device={overlay.shown.device}
				magic={engine.progress.magic}
				places={play.spells}
				mends={engine.place === "floor" ? canMend(engine) : null}
			/>
		);
	};
}

/** The spells. */
export const SPELLS_SCREEN: Screen = {
	id: SPELLS_ID,
	View: SpellsView,
	opened: ({ spells }) => spells.open(),
	left: ({ spells }) => spells.open(),
	point: ({ spells }, { value }) => {
		let slot = MOVE_INTENTS.findIndex((intent) => intent === value);
		if (slot !== -1) spells.show(slot);
	},
	intents: Object.fromEntries(
		MOVE_INTENTS.map((intent, slot) => [intent, ({ spells }: Play) => spells.press(slot)]),
	),
};
