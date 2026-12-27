/**
 * The journal of the playthrough, which opens over the pause.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { loreOf } from "~/app/services/game/weaknesses";
import { journalOf, strataAhead, stylesAhead } from "~/app/services/play/journal";

import { JournalMenu } from "../journal-menu";

/** The dialog of the journal. */
export const JOURNAL_ID = "journal";

/** Shows what the character knows of the story so far. */
export function JournalView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { progress, seed } = play.engine;
		return (
			<JournalMenu
				id={id}
				t={play.t}
				journal={journalOf(progress.world)}
				ahead={strataAhead(seed, progress)}
				styles={stylesAhead(seed, progress)}
				lore={loreOf(progress.findings)}
				progress={progress}
				rivals={progress.rivals.waiting}
				seed={seed}
				isHardcore={progress.world?.hardcore === true}
				hasCheated={progress.cheats.used}
				errand={play.engine.goal}
			/>
		);
	};
}

/** The journal. */
export const JOURNAL_SCREEN: Screen = { id: JOURNAL_ID, View: JournalView };
