/**
 * The library at home, which opens when the character uses the bookcase.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Screen, ScreenProps } from "~/app/services/play/screen";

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
		return <LibraryMenu id={id} t={t} progress={engine.progress} says={bookcase.says()} />;
	};
}

/** The library. A book opens over it, and closing the book comes back to the shelves. */
export const LIBRARY_SCREEN: Screen = {
	id: LIBRARY_ID,
	View: LibraryView,
	isCalled: ({ engine }) => engine.browsing,
	opened: ({ bookcase }) => bookcase.open(),
	left: ({ bookcase }) => bookcase.leave(),
	offer: ({ bookcase, screens }, id) => {
		if (bookcase.use(id)) void screens.open(GRIMOIRE_SCREEN.id);
	},
	intents: { "shelve-all": ({ bookcase }) => bookcase.storeAll() },
};
