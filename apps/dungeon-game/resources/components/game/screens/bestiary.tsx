/**
 * The bestiary, which the pause opens, and the page of one kind alone, which anything that names a foe
 * can open over itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Play } from "~/app/services/play/play";
import type { Screen, ScreenProps } from "~/app/services/play/screen";

import {
	bestiaryCount,
	bestiaryGroups,
	kindPage,
	namedEntries,
} from "~/app/services/play/bestiary-words";
import { speciesOf } from "~/app/services/play/field-guide";

import { BestiaryMenu, KindWindow } from "../bestiary-menu";

/** The dialog of the bestiary. */
const BESTIARY_ID = "bestiary";

/** The window with the page of one kind. */
const KIND_ID = "bestiary-kind";

/** Shows the bestiary while it is open, and the window of a page, ready for whoever asks for one. */
export function BestiaryView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { engine, guide, t } = play;
		let { chosen, isOpen, part } = guide;
		let { progress, seed } = engine;
		let page = chosen === null ? null : kindPage(t, seed, progress, chosen);
		return (
			<>
				{isOpen ? (
					<BestiaryMenu
						id={id}
						t={t}
						part={part}
						count={bestiaryCount(progress)}
						groups={bestiaryGroups(t, seed, progress)}
						named={namedEntries(t, progress, seed)}
						page={page}
					/>
				) : null}
				{page === null ? null : <KindWindow id={KIND_ID} t={t} page={page} />}
			</>
		);
	};
}

/** Opens the page of the kind a button is about in a window of its own. */
async function openKind(play: Play, button: HTMLButtonElement): Promise<void> {
	let species = speciesOf(button);
	if (species === null) return;
	await play.guide.choose(species);
	play.screens.show(KIND_ID);
}

/** Opens the page of a kind of the list only where the one beside it is hidden or does not fit. */
async function readKind(play: Play, button: HTMLButtonElement): Promise<void> {
	let species = speciesOf(button);
	if (species === null) return;
	await play.guide.choose(species);
	let beside = document.querySelector(`#${BESTIARY_ID} [data-page]`);
	let isWhole = beside?.checkVisibility() === true && beside.scrollHeight <= beside.clientHeight;
	if (!isWhole) play.screens.show(KIND_ID);
}

/** The bestiary. */
export const BESTIARY_SCREEN: Screen = {
	id: BESTIARY_ID,
	View: BestiaryView,
	opened: ({ guide }) => guide.open(),
	left: ({ guide }) => guide.leave(),
	change: ({ guide }, { name, value }) => {
		if (name === "section") void guide.turnTo(value);
	},
	point: ({ guide }, button) => {
		let species = speciesOf(button);
		if (species !== null && guide.part === "kinds") void guide.choose(species);
	},
	intents: {
		bestiary: ({ screens }) => void screens.open(BESTIARY_ID),
		"bestiary-page": (play, button) => void readKind(play, button),
		"bestiary-kind": (play, button) => void openKind(play, button),
	},
};
