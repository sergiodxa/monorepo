/**
 * The menu of the Guild, the smithy and the shop: what the keeper says, what the character has to
 * spend, and what is on offer, with a line about the offer in focus. It shows the prices and the
 * reasons it is given, and the page answers its buttons.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle, RemixNode } from "remix/component";

import { css } from "remix/component";

import type { Dye } from "~/app/services/game/look";
import type { Offer, Section } from "~/app/services/play/trade-offers";
import type { HeroPictures } from "~/resources/art/artwork";

import { OFFER_INTENT } from "~/app/services/play/menu-events";
import { atMost, NARROW, SAFE, SIDEWAYS } from "~/app/services/play/page";

import { Condition } from "./condition";
import { Figure } from "./figure";
import { GameDialog } from "./game-dialog";
import { ItemIcon, Token } from "./item-icon";
import { PaintChoice } from "./look-editor";
import { Pointer, POINTER_WIDTH } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { PixelIcon, px } from "./pixel-icon";

/** The room inside the window, which stays the same in the three buildings. */
const WIDTH = 288;

/** The room inside the window on a phone held sideways, where the note is wide and low. */
const LOW_WIDTH = 480;

/** The height of an offer, and how many the list leaves room for. */
const ROW = { height: 17, most: 5 } as const;

/** What the window takes besides its list and its note: the frame, the keeper and the parts. */
const AROUND = 96;

/** The height of a line of the note about an offer. */
const NOTE_LINE = 12;

/** The lines of that note: three, or four where the window is narrower. */
const LINES = { wide: 3, touch: 4 } as const;

/** Its lines where pieces say both prices too, with the ones of a phone held each way. */
const PRICED_LINES = { wide: 6, upright: 8, sideways: 4 } as const;

/** The room the way out takes beside the note. */
const BESIDE = 62;

/** How tall a row of the list is, which grows for a finger. */
const ROW_HEIGHT = `max(${px(ROW.height)}, var(--finger, 0px))`;

/** How tall the list can be before it scrolls, so the note about an offer is always in sight. */
const LIST_HEIGHT = `calc(100dvh - ${SAFE.top} - ${SAFE.bottom} - ${px(AROUND)} - var(--note) - var(--finger, 0px))`;

