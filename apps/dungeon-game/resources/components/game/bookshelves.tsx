/**
 * A bookcase of grimoires in a window: three shelves with the books of each branch standing over its sign,
 * and beside them the four books of one branch, by name, with what there is to tell of the one chosen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle, RemixNode } from "remix/component";

import { css } from "remix/component";

import type { SpellElement, SpellId } from "~/app/services/game/magic/spells";
import type { Device } from "~/app/services/play/input";
import type { Palette } from "~/resources/art/sprite";

import { SPELL_ELEMENTS, SPELL_RANKS, SPELLBOOK, SPELLS } from "~/app/services/game/magic/spells";
import { OFFER_INTENT } from "~/app/services/play/focus";
import { atMost, NARROW, SIDEWAYS } from "~/app/services/play/page";
import { LOOT_ICONS } from "~/resources/art/loot-icons";
import { BRANCH_LOOKS } from "~/resources/art/spells/looks/index";
import { spineOf } from "~/resources/art/spines";

import { GameDialog } from "./game-dialog";
import { MenuHint } from "./hint";
import { Choice } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { PixelIcon, px } from "./pixel-icon";
import { BranchEmblem } from "./spell-details";

/** How many branches stand on each shelf. */
const ACROSS = 7;

/** The size of the part of a shelf that a branch takes. */
const BAY = { width: 30, narrow: 28, height: 50, foot: 12 } as const;

/** The wood of the bookcase, from its light edge to the back that the books stand against. */
const WOOD = { light: "#b87c48", face: "#855230", dark: "#4c2c20", back: "#1a1016" } as const;

/** The least a book row takes, and more under a finger. */
const ROW = `max(${px(18)}, var(--finger, 0px))`;

/** Where each thing goes: the bookcase, and beside it the books of a branch over what is told of one. */
const PLACES = '"title title" "says says" "case books" "case about" "leave about"';

/** The same where there is no room for both: the books take the place of the bookcase. */
const SMALL_PLACES = '"title" "says" "case" "about" "leave"';

/** The same on a phone held sideways, where the books of a branch have what is told of one beside them. */
const SIDEWAYS_PLACES = '"case title" "case says" "case about" "case leave"';

/** The styles of a page too narrow for the bookcase and the books side by side: an upright phone or a squarish page. */
const SMALL = "@media (width < 500px), (height >= 480px) and (max-aspect-ratio: 3/2)";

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

/** The cover of a book never got: only its shape. */
const UNKNOWN: Palette = {
	...Object.fromEntries(Array.from("cCDgwdxyz", (key) => [key, "#1c2150"])),
	o: "#262c66",
};

/** The mark of a spell the character knows. */
const TICK = {
	grid: ["......g", ".....gg", ".g..gg.", ".gggg..", "..gg..."],
	palette: { g: INK.rise },
} as const;

/** The spells of a branch, from basic to ancestral. */
export function spellsOf(element: SpellElement): SpellId[] {
	let spells = SPELLS.filter((spell) => SPELLBOOK[spell].element === element);
	return SPELL_RANKS.map((rank) => spells.find((one) => SPELLBOOK[one].rank === rank)!);
}

/** How a book stands: whole, faded once it is gone, or only its shape while nobody knows it. */
export type BookLook = "whole" | "faded" | "shape";

namespace Book {
	export interface Props {
		spell: SpellId;
		look: BookLook;
		/** What is written beside its cover. */
		name: string;
		/** Everything a screen reader hears of it. */
		label: string;
		/** Whether pressing it only says why not. */
		isIdle?: boolean;
		/** Whether the character has it at hand, on its way into the place. */
		isComing?: boolean;
		/** Whether the character knows its spell. */
		isKnown?: boolean;
		/** What goes at the end of the row, like a level. */
		children?: RemixNode;
	}
}

