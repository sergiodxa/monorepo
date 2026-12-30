/**
 * A place for one item: its icon in the frame of its rank, how many there are and how worn it is. While
 * the pointer is on it, the foot of the window tells what the item is like.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle, RemixNode } from "remix/component";

import { css } from "remix/component";

import type { Dye } from "~/app/services/game/look";
import type { Gear, Item } from "~/app/services/game/types";
import type { ItemSheet } from "~/app/services/play/item-words";
import type { Drawing } from "~/resources/art/item";

import { isWorn } from "~/app/services/game/gear";
import { isEquipment, isStack, wearsDown } from "~/app/services/game/items";
import { OFFER_INTENT } from "~/app/services/play/focus";
import { handLine, briefSheetOf, noteOf, sheetOf } from "~/app/services/play/item-words";
import { iconFor } from "~/app/services/play/items";
import { NARROW } from "~/app/services/play/page";
import { FRAME, RARITY_COLORS, RARITY_FRAMES } from "~/resources/art/loot-icons";

import { Condition } from "./condition";
import { INK } from "./panel";
import { PixelIcon, px } from "./pixel-icon";

/** The height of the way back, on a page where it goes under the foot. */
const UNDER = `max(${px(14)}, var(--finger, 0px))`;

/**
 * The room a window with slots keeps under everything for its foot, with the way back beside it. On a
 * phone held upright the lines are shorter, so the foot is taller and the way back goes under it.
 */
export const FOOTED = {
	position: "relative",
	paddingBlockEnd: "var(--foot)",
	"--foot": px(78),
	"--under": "0px",
	"--beside": px(58),
	[NARROW]: { "--foot": `calc(${px(100)} + ${UNDER})`, "--under": UNDER, "--beside": "0px" },
} as const;

/** The sign over the icon of a piece about to break. */
const CRACK = {
	grid: ["ooooo", "orrro", "orrro", "orrro", "ooooo", "orrro", "ooooo"],
	palette: { o: "#0a0818", r: "#ff7060" },
} as const;

namespace ItemDetails {
	export interface Props {
		t: I18n["t"];
		sheet: ItemSheet;
		/** What goes right under its name, such as its price at a counter. */
		children?: RemixNode;
	}
}

/** What an item is like: its name and rank, how worn it is, what it does and what changes with it. */
export function ItemDetails(handle: Handle<ItemDetails.Props>) {
	return () => {
		let { children, sheet, t } = handle.props;
		let { better, condition, facts, hands, name, properties, rarity, worse } = sheet;
		return (
			<span mix={css({ display: "grid", justifyItems: "start" })}>
				<span mix={css({ display: "flex", flexWrap: "wrap", columnGap: px(6) })}>
					<span mix={css({ color: "#ffffff" })}>{name}</span>
					{rarity === null ? null : (
						<span style={{ color: RARITY_COLORS[rarity.id][0] }}>{rarity.name}</span>
					)}
					{condition === null ? null : <Condition t={t} value={condition} />}
				</span>
				{children}
				<span mix={css({ color: INK.quiet })}>{`${facts} ${properties}`.trim()}</span>
				<span mix={css({ color: INK.rise })}>{better}</span>
				<span mix={css({ color: "#ffa878" })}>{worse}</span>
				{hands.map((one) => (
					<span key={one.hand}>{handLine(t, one)}</span>
				))}
			</span>
		);
	};
}

/** The mark of something the character has at hand, on its way into its place. */
export const COMING = {
	grid: ["oooooo", "owwwwo", "ooggoo", "oggggo", "ooggoo", ".oooo."],
	palette: { o: "#0a0818", w: "#ffffff", g: "#b0f080" },
} as const;

namespace Slot {
	export interface Props {
		/** What the page gets back when it is pressed. */
		id: string;
		/** What it says to a screen reader. */
		label: string;
		/** Whether pressing it does nothing. */
		isEmpty?: boolean;
		autofocus?: boolean;
		/** Whether it is marked, for one that a press marks and another lets go of. */
		isMarked?: boolean;
		/** What the foot of the window says while the pointer is here. */
		foot: RemixNode;
		children: RemixNode;
	}
}

/**
 * One place of a window of slots, which the pointer can stop at. The window sets how large it is with
 * `--place`, and how far from its left side the foot starts with `--aside`.
 */