namespace Purse {
	export interface Props {
		of: "coin" | "crystal";
		label: string;
		count: number;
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

namespace Tabs {
	export interface Props {
		label: string;
		sections: ReadonlyArray<Section>;
		value: string;
	}
}

/** The parts of the keeper's work, side by side. Left and right move between them. */
function Tabs(handle: Handle<Tabs.Props>) {
	return () => {
		let { label, sections, value } = handle.props;
		return (
			<fieldset
				data-tabs
				aria-label={label}
				mix={css({
					display: "flex",
					gap: px(2),
					[NARROW]: { gap: px(1) },
					minInlineSize: "0",
					margin: "0",
					padding: "0",
					border: "0",
				})}
			>
				{sections.map((section) => (
					<label
						key={section.id}
						mix={css({
							position: "relative",
							flex: "1 0 auto",
							alignContent: "center",
							minBlockSize: "var(--finger, 0px)",
							padding: `${px(1)} ${px(5)} ${px(2)}`,
							background: INK.well,
							color: INK.quiet,
							textAlign: "center",
							cursor: "pointer",
							[NARROW]: { paddingInline: px(1) },
							"&:has(:checked)": {
								color: INK.gold,
								background: INK.row,
								boxShadow: `inset 0 ${px(-1)} 0 ${INK.gold}`,
							},
							"&:has(:focus)": { color: "#ffffff" },
						})}
					>
						<input
							type="radio"
							name="section"
							value={section.id}
							checked={section.id === value}
							mix={css({
								position: "absolute",
								inset: "0",
								inlineSize: "100%",
								blockSize: "100%",
								margin: "0",
								opacity: "0",
								cursor: "pointer",
							})}
						/>
						{section.name}
					</label>
				))}
			</fieldset>
		);
	};
}

namespace Row {
	export interface Props {
		intent: string;
		autofocus?: boolean;
		/** Whether pressing it only gets a reason. */
		isRefused?: boolean;
		/** What the foot of the window says while the pointer is here. */
		note?: RemixNode;
		children: RemixNode;
	}
}

/**
 * One line of the list. Its note is inside the button, so a screen reader reads all of it with the name.
 * It shows at the foot of the window only while the pointer is on the line, cut where its room ends.
 */
function Row(handle: Handle<Row.Props>) {
	return () => {
		let { autofocus = false, children, intent, isRefused = false, note } = handle.props;
		return (
			<button
				type="button"
				name="intent"
				value={intent}
				autofocus={autofocus}
				aria-disabled={isRefused ? "true" : undefined}
				data-offer
				mix={css({
					display: "flex",
					alignItems: "center",
					boxSizing: "border-box",
					inlineSize: "100%",
					blockSize: ROW_HEIGHT,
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
					"&:focus > [data-pointer], &:focus > [data-note]": { visibility: "visible" },
				})}
			>
				<Pointer />
				{children}
				{note === undefined ? null : (
					<span
						data-note
						mix={css({
							position: "absolute",
							insetInline: `${px(POINTER_WIDTH + 4)} var(--beside, 0px)`,
							insetBlockEnd: "0",
							blockSize: "var(--note)",
							visibility: "hidden",
							color: INK.text,
							whiteSpace: "normal",
							pointerEvents: "none",
						})}
					>
						<span
							mix={css({
								display: "-webkit-box",
								WebkitBoxOrient: "vertical",
								WebkitLineClamp: "var(--lines)",
								overflow: "hidden",
							})}
						>
							{note}
						</span>
					</span>
				)}
			</button>
		);
	};
}

namespace OfferRow {
	export interface Props {
		t: I18n["t"];
		offer: Offer;
		autofocus: boolean;
	}
}

/** What the price column says: some things are free, and a piece in use says so instead. */
function priceText(t: I18n["t"], { earns = false, mark = "", pays, price }: Offer): string {
	if (pays !== undefined) return `+${pays}`;
	if (price === null) return mark;
	if (price === 0 && !earns) return t("trade.free");
	return earns && price > 0 ? `+${price}` : `${price}`;
}

/** One offer: its drawing, its name, the state of the piece and the price. */
function OfferRow(handle: Handle<OfferRow.Props>) {
	return () => {
		let { autofocus, offer, t } = handle.props;
		let { condition, drawing, dye, icon, id, name, note, pays, price, prices, progress, reason } =
			offer;
		let hasCoins = pays !== undefined || (price !== null && price > 0);
		return (
			<Row
				intent={`${OFFER_INTENT}${id}`}
				autofocus={autofocus}
				isRefused={reason !== null}
				note={
					<>
						{prices == null ? null : (
							<>
								<span mix={css({ color: INK.gold })}>{prices.both}</span> {prices.wear}
								<br />
							</>
						)}
						{reason === null ? null : <span mix={css({ color: "#ffa878" })}>{reason} </span>}
						{note}
					</>
				}
			>
				<span
					mix={css({
						display: "grid",
						flex: "none",
						placeItems: "center",
						inlineSize: px(16),
						marginBlock: px(-2),
					})}
				>
					{icon === undefined ? null : <ItemIcon item={icon} paint={dye} />}
					{drawing === undefined ? null : (
						<PixelIcon grid={drawing.grid} palette={drawing.palette} />
					)}
				</span>
				<span
					mix={css({
						flex: "1",
						minInlineSize: "0",
						marginInlineStart: px(5),
						[NARROW]: { whiteSpace: "normal" },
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
						[NARROW]: { inlineSize: px(42) },
						display: "flex",
						flex: "none",
						justifyContent: "end",
						gap: px(3),
						inlineSize: px(48),
					})}
				>
					{priceText(t, offer)}
					{!hasCoins ? null : (
						<span mix={css({ paddingBlockStart: px(2) })}>
							<Token of="coin" label={t("trade.coins")} />
						</span>
					)}
				</span>
			</Row>
		);
	};
}

namespace TradeMenu {
	export interface Props {
		id: string;
		t: I18n["t"];
		/** The keeper's name, and what they are saying now. */
		keeper: string;
		says: string;
		/** What the town thinks of the character, when it matters here. */
		standing: string | null;
		coins: number;
		/** The crystals the character has, for the keeper who buys them. */
		crystals?: number;
		sections: ReadonlyArray<Section>;
		/** The part of the keeper's work that is open. */
		section: string;
		/** Whether a finger plays, which keeps the way out in sight beside the note. */
		isTouch: boolean;
		/** What the way back says, for a list inside the menu. Without it, it leaves the counter. */
		leave?: string;
		/** The color being tried on the armor and how it looks, in the part that paints. */
		paint?: { value: Dye | null; pictures: HeroPictures | null };
	}
}

/** Shows the menu. The page listens to its bubbling `click` and `change` events. */
export function TradeMenu(handle: Handle<TradeMenu.Props>) {
	return () => {
		let {
			coins,
			crystals,
			id,
			isTouch,
			keeper,
			leave = handle.props.t("trade.leave"),
			paint,
			says,
			section,
			sections,
			standing,
			t,
		} = handle.props;
		let isPriced = sections.some(({ offers }) => offers.some(({ prices }) => prices != null));
		let lines = isTouch ? LINES.touch : LINES.wide;
		let open = sections.find((one) => one.id === section) ?? sections[0]!;
		return (
			<GameDialog id={id} labelledby={`${id}-title`}>
				<Panel>
					<div
						style={{
							"--touch-beside": isTouch ? px(BESIDE) : "0px",
							"--wide-lines": isPriced ? PRICED_LINES.wide : lines,
							"--upright-lines": isPriced ? PRICED_LINES.upright : lines,
							"--sideways-lines": isPriced ? PRICED_LINES.sideways : lines,
						}}
						mix={css({
							position: "relative",
							inlineSize: atMost(WIDTH),
							paddingBlockEnd: `calc(var(--note) + ${px(4)})`,
							"--beside": "var(--touch-beside)",
							"--lines": "var(--wide-lines)",
							"--note": `calc(var(--lines) * ${px(NOTE_LINE)})`,
							[NARROW]: { "--beside": "0px", "--lines": "var(--upright-lines)" },
							[SIDEWAYS]: { "--lines": "var(--sideways-lines)", inlineSize: atMost(LOW_WIDTH) },
						})}
					>
						<div
							mix={css({
								display: "flex",
								justifyContent: "space-between",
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
									<Purse of="crystal" label={t("trade.crystals")} count={crystals} />
								)}
								<Purse of="coin" label={t("trade.coins")} count={coins} />
							</div>
						</div>
						<p
							role="status"
							mix={css({
								margin: `${px(2)} 0 ${px(6)}`,
								minBlockSize: px(24),
								[SIDEWAYS]: { marginBlock: px(2), minBlockSize: px(12) },
							})}
						>
							{says}
						</p>
						{sections.length < 2 ? null : (
							<Tabs label={t("trade.sections")} sections={sections} value={open.id} />
						)}
						<div
							mix={css({
								display: "flex",
								gap: px(8),
								minBlockSize: `min(${px(ROW.height * ROW.most)}, ${LIST_HEIGHT})`,
								maxBlockSize: `max(${LIST_HEIGHT}, ${ROW_HEIGHT} * 2)`,
								marginBlock: px(4),
								overflowY: "auto",
								overscrollBehavior: "contain",
								touchAction: "pan-y",
							})}
						>
							{paint === undefined ? null : (
								<div
									mix={css({
										position: "sticky",
										insetBlockStart: "0",
										display: "grid",
										flex: "none",
										alignContent: "end",
										blockSize: px(ROW.height * ROW.most),
										background: INK.well,
										overflow: "hidden",
									})}
								>
									{paint.pictures === null ? null : <Figure pictures={paint.pictures} scale={1} />}
								</div>
							)}
							<div mix={css({ flex: "1", minInlineSize: "0" })}>
								{paint === undefined ? null : (
									<PaintChoice label={t("look.paint")} value={paint.value} t={t} />
								)}
								{open.offers.length > 0 || open.empty === undefined ? null : (
									<p mix={css({ margin: `${px(4)} ${px(4)} ${px(8)}`, color: INK.quiet })}>
										{open.empty}
									</p>
								)}
								{open.offers.map((offer, index) => (
									<OfferRow key={offer.id} t={t} offer={offer} autofocus={index === 0} />
								))}
								<div
									key="leave"
									style={{ "--leave": isTouch ? "none" : "block" }}
									mix={css({ display: "var(--leave)", [NARROW]: { display: "block" } })}
								>
									<Row intent="back">{leave}</Row>
								</div>
							</div>
						</div>
						{isTouch ? (
							<div
								mix={css({
									position: "absolute",
									insetInlineEnd: "0",
									insetBlockEnd: px(2),
									inlineSize: px(BESIDE - 6),
									[NARROW]: { display: "none" },
								})}
							>
								<Row intent="back">{leave}</Row>
							</div>
						) : null}
						<div
							aria-hidden="true"
							mix={css({
								position: "absolute",
								insetInline: "0",
								insetBlockEnd: `calc(var(--note) + ${px(3)})`,
								blockSize: px(1),
								background: INK.row,
							})}
						/>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
