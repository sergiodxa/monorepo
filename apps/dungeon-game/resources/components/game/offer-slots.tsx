/**
 * What a counter has to look at, in slots as the bag and the chest have them: each thing in the frame of its
 * rank, with a sign over what is marked and over what is never sold. The foot tells its price first.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle, RemixNode } from "remix/component";

import { iife } from "@sdxc/iife";
import { css } from "remix/component";

import type { Offer } from "~/app/services/play/trade-offers";

import { FRAME } from "~/resources/art/loot-icons";

import { Condition } from "./condition";
import { FoeImage } from "./foe-image";
import { ItemIcon, Token } from "./item-icon";
import { ItemDetails, ItemFace, Slot } from "./item-slot";
import { INK } from "./panel";
import { PixelIcon, px } from "./pixel-icon";

/** The color of why something cannot be done. */
export const REFUSAL = "#ffa878";

/** The sign over what is marked. */
const TICK = {
	grid: [
		"ooooooooo",
		"ogggggggo",
		"oggggggko",
		"ogggggkko",
		"okgggkkgo",
		"okkgkkggo",
		"ogkkkgggo",
		"oggkggggo",
		"ooooooooo",
	],
	palette: { o: "#0a0818", g: "#ffdf6a", k: "#3a2408" },
} as const;

/** The sign over what nobody can sell. */
const LOCK = {
	grid: [
		"..ooooo..",
		".osssso..",
		".osoooso.",
		".oso.oso.",
		"ooooooooo",
		"ogggggggo",
		"ogggkgggo",
		"ogggkgggo",
		"ooooooooo",
	],
	palette: { o: "#0a0818", s: "#ffffff", g: "#d4dcff", k: "#0a0818" },
} as const;

/** What the price says: some things are free, and a piece in use says so instead. */
export function priceText(t: I18n["t"], { earns = false, mark = "", pays, price }: Offer): string {
	if (pays !== undefined) return `+${t("amounts.whole", { count: pays })}`;
	if (price === null) return mark;
	if (price === 0 && !earns) return t("trade.free");
	let amount = t("amounts.whole", { count: price });
	return earns && price > 0 ? `+${amount}` : amount;
}

namespace Price {
	export interface Props {
		t: I18n["t"];
		offer: Offer;
	}
}

/** The price of an offer, with a coin beside it when there are coins in it. */
export function Price(handle: Handle<Price.Props>) {
	return () => {
		let { offer, t } = handle.props;
		let { pays, price } = offer;
		return (
			<>
				{priceText(t, offer)}
				{pays === undefined && (price === null || price === 0) ? null : (
					<span mix={css({ paddingBlockStart: px(2) })}>
						<Token of="coin" label={t("trade.coins")} />
					</span>
				)}
			</>
		);
	};
}

/** Its drawing, when it has one: a foe, an icon by its name, or a piece. */
export function OfferPicture(handle: Handle<{ offer: Offer; size: number }>) {
	return () => {
		let { offer, size } = handle.props;
		let { drawing, dye, foe, icon } = offer;
		if (foe !== undefined) return <FoeImage species={foe} width={size} height={size} />;
		if (icon !== undefined) return <ItemIcon item={icon} paint={dye} />;
		if (drawing === undefined) return null;
		return <PixelIcon grid={drawing.grid} palette={drawing.palette} />;
	};
}

namespace OfferDetails {
	export interface Props {
		t: I18n["t"];
		offer: Offer;
	}
}

/** What is told of an offer: its name, its price and why it cannot be done come before anything that may not fit. */
export function OfferDetails(handle: Handle<OfferDetails.Props>) {
	return () => {
		let { offer, t } = handle.props;
		let { about, condition, name, note, prices, reason, sheet } = offer;
		let deal = (
			<>
				<span mix={css({ display: "flex", flexWrap: "wrap", columnGap: px(6) })}>
					<span mix={css({ display: "flex", gap: px(3), color: "#ffffff" })}>
						<Price t={t} offer={offer} />
					</span>
					{prices == null ? null : <span mix={css({ color: INK.gold })}>{prices.both}</span>}
				</span>
				{reason === null ? null : <span mix={css({ color: REFUSAL })}>{reason}</span>}
				{about === undefined ? null : <span>{about}</span>}
			</>
		);
		let wear = prices == null || prices.wear === "" ? null : <span>{prices.wear}</span>;
		if (sheet !== undefined) {
			return (
				<span mix={css({ display: "grid", justifyItems: "start" })}>
					<ItemDetails t={t} sheet={sheet}>
						{deal}
					</ItemDetails>
					{wear}
				</span>
			);
		}
		return (
			<span mix={css({ display: "grid", justifyItems: "start" })}>
				<span mix={css({ display: "flex", flexWrap: "wrap", columnGap: px(6) })}>
					<span mix={css({ color: "#ffffff" })}>{name}</span>
					{condition === undefined ? null : <Condition t={t} value={condition} />}
				</span>
				{deal}
				<span>{note}</span>
				{wear}
			</span>
		);
	};
}

