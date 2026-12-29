/**
 * The library at home, which opens when the character uses the bookcase.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Play } from "~/app/services/play/play";
import type { Control, Screen, ScreenProps } from "~/app/services/play/screen";

import { SPELL_ELEMENTS } from "~/app/services/game/magic/spells";
import { BRANCH_INTENT, SHELVES_INTENT } from "~/app/services/play/bookcase";

import { LibraryMenu } from "../library-menu";

import { GRIMOIRE_SCREEN } from "./grimoire";

/** The dialog of the library. */
const LIBRARY_ID = "library-menu";

/** Shows the library while the character is at the bookcase. */
export function LibraryView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { bookcase, engine, t } = play;
		if (!engine.browsing) return null;
		return (
			<LibraryMenu
				id={id}
				t={t}
				progress={engine.progress}
				says={bookcase.says()}
				branch={bookcase.shelves.branch}
				spell={bookcase.shelves.spell}
				device={play.overlay.shown.device}
			/>
		);
	};
}

/** Tells the library where the pointer moved to; the way back to the shelves keeps the books in sight. */
function followPointer({ bookcase }: Play, { value }: Control): void {
	if (value !== SHELVES_INTENT) bookcase.shelves.follow(value);
}

/** The library. A book opens over it, and closing the book comes back to the shelves. */
export const LIBRARY_SCREEN: Screen = {
	id: LIBRARY_ID,
	View: LibraryView,
	isCalled: ({ engine }) => engine.browsing,
	opened: ({ bookcase }) => bookcase.open(),
	stepBack: ({ bookcase }) => bookcase.shelves.stepOut(),
	left: ({ bookcase }) => bookcase.leave(),
	point: followPointer,
	offer: ({ bookcase, screens }, id) => {
		if (bookcase.use(id)) void screens.open(GRIMOIRE_SCREEN.id);
	},
	intents: {
		...Object.fromEntries(
			SPELL_ELEMENTS.map((element) => [
				BRANCH_INTENT + element,
				({ bookcase }: Play) => void bookcase.shelves.enter(element),
			]),
		),
		[SHELVES_INTENT]: ({ bookcase }) => void bookcase.shelves.stepOut(),
		"shelve-all": ({ bookcase }) => bookcase.storeAll(),
	},
};
