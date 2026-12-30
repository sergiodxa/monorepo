/**
 * The counter of every building that trades: what the keeper says, what the character has to spend, a bar of
 * what can be done there, and the part it opens, in slots or in lines, with the detail of the chosen offer
 * below. It shows the prices and the reasons it is given, and the page answers its buttons.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css, on } from "remix/component";

import type { Dye } from "~/app/services/game/look";
import type { Offer, Section } from "~/app/services/play/trade-offers";
import type { HeroPictures } from "~/resources/art/artwork";
import type { Drawing } from "~/resources/art/item";

import { askTogether, markedOf, totalOf } from "~/app/services/play/economy/selling";
import { OFFER_INTENT } from "~/app/services/play/menu-events";
import { atMost, NARROW, SAFE, SIDEWAYS } from "~/app/services/play/page";
import { directOf } from "~/app/services/play/trade-offers";

import { Condition } from "./condition";
import { CounterBar } from "./counter-bar";
import { Face } from "./face";
import { Figure } from "./figure";
import { GameDialog } from "./game-dialog";
import { Token } from "./item-icon";
import { PaintChoice } from "./look-editor";
import { Choice, Pointer } from "./menu";
import {
	OfferDetails,
	OfferPicture,
	OfferSlot,
	OfferSlots,
	Price,
	REFUSAL,
	SLOT_STEP,
} from "./offer-slots";
import { FRAME, FRAMED, Heading, INK, PADDING, Panel } from "./panel";
import { px } from "./pixel-icon";

/** How many slots go side by side on each page. */
const COLUMNS = { wide: 12, upright: 8, sideways: 6 } as const;

/** The most width the cards take together, where the page has it. */
const WIDTH = { wide: 412, sideways: 480 } as const;

/** What a card takes around what it holds: its frame and the room inside it. */
const CARD = { menu: 24, snug: 16 } as const;

/** The most room the detail gets, under the slots or, on a phone held sideways, beside them. */
const DETAIL = { wide: 100, upright: 148, width: 166 } as const;

/** What the card of the keeper takes from the height of a page, with two lines of what they say beside their face. */
const KEEPER = { wide: 59, upright: 76, sideways: 44 } as const;

/** The height of a line of the list, which grows for a finger. */
const ROW_HEIGHT = `max(${px(17)}, var(--finger, 0px))`;

/** The height of a button under or over the slots, with the room it keeps from them. */
const BUTTON = `max(${px(16)}, var(--finger, 0px) + ${px(2)})`;

/** The side of the drawing of a foe, which every offer beside one leaves room for. */
const PICTURE = 20;

/** The room the colors of the paint are given. They scroll past it. */
const PAINT_HEIGHT = 130;

/** The least height kept, so the detail has room beside a few slots. */
const LEAST = 126;

/** The room for what an option of the bar does by itself. */
const DIRECT_HEIGHT = 62;

/** A width in pixels of the game that gives way on a page too narrow for it. */
function widthUpTo(count: number): string {
	return `min(${px(count)}, 100vw - ${SAFE.left} - ${SAFE.right} - ${px(4)})`;
}

/** How tall what a part holds is, with some slots side by side. */
function heightOf(section: Section, columns: number): string {
	let { id, isGrid = false, isSale = false, offers } = section;
	if (directOf(section) !== undefined) return px(DIRECT_HEIGHT);
	if (id === "paint") return px(PAINT_HEIGHT);
	let rows = Math.max(1, isGrid ? Math.ceil(offers.length / columns) : offers.length);
	let list = isGrid ? px(rows * SLOT_STEP + 3) : `${rows} * ${ROW_HEIGHT}`;
	return isSale ? `${list} + ${BUTTON}` : list;
}

/**
 * The height kept for the cards under the keeper: what the bar or the tallest part of the counter needs, so none
 * of them moves the others when it comes in sight, and at most what the page has left.
 */
function roomFor(
	sections: ReadonlyArray<Section>,
	{ around, columns, keeper }: { around: string; columns: number; keeper: number },
): string {
	let bar = `${sections.length + 1} * max(${px(14)}, var(--finger, 0px)) + ${px(CARD.menu + 4)}`;
	let tallest = [
		bar,
		px(LEAST),
		...sections.map((section) => `${heightOf(section, columns)} + ${around}`),
	];
	let page = `100dvh - ${SAFE.top} - ${SAFE.bottom} - ${px(keeper)}`;
	return `min(max(${tallest.join(", ")}), ${page})`;
}

/** Takes the pointer to the offer under a mouse that moves, so its detail is read before it is pressed. */
function followMouse(event: PointerEvent): void {
	if (event.pointerType !== "mouse" || !(event.target instanceof Element)) return;
	let offer = event.target.closest<HTMLElement>("[data-offer]");
	if (offer !== document.activeElement) offer?.focus({ preventScroll: true });
}