/** One of the books of a branch: its cover and its name, and what there is to say at the end. */
export function Book(handle: Handle<Book.Props>) {
	return () => {
		let {
			children,
			isComing = false,
			isIdle = false,
			isKnown = false,
			label,
			look,
			name,
			spell,
		} = handle.props;
		let cover = LOOT_ICONS[`grimoire-${SPELLBOOK[spell].element}`];
		return (
			<button
				type="button"
				name="intent"
				value={`${OFFER_INTENT}${spell}`}
				aria-label={label}
				aria-disabled={isIdle ? "true" : undefined}
				data-offer
				style={{ "--ink": look === "whole" ? INK.text : INK.faint }}
				mix={css({
					display: "flex",
					alignItems: "center",
					gap: px(4),
					minBlockSize: ROW,
					margin: "0",
					padding: `0 ${px(3)} 0 ${px(1)}`,
					border: "0",
					background: "none",
					color: "var(--ink)",
					textTransform: "inherit",
					textAlign: "start",
					cursor: "pointer",
					"&:focus": { outline: "none", color: "#ffffff", background: INK.row },
				})}
			>
				<span mix={css({ display: "grid" })}>
					<span
						style={{ opacity: look === "faded" ? "0.4" : "1" }}
						mix={css({ gridArea: "1 / 1" })}
					>
						<PixelIcon grid={cover.grid} palette={look === "shape" ? UNKNOWN : cover.palette} />
					</span>
					{!isComing ? null : (
						<span mix={css({ gridArea: "1 / 1", placeSelf: "end" })}>
							<PixelIcon grid={ARROW.grid} palette={ARROW.palette} />
						</span>
					)}
				</span>
				<span mix={css({ flex: "1" })}>{name}</span>
				{children}
				{isKnown ? <PixelIcon grid={TICK.grid} palette={TICK.palette} /> : null}
			</button>
		);
	};
}

/** What a shelf shows of a branch. */
export interface Shelf {
	/** Everything a screen reader hears of it. */
	label: string;
	/** Whether it has the star of a whole branch. */
	isComplete: boolean;
	/** Its books, from basic to ancestral. */
	books: ReadonlyArray<BookLook>;
}

namespace Bay {
	export interface Props {
		element: SpellElement;
		shelf: Shelf;
		/** What it says to the page. */
		intent: string;
		/** Whether its books are the ones the pointer is among. */
		isOpen: boolean;
		/** The id of the list of its books. */
		controls: string;
	}
}

/** The part of a shelf with the books of a branch standing in it, over its sign, with a star once it is complete. */
function Bay(handle: Handle<Bay.Props>) {
	return () => {
		let { controls, element, intent, isOpen, shelf } = handle.props;
		let { books, isComplete, label } = shelf;
		let { cover, sign } = BRANCH_LOOKS[element];
		return (
			<button
				type="button"
				name="intent"
				value={intent}
				autofocus={element === SPELL_ELEMENTS[0]}
				aria-label={label}
				aria-expanded={isOpen ? "true" : "false"}
				aria-controls={controls}
				mix={css({
					display: "grid",
					gridTemplateRows: `minmax(0, 1fr) ${px(BAY.foot)}`,
					blockSize: px(BAY.height),
					margin: "0",
					padding: "0",
					border: "0",
					background: WOOD.back,
					boxShadow: `inset ${px(-1)} 0 0 ${WOOD.dark}`,
					cursor: "pointer",
					"&:focus": {
						zIndex: "1",
						background: INK.row,
						outline: `${px(1)} solid #ffffff`,
					},
					"&[aria-expanded=true]": {
						zIndex: "1",
						background: INK.row,
						outline: `${px(1)} solid ${INK.gold}`,
					},
				})}
			>
				<span mix={css({ display: "flex", justifyContent: "center", alignItems: "end" })}>
					{spellsOf(element).map((spell, index) => {
						let look = books[index]!;
						let back = spineOf(element, SPELLBOOK[spell].rank, look !== "shape");
						return (
							<span key={spell} style={{ opacity: look === "faded" ? "0.4" : "1" }}>
								<PixelIcon grid={back.grid} palette={back.palette} />
							</span>
						);
					})}
				</span>
				<span
					mix={css({
						display: "flex",
						justifyContent: "center",
						alignItems: "center",
						gap: px(2),
						background: WOOD.face,
						boxShadow: `inset 0 ${px(1)} 0 ${WOOD.light}, inset 0 ${px(-1)} 0 ${WOOD.dark}`,
					})}
				>
					<span mix={css({ paddingInline: px(2), background: WOOD.back })}>
						<PixelIcon grid={sign} palette={cover} />
					</span>
					{isComplete ? <PixelIcon grid={STAR.grid} palette={STAR.palette} /> : null}
				</span>
			</button>
		);
	};
}