namespace OfferSlot {
	export interface Props {
		t: I18n["t"];
		offer: Offer;
		/** Whether it is marked, at a counter where things are sold together. */
		isMarked?: boolean;
	}
}

/** One of the things of the counter. One refused is dimmed, and still tells why. */
export function OfferSlot(handle: Handle<OfferSlot.Props>) {
	return () => {
		let { isMarked, offer, t } = handle.props;
		let { drawing, id, item, name, note, reason } = offer;
		let isRefused = reason !== null;
		let isKept = isRefused && isMarked !== undefined;
		let sign = iife(() => {
			if (isKept) return LOCK;
			return isMarked === true ? TICK : null;
		});
		let label = [
			`${name}.`,
			isKept ? `${t("trade.together.kept")}.` : priceText(t, offer),
			reason ?? "",
			note,
		];
		return (
			<Slot
				id={id}
				label={label.filter((part) => part !== "").join(" ")}
				isEmpty={isRefused}
				isMarked={isRefused ? undefined : isMarked}
				foot={<OfferDetails t={t} offer={offer} />}
			>
				<span
					style={{ opacity: isRefused ? "0.6" : "1" }}
					mix={css({ gridArea: "1 / 1", display: "grid" })}
				>
					{item !== undefined && drawing !== undefined ? (
						<ItemFace item={item} icon={drawing} />
					) : (
						<span mix={css({ display: "grid", placeItems: "center" })}>
							<OfferPicture offer={offer} size={FRAME.size - FRAME.inset * 2} />
						</span>
					)}
				</span>
				{sign === null ? null : (
					<span mix={css({ position: "relative", gridArea: "1 / 1", placeSelf: "start" })}>
						<PixelIcon grid={sign.grid} palette={sign.palette} />
					</span>
				)}
			</Slot>
		);
	};
}

namespace OfferSlots {
	export interface Props {
		label: string;
		offers: ReadonlyArray<Offer>;
		/** Whether the pointer is among them. From outside, the arrows come in by the first one. */
		isInside: boolean;
		/** Shows one of the offers. */
		children: (offer: Offer) => RemixNode;
	}
}

/** How far apart two slots start. */
export const SLOT_STEP = FRAME.size + 1;

/** The slots of a part of the counter, as many side by side as fit, over a board that goes on empty after them. */
export function OfferSlots(handle: Handle<OfferSlots.Props>) {
	return () => {
		let { children, isInside, label, offers } = handle.props;
		let lines = (way: string) =>
			`repeating-linear-gradient(${way}, ${INK.window} 0 ${px(1)}, transparent ${px(1)} ${px(SLOT_STEP)})`;
		return (
			<ul
				aria-label={label}
				mix={css({
					boxSizing: "border-box",
					display: "grid",
					gridTemplateColumns: `repeat(auto-fill, ${px(FRAME.size)})`,
					alignContent: "start",
					gap: px(1),
					"&:not(section:focus-within *) > [data-first]": {
						outline: `${px(1)} solid ${INK.quiet}`,
					},
					inlineSize: `calc(round(down, 100% - ${px(1)}, ${px(SLOT_STEP)}) + ${px(1)})`,
					minBlockSize: px(SLOT_STEP + 1),
					margin: "0",
					padding: px(1),
					background: `${lines("to right")}, ${lines("to bottom")}, ${INK.well}`,
					listStyle: "none",
				})}
			>
				{offers.map((offer, index) => (
					<li
						key={offer.id}
						data-first={index === 0 ? "" : undefined}
						data-resting={isInside || index === 0 ? undefined : ""}
						mix={css({ display: "grid" })}
					>
						{children(offer)}
					</li>
				))}
			</ul>
		);
	};
}
