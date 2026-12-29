/**
 * The library at home as the bookcase it is, with the story of each book: the ones that are there, the ones
 * that are gone and the ones never got, which keep the name of their spell to themselves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { LibraryPlace } from "~/app/services/game/library";
import type { SpellElement, SpellId } from "~/app/services/game/magic/spells";
import type { Progress } from "~/app/services/game/types";
import type { Device } from "~/app/services/play/input";

import { isBranchComplete, placeOf } from "~/app/services/game/library";
import { SPELL_RANKS, SPELLBOOK, SPELLS } from "~/app/services/game/magic/spells";
import { BRANCH_INTENT, SHELVES_INTENT } from "~/app/services/play/bookcase";
import { spellName } from "~/app/services/play/magic-texts";

import type { BookLook, Shelf } from "./bookshelves";

import { Book, Bookshelves, spellsOf } from "./bookshelves";
import { Choice } from "./menu";
import { INK } from "./panel";

/** How a book stands by where it is. */
const LOOKS = {
	here: "whole",
	away: "faded",
	never: "shape",
} as const satisfies Record<LibraryPlace["state"], BookLook>;

/** The texts of where a book the character has at hand is, and of a second one. */
const AT_HAND = {
	bag: { first: "inBag", second: "twiceInBag" },
	chest: { first: "inChest", second: "twiceInChest" },
} as const;

/** Where the first one came from. */
function originText(t: I18n["t"], { from }: LibraryPlace): string {
	if (from === null) return t("belongings.library.from.unknown");
	if (from.kind === "chest") return t("belongings.library.from.chest", { floor: from.floor });
	return t(`belongings.library.from.${from.kind}`);
}

/** Whether its book is there, could be there or is gone. */
function bookText(t: I18n["t"], { carried, state }: LibraryPlace): string | null {
	if (carried !== null) {
		return t(`belongings.library.${AT_HAND[carried][state === "here" ? "second" : "first"]}`);
	}
	return state === "here" ? null : t("belongings.library.gone");
}

namespace PlaceDetails {
	export interface Props {
		t: I18n["t"];
		place: LibraryPlace;
	}
}

/** What the library tells of a book. One never got keeps the name of its spell to itself. */
export function PlaceDetails(handle: Handle<PlaceDetails.Props>) {
	return () => {
		let { place, t } = handle.props;
		let { spell, state } = place;
		if (state === "never") {
			return <div mix={css({ color: INK.quiet })}>{t("belongings.library.never")}</div>;
		}
		let book = bookText(t, place);
		return (
			<>
				<div>{t(`magic.spells.${spell}.about`)}</div>
				<div mix={css({ color: INK.quiet })}>{originText(t, place)}</div>
				{book === null ? null : <div mix={css({ color: INK.gold })}>{book}</div>}
			</>
		);
	};
}

/** What a screen reader hears of a place, in the words the library tells of it. */
function labelOf(t: I18n["t"], place: LibraryPlace): string {
	let { isKnown, spell, state } = place;
	let { element, rank } = SPELLBOOK[spell];
	let kind = `${t(`magic.elements.${element}`)}, ${t(`magic.ranks.${rank}`)}`;
	if (state === "never") return `${kind}. ${t("belongings.library.never")}`;
	let known = isKnown ? `${t("belongings.library.known")}. ` : "";
	let book = bookText(t, place) ?? t("belongings.library.here");
	return `${spellName(t, spell)}. ${kind}. ${known}${originText(t, place)} ${book}`;
}

/** How many of the spells of a branch were ever got. */
function gotOf(progress: Progress, element: SpellElement): number {
	return progress.library.got.filter(({ spell }) => SPELLBOOK[spell].element === element).length;
}

namespace BookRow {
	export interface Props {
		t: I18n["t"];
		place: LibraryPlace;
	}
}

/** One of the books of a branch, faded once it is gone, or only its shape while it was never got. */
export function BookRow(handle: Handle<BookRow.Props>) {
	return () => {
		let { place, t } = handle.props;
		let { carried, isKnown, spell, state } = place;
		return (
			<Book
				spell={spell}
				look={LOOKS[state]}
				name={state === "never" ? t(`magic.ranks.${SPELLBOOK[spell].rank}`) : spellName(t, spell)}
				label={labelOf(t, place)}
				isIdle={state !== "here" && carried === null}
				isComing={state !== "here" && carried !== null}
				isKnown={isKnown}
			/>
		);
	};
}

/** What the shelf of a branch shows. */
function shelfOf(t: I18n["t"], progress: Progress, element: SpellElement): Shelf {
	let branch = t(`magic.elements.${element}`);
	let count = gotOf(progress, element);
	let isComplete = isBranchComplete(progress.library, element);
	return {
		isComplete,
		label: isComplete
			? t("belongings.library.complete", { branch })
			: t("belongings.library.branch", { branch, count, most: SPELL_RANKS.length }),
		books: spellsOf(element).map((spell) => LOOKS[placeOf(progress, spell).state]),
	};
}

namespace LibraryMenu {
	export interface Props {
		id: string;
		t: I18n["t"];
		progress: Progress;
		/** What just happened. */
		says: string;
		/** The branch whose books are in sight. */
		branch: SpellElement;
		/** The book the pointer is on, or null while it is on the shelves. */
		spell: SpellId | null;
		/** The device whose buttons it shows. */
		device: Device;
	}
}

/** Shows the library, with what was got of each branch. */
export function LibraryMenu(handle: Handle<LibraryMenu.Props>) {
	return () => {
		let { branch, device, id, progress, says, spell, t } = handle.props;
		return (
			<Bookshelves
				id={id}
				t={t}
				title={t("belongings.library.title")}
				count={t("belongings.library.count", {
					count: progress.library.got.length,
					most: SPELLS.length,
				})}
				says={says}
				branch={branch}
				spell={spell}
				device={device}
				intents={{ branch: BRANCH_INTENT, shelves: SHELVES_INTENT }}
				shelfOf={(element) => shelfOf(t, progress, element)}
				tally={`${gotOf(progress, branch)}/${SPELL_RANKS.length}`}
				about={spell === null ? null : <PlaceDetails t={t} place={placeOf(progress, spell)} />}
				leave={
					<>
						<Choice intent="shelve-all">{t("belongings.library.storeAll")}</Choice>
						<Choice intent="back">{t("belongings.library.leave")}</Choice>
					</>
				}
			>
				{spellsOf(branch).map((one) => (
					<BookRow key={one} t={t} place={placeOf(progress, one)} />
				))}
			</Bookshelves>
		);
	};
}