namespace Bookshelves {
	export interface Props {
		id: string;
		t: I18n["t"];
		title: string;
		/** How many of the books are there, beside the title. */
		count: string;
		/** What just happened, or what to do. */
		says: string;
		/** The branch whose books are in sight. */
		branch: SpellElement;
		/** The book the pointer is on, or null while it is on the shelves. */
		spell: SpellId | null;
		/** The device whose buttons it shows. */
		device: Device;
		/** What the buttons of the branches start with, and the one that goes back to them. */
		intents: { branch: string; shelves: string };
		/** What the shelf of each branch shows. */
		shelfOf: (element: SpellElement) => Shelf;
		/** How many books of the branch in sight there are, while the pointer is on the shelves. */
		tally: string;
		/** What is told of the book the pointer is on. */
		about: RemixNode;
		/** What can be done from the shelves, the way out included. */
		leave: RemixNode;
		/** The books of the branch in sight. */
		children: RemixNode;
	}
}

/**
 * Shows a bookcase. The page answers its bubbling `click` and `focusin` events. Moving along the shelves
 * shows the books of each branch, and pressing one goes in among them.
 */
export function Bookshelves(handle: Handle<Bookshelves.Props>) {
	return () => {
		let { about, branch, children, count, device, id, intents, leave, says } = handle.props;
		let { shelfOf, spell, t, tally, title } = handle.props;
		let isOpen = spell !== null;
		return (
			<GameDialog id={id} labelledby={`${id}-title`}>
				<Panel>
					<div
						data-grid
						style={{ "--closed": isOpen ? "none" : "grid", "--open": isOpen ? "grid" : "none" }}
						mix={css({
							display: "grid",
							gridTemplateAreas: PLACES,
							gridTemplateColumns: `max-content minmax(0, 1fr)`,
							gridTemplateRows: "auto auto auto 1fr auto",
							columnGap: px(8),
							inlineSize: atMost(395),
							"--bay": px(BAY.width),
							[SMALL]: {
								gridTemplateAreas: SMALL_PLACES,
								gridTemplateColumns: "minmax(0, 1fr)",
								gridTemplateRows: "none",
								inlineSize: atMost(214),
							},
							[NARROW]: { inlineSize: atMost(206), "--bay": px(BAY.narrow) },
							[SIDEWAYS]: {
								gridTemplateAreas: SIDEWAYS_PLACES,
								gridTemplateColumns: `${px(BAY.width * ACROSS + 4)} minmax(0, 1fr)`,
								gridTemplateRows: "auto auto 1fr auto",
								inlineSize: atMost(400),
							},
						})}
					>
						<div
							mix={css({
								gridArea: "title",
								display: "flex",
								flexWrap: "wrap",
								justifyContent: "space-between",
								columnGap: px(8),
							})}
						>
							<Heading id={`${id}-title`}>{title}</Heading>
							<span mix={css({ color: "#ffffff", whiteSpace: "nowrap" })}>{count}</span>
						</div>
						<p
							role="status"
							mix={css({
								gridArea: "says",
								minBlockSize: "1lh",
								margin: `0 0 ${px(4)}`,
								color: INK.quiet,
								[SMALL]: { minBlockSize: "2lh" },
								[SIDEWAYS]: { display: "var(--closed)" },
							})}
						>
							{says}
						</p>
						<div
							role="group"
							aria-label={t("belongings.library.branches")}
							data-resting={isOpen ? "" : undefined}
							mix={css({
								gridArea: "case",
								display: "grid",
								gridTemplateColumns: `repeat(${ACROSS}, var(--bay))`,
								alignSelf: "start",
								justifySelf: "center",
								border: `${px(2)} solid ${WOOD.face}`,
								outline: `${px(1)} solid ${INK.seam}`,
								[SMALL]: { display: "var(--closed)" },
								[SIDEWAYS]: { display: "var(--closed)" },
							})}
						>
							{SPELL_ELEMENTS.map((element) => (
								<Bay
									key={element}
									element={element}
									shelf={shelfOf(element)}
									intent={`${intents.branch}${element}`}
									isOpen={isOpen && element === branch}
									controls={`${id}-books`}
								/>
							))}
						</div>
						<div
							id={`${id}-books`}
							role="group"
							aria-label={t(`magic.elements.${branch}`)}
							data-resting={isOpen ? undefined : ""}
							mix={css({
								gridArea: "books",
								display: "grid",
								alignContent: "start",
								[SMALL]: { gridArea: "case", display: "var(--open)" },
								[SIDEWAYS]: { gridArea: "case", display: "var(--open)" },
							})}
						>
							<div
								mix={css({
									display: "none",
									"& [data-pointer]": { visibility: "visible" },
									"& [data-pointer] > svg": { scale: "-1 1" },
									[SMALL]: { display: "block" },
									[SIDEWAYS]: { display: "block" },
								})}
							>
								<Choice intent={intents.shelves}>{t("belongings.library.shelves")}</Choice>
							</div>
							<div
								mix={css({
									display: "flex",
									alignItems: "center",
									gap: px(4),
									marginBlock: `${px(2)} ${px(4)}`,
									color: INK.gold,
									[SIDEWAYS]: { display: "none" },
								})}
							>
								<BranchEmblem branch={branch} />
								<span mix={css({ flex: "1" })}>{t(`magic.elements.${branch}`)}</span>
								<span mix={css({ color: INK.quiet })}>
									{spell === null ? tally : t(`magic.ranks.${SPELLBOOK[spell].rank}`)}
								</span>
							</div>
							{children}
						</div>
						<div
							mix={css({
								gridArea: "about",
								minBlockSize: "7lh",
								marginBlockStart: px(3),
								paddingBlockStart: px(3),
								borderBlockStart: `${px(1)} solid ${INK.seam}`,
								[SMALL]: { display: "var(--open)", alignContent: "start" },
								[SIDEWAYS]: { display: "var(--open)", alignContent: "start", minBlockSize: "0" },
							})}
						>
							{spell === null ? (
								<div mix={css({ color: INK.quiet })}>
									<MenuHint does="accept" device={device}>
										{t("belongings.library.see")}
									</MenuHint>
								</div>
							) : (
								<>
									<div
										mix={css({
											display: "none",
											color: INK.gold,
											[SIDEWAYS]: { display: "block" },
										})}
									>
										{t(`magic.ranks.${SPELLBOOK[spell].rank}`)}
									</div>
									{about}
								</>
							)}
						</div>
						<div
							data-resting={isOpen ? "" : undefined}
							mix={css({
								gridArea: "leave",
								display: "flex",
								justifyContent: "center",
								alignSelf: "end",
								marginBlockStart: px(4),
								[SMALL]: { display: "var(--closed)", gridAutoFlow: "column" },
								[SIDEWAYS]: { display: "var(--closed)" },
							})}
						>
							{leave}
						</div>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