namespace Purse {
	export interface Props {
		of: "coin" | "crystal";
		label: string;
		count: string;
	}
}

/** How much the character has of something it trades with. */
function Purse(handle: Handle<Purse.Props>) {
	return () => {
		let { count, label, of } = handle.props;
		return (
			<span mix={css({ display: "flex", gap: px(4), color: "#ffffff" })}>
				<span mix={css({ paddingBlockStart: px(2) })}>
					<Token of={of} label={label} />
				</span>
				{count}
			</span>
		);
	};
}

namespace OfferRow {
	export interface Props {
		t: I18n["t"];
		offer: Offer;
	}
}

/**
 * One offer as a line: its drawing, its name, the state of the piece and the price. Its note is inside the
 * button, so a screen reader reads all of it with the name; it shows at the foot while the pointer is here.
 */
function OfferRow(handle: Handle<OfferRow.Props>) {
	return () => {
		let { offer, t } = handle.props;
		let { condition, id, name, note, prices, progress, reason } = offer;
		return (
			<button
				type="button"
				name="intent"
				value={`${OFFER_INTENT}${id}`}
				aria-disabled={reason === null ? undefined : "true"}
				data-offer
				mix={css({
					display: "flex",
					alignItems: "center",
					boxSizing: "border-box",
					inlineSize: "100%",
					minBlockSize: ROW_HEIGHT,
					margin: "0",
					padding: `${px(2)} ${px(4)}`,
					border: "0",
					background: "none",
					color: INK.quiet,
					whiteSpace: "nowrap",
					textAlign: "start",
					cursor: "pointer",
					"&[aria-disabled]": { color: INK.faint },
					"&:focus": { outline: "none", color: "#ffffff", background: INK.row },
					"&[aria-disabled]:focus": { color: INK.quiet },
					"&:focus > [data-pointer], &:focus > [data-foot]": { visibility: "visible" },
				})}
			>
				<Pointer />
				<span
					mix={css({
						display: "grid",
						flex: "none",
						placeItems: "center",
						inlineSize: `var(--picture, ${px(16)})`,
						marginBlock: px(-2),
					})}
				>
					<OfferPicture offer={offer} size={PICTURE} />
				</span>
				<span
					mix={css({
						flex: "1",
						minInlineSize: "0",
						marginInlineStart: px(5),
						whiteSpace: "normal",
					})}
				>
					{name}
				</span>
				{condition === undefined ? null : (
					<span mix={css({ marginInlineStart: px(3) })}>
						<Condition t={t} value={condition} />
					</span>
				)}
				{progress === undefined ? null : (
					<span mix={css({ marginInlineStart: px(3), [NARROW]: { display: "none" } })}>
						{progress}
					</span>
				)}
				<span
					mix={css({
						display: "flex",
						flex: "none",
						justifyContent: "end",
						gap: px(3),
						minInlineSize: px(38),
						marginInlineStart: px(4),
					})}
				>
					<Price t={t} offer={offer} />
				</span>
				<span
					data-foot
					mix={css({ visibility: "hidden", whiteSpace: "normal", pointerEvents: "none" })}
				>
					{prices == null ? null : (
						<>
							<span mix={css({ color: INK.gold })}>{prices.both}</span> {prices.wear}
							<br />
						</>
					)}
					{reason === null ? null : <span mix={css({ color: REFUSAL })}>{reason} </span>}
					{note}
				</span>
			</button>
		);
	};
}

namespace SellButton {
	export interface Props {
		t: I18n["t"];
		intent: string;
		/** What is marked, which it sells after a question. */
		marked: ReadonlyArray<Offer>;
		/** Whether the pointer is in the part. From the bar the arrows go to the slots first. */
		isInside: boolean;
	}
}

/** Sells what is marked, with how many there are and what they add up to always in sight. */
function SellButton(handle: Handle<SellButton.Props>) {
	return () => {
		let { intent, isInside, marked, t } = handle.props;
		let count = marked.length;
		return (
			<div
				data-resting={isInside && count > 0 ? undefined : ""}
				mix={css({
					flex: "none",
					marginBlockStart: px(2),
					"&:focus-within > [data-foot]": { visibility: "visible" },
				})}
			>
				<div
					role="status"
					mix={css({
						display: "grid",
						background: INK.well,
						"& button": { justifyContent: "start" },
					})}
				>
					<Choice intent={intent} isIdle={count === 0}>
						{count === 0
							? t("trade.together.pick")
							: t("trade.together.sell", { count, price: totalOf(marked) })}
					</Choice>
				</div>
				{count === 0 ? null : (
					<span data-foot mix={css({ visibility: "hidden", pointerEvents: "none" })}>
						{askTogether(t, marked).note}
					</span>
				)}
			</div>
		);
	};
}

