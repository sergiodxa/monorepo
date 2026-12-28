/**
 * The library at home as one board: a column for each branch of magic and a place for each of its ranks,
 * with the book in it, its faded cover once it was got, or a dark gap. The chosen one tells its story.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { LibraryPlace } from "~/app/services/game/library";
import type { SpellElement, SpellRank } from "~/app/services/game/magic/spells";
import type { Progress } from "~/app/services/game/types";

import { isBranchComplete, placeOf } from "~/app/services/game/library";
import { SPELL_ELEMENTS, SPELL_RANKS, SPELLBOOK, SPELLS } from "~/app/services/game/magic/spells";
import { spellName } from "~/app/services/play/magic-texts";
import { atMost, NARROW, SAFE, SIDEWAYS } from "~/app/services/play/page";
import { LOOT_ICONS } from "~/resources/art/loot-icons";
import { BRANCH_LOOKS } from "~/resources/art/spells/looks/index";

import { GameDialog } from "./game-dialog";
import { Slot } from "./item-slot";
import { Choice } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { PixelIcon, px } from "./pixel-icon";
import { BranchEmblem } from "./spell-details";

/** The side of a place, which holds a cover of sixteen pixels, and the larger one of an upright phone. */
const PLACE = { side: 18, narrow: 22 } as const;

/** The width of the board. */
const BOARD = "calc(var(--place) * var(--branches))";

/** How many branches go side by side when they take some rows. */
function branchesIn(rows: number): string {
	return String(Math.ceil(SPELL_ELEMENTS.length / rows));
}

/** What an upright phone shows around the board, with the foot and the buttons. */
const AROUND = 202;

/** How tall the board can be on an upright phone before it scrolls by itself. */
const BOARD_HEIGHT = `calc(100dvh - ${SAFE.top} - ${SAFE.bottom} - ${px(AROUND)})`;

/** The same on a phone held sideways, where the foot goes beside it. */
const SHORT_HEIGHT = `calc(100dvh - ${SAFE.top} - ${SAFE.bottom} - ${px(78)} - var(--finger, 0px))`;

/** The mark of a branch with its four spells got. */
const STAR = {
	grid: ["..w..", ".wgg.", "wgggd", ".ggd.", "..d.."],
	palette: { w: "#fff4b8", g: "#ffdf6a", d: "#c08838" },
} as const;

/** The mark of a book the character has at hand, on its way into the place. */
const ARROW = {
	grid: ["oooooo", "owwwwo", "ooggoo", "oggggo", "ooggoo", ".oooo."],
	palette: { o: "#0a0818", w: "#ffffff", g: "#b0f080" },
} as const;

/** A dot for each rank, from one for the simplest, in the gap of a spell never got. */
function dotsOf(rank: SpellRank): string[] {
	let count = SPELL_RANKS.indexOf(rank) + 1;
	return ["dd".padEnd(count * 3 - 1, ".dd"), "dd".padEnd(count * 3 - 1, ".dd")];
}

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

/** What the foot tells of a place. One never got keeps the name of its spell to itself. */
export function PlaceDetails(handle: Handle<PlaceDetails.Props>) {
	return () => {
		let { place, t } = handle.props;
		let { isKnown, spell, state } = place;
		let { element, rank } = SPELLBOOK[spell];
		let kind = `${t(`magic.elements.${element}`)}, ${t(`magic.ranks.${rank}`)}`;
		if (state === "never") {
			return (
				<span mix={css({ display: "grid" })}>
					<span mix={css({ display: "flex", alignItems: "center", gap: px(4), color: "#ffffff" })}>
						<BranchEmblem branch={element} />
						{kind}
					</span>
					<span mix={css({ color: INK.quiet })}>{t("belongings.library.never")}</span>
				</span>
			);
		}
		let book = bookText(t, place);
		return (
			<span mix={css({ display: "grid" })}>
				<span mix={css({ display: "flex", flexWrap: "wrap", columnGap: px(8) })}>
					<span mix={css({ color: "#ffffff" })}>{spellName(t, spell)}</span>
					<span mix={css({ display: "flex", alignItems: "center", gap: px(4), color: INK.quiet })}>
						<BranchEmblem branch={element} />
						{kind}
					</span>
					{isKnown ? (
						<span mix={css({ color: INK.rise })}>{t("belongings.library.known")}</span>
					) : null}
				</span>
				<span>{t(`magic.spells.${spell}.about`)}</span>
				<span mix={css({ color: INK.quiet })}>{originText(t, place)}</span>
				{book === null ? null : <span mix={css({ color: INK.gold })}>{book}</span>}
			</span>
		);
	};
}

namespace BookPlace {
	export interface Props {
		t: I18n["t"];
		place: LibraryPlace;
		autofocus: boolean;
	}
}

/** What a screen reader hears of a place, in the words of its foot. */
function labelOf(t: I18n["t"], place: LibraryPlace): string {
	let { isKnown, spell, state } = place;
	let { element, rank } = SPELLBOOK[spell];
	let kind = `${t(`magic.elements.${element}`)}, ${t(`magic.ranks.${rank}`)}`;
	if (state === "never") return `${kind}. ${t("belongings.library.never")}`;
	let known = isKnown ? `${t("belongings.library.known")}. ` : "";
	let book = bookText(t, place) ?? t("belongings.library.here");
	return `${spellName(t, spell)}. ${kind}. ${known}${originText(t, place)} ${book}`;
}