export function Slot(handle: Handle<Slot.Props>) {
	return () => {
		let { autofocus = false, children, foot, id, isEmpty = false, isMarked, label } = handle.props;
		return (
			<button
				type="button"
				name="intent"
				value={`${OFFER_INTENT}${id}`}
				autofocus={autofocus}
				aria-label={label}
				aria-disabled={isEmpty ? "true" : undefined}
				aria-pressed={isMarked}
				data-marks={isMarked === undefined ? undefined : ""}
				data-offer
				mix={css({
					display: "grid",
					flex: "none",
					boxSizing: "border-box",
					inlineSize: `var(--place, ${px(FRAME.size)})`,
					blockSize: `var(--place, ${px(FRAME.size)})`,
					margin: "0",
					padding: "0",
					border: "0",
					background: INK.well,
					color: INK.text,
					cursor: "pointer",
					"&:focus": { zIndex: "1", outline: `${px(1)} solid #ffffff`, background: INK.row },
					"&:focus > [data-foot]": { visibility: "visible" },
				})}
			>
				{children}
				<span
					data-foot
					mix={css({
						position: "absolute",
						insetInline: "var(--aside, 0px) var(--beside, 0px)",
						insetBlockEnd: "var(--under)",
						blockSize: `calc(var(--foot) - var(--under) - ${px(4)})`,
						overflow: "hidden",
						visibility: "hidden",
						textAlign: "start",
						pointerEvents: "none",
					})}
				>
					{foot}
				</span>
			</button>
		);
	};
}

namespace ItemFace {
	export interface Props {
		item: Item;
		icon: Drawing;
	}
}

/** An item as its slot shows it: its drawing in the frame of its rank, how many there are, and a sign when it is about to break. */
export function ItemFace(handle: Handle<ItemFace.Props>) {
	return () => {
		let { icon, item } = handle.props;
		let frame = isEquipment(item) ? RARITY_FRAMES[item.rarity] : null;
		return (
			<>
				{frame === null ? null : (
					<span mix={css({ gridArea: "1 / 1" })}>
						<PixelIcon grid={frame.grid} palette={frame.palette} />
					</span>
				)}
				<span mix={css({ gridArea: "1 / 1", padding: px(FRAME.inset) })}>
					<PixelIcon grid={icon.grid} palette={icon.palette} />
				</span>
				{!isStack(item) || item.count < 2 ? null : (
					<span mix={css({ gridArea: "1 / 1", placeSelf: "end", paddingInlineEnd: px(2) })}>
						{item.count}
					</span>
				)}
				{!wearsDown(item) || !isWorn(item.condition) ? null : (
					<span mix={css({ gridArea: "1 / 1", placeSelf: "start end", padding: px(1) })}>
						<PixelIcon grid={CRACK.grid} palette={CRACK.palette} />
					</span>
				)}
			</>
		);
	};
}

namespace ItemSlot {
	export interface Props {
		t: I18n["t"];
		item: Item;
		/** What the character wears, to compare with. */
		gear: Gear;
		/** The dye of the armor worn. */
		paint?: Dye | null;
		autofocus?: boolean;
		/** What a screen reader hears of an item that is not in its place yet, which shows faded and with a mark. */
		coming?: string;
	}
}

/** A slot with an item in it. What a unique piece does alone fills the foot, so its properties wait for its window. */
export function ItemSlot(handle: Handle<ItemSlot.Props>) {
	return () => {
		let { autofocus, coming, gear, item, paint = null, t } = handle.props;
		let sheet = sheetOf(t, gear, item);
		return (
			<Slot
				id={item.id}
				label={[`${sheet.name}.`, coming, noteOf(t, sheet)].filter(Boolean).join(" ")}
				autofocus={autofocus}
				foot={<ItemDetails t={t} sheet={briefSheetOf(t, sheet, item)} />}
			>
				<span
					style={{ opacity: coming === undefined ? "1" : "0.45" }}
					mix={css({ gridArea: "1 / 1", display: "grid" })}
				>
					<ItemFace item={item} icon={iconFor(item, paint)} />
				</span>
				{coming === undefined ? null : (
					<span
						mix={css({ gridArea: "1 / 1", placeSelf: "end", position: "relative", padding: px(1) })}
					>
						<PixelIcon grid={COMING.grid} palette={COMING.palette} />
					</span>
				)}
			</Slot>
		);
	};
}

namespace SlotGrid {
	export interface Props {
		label: string;
		/** How many slots go side by side. */
		columns: number;
		/** How many slots there are, with something in them or not. */
		size: number;
		items: ReadonlyArray<Item>;
		/** Shows one of the items. */
		children: (item: Item, index: number) => RemixNode;
	}
}

/** The slots of the bag or of the chest, the empty ones after the rest. */
export function SlotGrid(handle: Handle<SlotGrid.Props>) {
	return () => {
		let { children, columns, items, label, size } = handle.props;
		let free = Math.max(0, size - items.length);
		return (
			<ul
				aria-label={label}
				style={{ gridTemplateColumns: `repeat(${columns}, ${px(FRAME.size)})` }}
				mix={css({
					display: "grid",
					alignContent: "start",
					gap: px(1),
					margin: "0",
					padding: px(1),
					listStyle: "none",
				})}
			>
				{items.map((item, index) => (
					<li key={item.id} mix={css({ display: "grid" })}>
						{children(item, index)}
					</li>
				))}
				{Array.from({ length: free }, (_, index) => (
					<li
						key={`free-${index}`}
						aria-hidden="true"
						mix={css({ blockSize: px(FRAME.size), background: INK.well })}
					/>
				))}
			</ul>
		);
	};
}