namespace TradeMenu {
	export interface Props {
		id: string;
		t: I18n["t"];
		/** The keeper's name, and what they are saying now. */
		keeper: string;
		/** Whether the keeper speaks for the Guild, which the frame tells. Without it, they speak for themselves. */
		voice?: "guild" | "person";
		/** The face of the keeper. */
		face?: Drawing;
		says: string;
		/** What the town thinks of the character, when it matters here. */
		standing: string | null;
		coins: number;
		/** The crystals the character has, for the keeper who buys them. */
		crystals?: number;
		sections: ReadonlyArray<Section>;
		/** The part of the keeper's work that is in sight. */
		section: string;
		/** Whether the pointer is inside that part. On a phone held upright only the bar or the part shows. */
		isInside: boolean;
		/** What is marked to be sold. */
		marks: ReadonlySet<string>;
		/** Whether the part is on one of its own lists, which has a way back of its own. */
		hasStep?: boolean;
		/** The color being tried on the armor and how it looks, in the part that paints. */
		paint?: { value: Dye | null; pictures: HeroPictures | null };
	}
}

/**
 * Shows the counter. The page listens to its bubbling `click`, `change` and `focusin` events. Its buttons
 * answer with the id of the window and `-part`, `-back` and `-sell`.
 */
export function TradeMenu(handle: Handle<TradeMenu.Props>) {
	return () => {
		let { coins, crystals, face, hasStep = false, id, isInside, keeper, marks } = handle.props;
		let { paint, says, section, sections, standing, t, voice = "person" } = handle.props;
		let open = sections.find((one) => one.id === section) ?? sections[0]!;
		let { isGrid = false, isSale = false, offers } = open;
		let direct = directOf(open);
		let lines = direct === undefined ? offers : [];
		return (
			<GameDialog id={id} labelledby={`${id}-title`}>
				<div
					style={{
						"--shown-bar": isInside ? "none" : "block",
						"--shown-head": isInside ? "flex" : "none",
						"--shown-part": isInside || direct !== undefined ? "block" : "none",
						"--shown-top": hasStep ? "flex" : "none",
						"--picture": px(offers.some(({ foe }) => foe !== undefined) ? PICTURE : 16),
						"--room-wide": roomFor(sections, {
							around: px(CARD.menu + DETAIL.wide),
							columns: COLUMNS.wide,
							keeper: KEEPER.wide,
						}),
						"--room-upright": roomFor(sections, {
							around: `${px(CARD.menu + DETAIL.upright)} + ${BUTTON}`,
							columns: COLUMNS.upright,
							keeper: KEEPER.upright,
						}),
						"--room-sideways": roomFor(sections, {
							around: px(CARD.menu),
							columns: COLUMNS.sideways,
							keeper: KEEPER.sideways,
						}),
					}}
					mix={css({
						inlineSize: widthUpTo(WIDTH.wide),
						"--room": "var(--room-wide)",
						"--detail": px(DETAIL.wide),
						[NARROW]: {
							inlineSize: `calc(${atMost(206)} + ${px(CARD.menu)})`,
							"--room": "var(--room-upright)",
							"--detail": px(DETAIL.upright),
						},
						[SIDEWAYS]: {
							inlineSize: widthUpTo(WIDTH.sideways),
							"--room": "var(--room-sideways)",
							"--detail": "0px",
						},
					})}
				>
					<Panel snug voice={voice}>
						{face === undefined ? null : <Face of={face} scale={1} />}
						<div
							mix={css({
								display: "flex",
								justifyContent: "space-between",
								columnGap: px(12),
								[NARROW]: { flexWrap: "wrap" },
							})}
						>
							<Heading id={`${id}-title`}>{keeper}</Heading>
							{standing === null ? null : (
								<p
									mix={css({
										margin: "0",
										color: INK.quiet,
										[NARROW]: { order: "1", inlineSize: "100%" },
									})}
								>
									{standing}
								</p>
							)}
							<div mix={css({ display: "flex", gap: px(12) })}>
								{crystals === undefined ? null : (
									<Purse
										of="crystal"
										label={t("trade.crystals")}
										count={t("amounts.whole", { count: crystals })}
									/>
								)}
								<Purse
									of="coin"
									label={t("trade.coins")}
									count={t("amounts.whole", { count: coins })}
								/>
							</div>
						</div>
						<p
							role="status"
							mix={css({ contain: "inline-size", margin: `${px(2)} 0 0`, minBlockSize: "1lh" })}
						>
							{says}
						</p>
					</Panel>
					<div
						mix={css({
							display: "grid",
							gridTemplateColumns: "max-content minmax(0, 1fr)",
							alignItems: "start",
							alignContent: "start",
							blockSize: "var(--room)",
							[NARROW]: { gridTemplateColumns: "minmax(0, 1fr)" },
							[SIDEWAYS]: { paddingInlineEnd: px(DETAIL.width) },
						})}
					>
						<div mix={css({ [NARROW]: { display: "var(--shown-bar)" } })}>
							<Panel>
								<CounterBar
									label={t("trade.sections")}
									intent={`${id}-part`}
									parts={sections.map((one) => ({ ...one, direct: directOf(one) }))}
									value={open.id}
									isInside={isInside}
									leave={t("trade.leave")}
								/>
							</Panel>
						</div>
						<section
							aria-label={open.name}
							data-part-open
							data-grid={paint === undefined ? "apart" : undefined}
							mix={[
								css({
									position: "relative",
									minInlineSize: "0",
									[NARROW]: { display: "var(--shown-part)" },
									"& [data-foot]": {
										position: "absolute",
										insetInline: px(FRAME),
										insetBlock: `calc(100% + ${px(FRAME)}) auto`,
										boxSizing: "border-box",
										blockSize: "auto",
										maxBlockSize: `calc(var(--room) - 100% - ${px(FRAME * 2)})`,
										padding: PADDING.snug,
										overflow: "hidden",
										textAlign: "start",
										...FRAMED,
									},
									"&:not(:focus-within) [data-first] [data-foot]": { visibility: "visible" },
									[SIDEWAYS]: {
										"& [data-foot]": {
											insetInline: `calc(100% + ${px(FRAME)}) auto`,
											insetBlock: `${px(FRAME)} auto`,
											inlineSize: px(DETAIL.width - FRAME * 2),
											maxBlockSize: `calc(var(--room) - ${px(FRAME * 2)})`,
										},
									},
								}),
								on<HTMLElement, "pointermove">("pointermove", followMouse),
							]}
						>
							<Panel>
								<div
									mix={css({
										display: "flex",
										flexDirection: "column",
										maxBlockSize: `calc(var(--room) - var(--detail) - ${px(CARD.menu)})`,
									})}
								>
									<div
										data-back
										mix={css({
											display: "var(--shown-top)",
											flex: "none",
											alignItems: "center",
											justifyContent: "space-between",
											marginBlockEnd: px(2),
											color: INK.gold,
											[NARROW]: { display: "var(--shown-head)" },
										})}
									>
										{open.name}
										<span data-resting={isInside ? undefined : ""}>
											<Choice intent={`${id}-back`}>{t("trade.back")}</Choice>
										</span>
									</div>
									<div
										mix={css({
											display: "flex",
											gap: px(8),
											minBlockSize: "0",
											paddingBlockEnd: px(1),
											overflowY: "auto",
											overscrollBehavior: "contain",
											touchAction: "pan-y",
										})}
									>
										{paint === undefined || paint.pictures === null ? null : (
											<div
												mix={css({
													position: "sticky",
													insetBlockStart: "0",
													display: "grid",
													flex: "none",
													alignContent: "center",
													alignSelf: "start",
													background: INK.well,
													overflow: "hidden",
												})}
											>
												<Figure pictures={paint.pictures} scale={1} />
											</div>
										)}
										<div mix={css({ flex: "1", minInlineSize: "0" })}>
											{paint === undefined ? null : (
												<PaintChoice label={t("look.paint")} value={paint.value} t={t} />
											)}
											{direct === undefined ? null : (
												<div mix={css({ display: "flex", gap: px(6) })}>
													<span mix={css({ flex: "none" })}>
														<OfferPicture offer={direct} size={PICTURE} />
													</span>
													<OfferDetails t={t} offer={direct} />
												</div>
											)}
											{offers.length > 0 || open.empty === undefined ? null : (
												<p mix={css({ margin: "0", color: INK.quiet })}>{open.empty}</p>
											)}
											{isGrid && offers.length > 0 ? (
												<OfferSlots label={open.name} offers={offers} isInside={isInside}>
													{(offer) => (
														<OfferSlot
															t={t}
															offer={offer}
															isMarked={isSale ? marks.has(offer.id) : undefined}
														/>
													)}
												</OfferSlots>
											) : (
												lines.map((offer, index) => (
													<div
														key={offer.id}
														data-first={index === 0 ? "" : undefined}
														data-resting={isInside || index === 0 ? undefined : ""}
													>
														<OfferRow t={t} offer={offer} />
													</div>
												))
											)}
										</div>
									</div>
									{!isSale || offers.length === 0 ? null : (
										<SellButton
											t={t}
											intent={`${id}-sell`}
											marked={markedOf(offers, marks)}
											isInside={isInside}
										/>
									)}
								</div>
							</Panel>
						</section>
					</div>
				</div>
			</GameDialog>
		);
	};
}
