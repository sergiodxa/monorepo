/**
 * The sets the character has begun, which the inventory opens over itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { setPage } from "~/app/services/play/set-book";

import { SetsMenu } from "../sets-menu";

/** The dialog of the sets. */
const SETS_ID = "sets-menu";

/** Shows the sets while they are open. */
export function SetsView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { engine, setBook, t } = play;
		if (!setBook.isOpen) return null;
		let pages = setBook.begun.map((set) => setPage(t, engine.progress, set));
		let chosen = pages.find((page) => page.id === setBook.chosen) ?? null;
		return <SetsMenu id={id} t={t} pages={pages} chosen={chosen} />;
	};
}

/** The sets of equipment. */
export const SETS_SCREEN: Screen = {
	id: SETS_ID,
	View: SetsView,
	opened: ({ setBook }) => setBook.open(),
	left: ({ setBook }) => setBook.leave(),
	point: ({ setBook }, control) => {
		if (control.name === "set") setBook.show(control.value);
	},
	intents: { sets: ({ screens }) => void screens.open(SETS_ID) },
};