/** The place of a spell: its book, its cover faded, or a gap with a dot for each rank. */
export function BookPlace(handle: Handle<BookPlace.Props>) {
	return () => {
		let { autofocus, place, t } = handle.props;
		let { carried, spell, state } = place;
		let { element, rank } = SPELLBOOK[spell];
		let cover = LOOT_ICONS[`grimoire-${element}`];
		let canTake = state === "here" || carried !== null;
		return (
			<Slot
				id={spell}
				label={labelOf(t, place)}
				isEmpty={!canTake}
				autofocus={autofocus}
				foot={<PlaceDetails t={t} place={place} />}
			>
				{state === "never" ? (
					<span mix={css({ gridArea: "1 / 1", placeSelf: "center" })}>
						<PixelIcon grid={dotsOf(rank)} palette={{ d: "#3a4488" }} />
					</span>
				) : (
					<span
						style={{ opacity: state === "here" ? "1" : "0.35" }}
						mix={css({ gridArea: "1 / 1", placeSelf: "center" })}
					>
						<PixelIcon grid={cover.grid} palette={cover.palette} />
					</span>
				)}
				{carried === null || state === "here" ? null : (
					<span mix={css({ gridArea: "1 / 1", placeSelf: "end" })}>
						<PixelIcon grid={ARROW.grid} palette={ARROW.palette} />
					</span>
				)}
			</Slot>
		);
	};
}

namespace Branch {
	export interface Props {
		t: I18n["t"];
		element: SpellElement;
		progress: Progress;
	}
}

/** The four places of a branch under its sign, with a star beside it once it is complete. */
export function Branch(handle: Handle<Branch.Props>) {
	return () => {
		let { element, progress, t } = handle.props;
		let { cover, sign } = BRANCH_LOOKS[element];
		let isComplete = isBranchComplete(progress.library, element);
		let name = t(`magic.elements.${element}`);
		let spells = SPELLS.filter((spell) => SPELLBOOK[spell].element === element);
		return (
			<section
				aria-label={isComplete ? t("belongings.library.complete", { branch: name }) : name}
				mix={css({ display: "grid", justifyItems: "center" })}
			>
				<span
					aria-hidden="true"
					mix={css({
						display: "flex",
						alignItems: "center",
						gap: px(1),
						blockSize: px(10),
					})}
				>
					<PixelIcon grid={sign} palette={cover} />
					{isComplete ? <PixelIcon grid={STAR.grid} palette={STAR.palette} /> : null}
				</span>
				{SPELL_RANKS.map((rank) => {
					let spell = spells.find((one) => SPELLBOOK[one].rank === rank)!;
					return (
						<BookPlace
							key={spell}
							t={t}
							place={placeOf(progress, spell)}
							autofocus={spell === SPELLS[0]}
						/>
					);
				})}
			</section>
		);
	};
}

namespace LibraryMenu {
	export interface Props {
		id: string;
		t: I18n["t"];
		progress: Progress;
		/** What just happened. */
		says: string;
	}
}

/**
 * Shows the library. The page listens to its bubbling `click` events. What the foot tells goes beside
 * the board, or under it on an upright phone.
 */
export function LibraryMenu(handle: Handle<LibraryMenu.Props>) {
	return () => {
		let { id, progress, says, t } = handle.props;
		return (
			<GameDialog id={id} labelledby={`${id}-title`}>
				<Panel>
					<div
						data-grid
						mix={css({
							position: "relative",
							boxSizing: "border-box",
							inlineSize: atMost(360),
							"--place": px(PLACE.side),
							"--foot": "100%",
							"--under": "0px",
							"--aside": `calc(${BOARD} + ${px(8)})`,
							"--branches": branchesIn(2),
							[NARROW]: {
								inlineSize: atMost(206),
								paddingBlockEnd: "var(--foot)",
								"--place": px(PLACE.narrow),
								"--foot": px(106),
								"--aside": "0px",
								"--branches": branchesIn(3),
							},
						})}
					>
						<div mix={css({ inlineSize: BOARD, [NARROW]: { inlineSize: "auto" } })}>
							<div mix={css({ display: "flex", justifyContent: "space-between", gap: px(4) })}>
								<Heading id={`${id}-title`}>{t("belongings.library.title")}</Heading>
								<span mix={css({ color: "#ffffff", whiteSpace: "nowrap" })}>
									{t("belongings.library.count", {
										count: progress.library.got.length,
										most: SPELLS.length,
									})}
								</span>
							</div>
							<p
								role="status"
								mix={css({
									margin: "0",
									minBlockSize: "2lh",
								})}
							>
								{says}
							</p>
							<div
								mix={css({
									display: "grid",
									gridTemplateColumns: "repeat(var(--branches), var(--place))",
									justifyContent: "center",
									rowGap: px(1),
									marginBlock: px(1),
									[NARROW]: {
										maxBlockSize: BOARD_HEIGHT,
										overflowY: "auto",
										overscrollBehavior: "contain",
										touchAction: "pan-y",
									},
									[SIDEWAYS]: {
										maxBlockSize: SHORT_HEIGHT,
										overflowY: "auto",
										overscrollBehavior: "contain",
										touchAction: "pan-y",
									},
								})}
							>
								{SPELL_ELEMENTS.map((element) => (
									<Branch key={element} t={t} element={element} progress={progress} />
								))}
							</div>
							<div mix={css({ display: "flex", justifyContent: "center" })}>
								<Choice intent="shelve-all">{t("belongings.library.storeAll")}</Choice>
								<Choice intent="back">{t("belongings.library.leave")}</Choice>
							</div>
						</div>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
