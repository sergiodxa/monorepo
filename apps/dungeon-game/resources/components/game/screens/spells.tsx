/**
 * The spells the character knows, which the pause opens.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { canMend } from "~/app/services/game/casting";

import { SpellsMenu } from "../spells-menu";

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
				bar={engine.magicStats.mana}
				mends={engine.place === "floor" ? canMend(engine) : null}
			/>
		);
	};
}

/** The spells. */
export const SPELLS_SCREEN: Screen = { id: SPELLS_ID, View: SpellsView };
