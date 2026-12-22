/**
 * The land value view: the engine's value for one use tinted over the map, low to high, and a
 * card at the cursor with what the place is worth and each reason the engine gives for it, from
 * access to jobs to parks, transport, noise and industry nearby.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { iife } from "@sdxc/iife";
import { css } from "remix/component";

import type {
	LandEffectKind,
	LandUse,
	LandValue,
	LandValueMap,
} from "~/app/services/simulation/land-value";

import type { Locale } from "./language";
import type { WorldView } from "./view";

import { DISPLAY_FONT, hudSurface } from "./hud";
import { buildingName } from "./names";

/** The uses the view can show, in the order the views menu offers them. */
export const LAND_USES: ReadonlyArray<LandUse> = ["homes", "commerce", "industry"];

/** The ramp from the least to the most valuable land, as RGB stops. */
const RAMP: ReadonlyArray<readonly [number, number, number]> = [
	[253, 231, 37],
	[94, 201, 98],
	[33, 145, 140],
	[59, 82, 139],
	[68, 1, 84],
];

/** How opaque the tint is, so terrain and streets still read under it. */
const TINT_ALPHA = 0.55;

/**
 * The tint for a cell worth `value` when the most valuable cell is worth `max`: the ramp read at
 * their ratio, so a small city's best land reads as dark as a metropolis's. Worthless land is clear.
 */
export function landValueColor(value: number, max: number): string | null {
	if (!(value > 0) || !(max > 0)) return null;
	let at = Math.min(1, value / max) * (RAMP.length - 1);
	let low = Math.floor(at);
	let high = Math.min(RAMP.length - 1, low + 1);
	let mix = at - low;
	let from = RAMP[low] ?? RAMP[0]!;
	let to = RAMP[high] ?? from;
	let channel = (index: 0 | 1 | 2) => Math.round(from[index] + (to[index] - from[index]) * mix);
	return `rgba(${channel(0)}, ${channel(1)}, ${channel(2)}, ${TINT_ALPHA})`;
}

/** The most valuable cell of a map, which `landValueColor` reads every cell against. */
export function landValueMax(map: LandValueMap): number {
	let max = 0;
	for (let value of map.values) if (value > max) max = value;
	return max;
}

/** One reason in the card, signed as the share it adds to or takes from the rent. */
export interface LandReason {
	label: string;
	amount: number;
}

/** The nearby reasons the card lists; the rest are counted in one line. */
export const REASONS_SHOWN = 4;

/** The card's reasons, and how many smaller ones it leaves out. */
export interface LandReasons {
	reasons: LandReason[];
	more: number;
}

/**
 * What lies nearby and moves a place's worth: the engine's effects, one line per kind with their
 * shares summed, largest first. A kind with one source names it ("Noise · Factory"); a kind with
 * several counts them ("Parks nearby · 9").
 */
export function landReasons(locale: Locale, view: WorldView, value: LandValue): LandReasons {
	let kinds = new Map<LandEffectKind, { amount: number; sources: string[]; count: number }>();
	for (let effect of value.effects) {
		let kind = kinds.get(effect.kind) ?? { amount: 0, sources: [], count: 0 };
		kind.amount += effect.amount;
		kind.count += 1;
		if (effect.source !== undefined) kind.sources.push(effect.source);
		kinds.set(effect.kind, kind);
	}
	let nearby = [...kinds.entries()]
		.map(([kind, { amount, sources, count }]): LandReason => {
			let reason = locale.t(`landValue.reasons.${kind}`);
			let label = iife(() => {
				if (count > 1) return locale.t("landValue.from", { reason, source: locale.integer(count) });
				let building = sources[0] === undefined ? undefined : view.buildings.get(sources[0]);
				if (building === undefined) return reason;
				return locale.t("landValue.from", { reason, source: buildingName(locale, building.type) });
			});
			return { label, amount };
		})
		.sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount));
	return {
		reasons: nearby.slice(0, REASONS_SHOWN),
		more: Math.max(0, nearby.length - REASONS_SHOWN),
	};
}

/** The share as a signed percent, such as "+12%" or "−8%". */
function signed(locale: Locale, amount: number): string {
	let sign = amount < 0 ? "−" : "+";
	return `${sign}${locale.percent(Math.abs(amount))}`;
}

/** The card at the cursor: the place's rent for its land and the reasons behind it. */
export function LandValueCard(
	handle: Handle<{
		value: LandValue;
		use: LandUse;
		view: WorldView;
		locale: Locale;
		at: { left: number; top: number };
	}>,
) {
	return () => {
		let { value, use, view, locale, at } = handle.props;
		let { t } = locale;
		let { reasons, more } = landReasons(locale, view, value);
		return (
			<aside
				data-land-value-card
				aria-live="polite"
				style={{ left: `${at.left}px`, top: `${at.top}px` }}
				mix={[
					hudSurface(),
					css({
						position: "absolute",
						zIndex: "3",
						inlineSize: "16rem",
						padding: "0.625rem 0.75rem",
						borderRadius: "14px",
						display: "grid",
						gap: "0.375rem",
						fontSize: "0.8125rem",
						pointerEvents: "none",
					}),
				]}
			>
				<header mix={css({ display: "grid", gap: "0.125rem" })}>
					<span mix={css({ fontSize: "0.75rem", color: "var(--hud-muted)" })}>
						{t(`landValue.uses.${use}`)}
					</span>
					<strong mix={css({ fontFamily: DISPLAY_FONT, fontSize: "1rem" })}>
						{t("landValue.perSquareMeter", { amount: locale.price(value.perSquareMeter) })}
					</strong>
				</header>
				<span data-land-base>{t("landValue.base", { share: locale.percent(value.base) })}</span>
				{reasons.length === 0 ? null : (
					<span mix={css({ fontSize: "0.75rem", color: "var(--hud-muted)" })}>
						{t("landValue.nearby")}
					</span>
				)}
				<ul
					mix={css({
						margin: "0",
						padding: "0",
						listStyle: "none",
						display: "grid",
						gap: "0.125rem",
					})}
				>
					{reasons.map((reason, index) => (
						<li
							key={`${index}-${reason.label}`}
							data-reason
							mix={css({ display: "flex", justifyContent: "space-between", gap: "0.75rem" })}
						>
							<span>{reason.label}</span>
							<span
								mix={css({
									fontVariantNumeric: "tabular-nums",
									fontWeight: "800",
									color: reason.amount < 0 ? "#c92a2a" : "#2f9e44",
								})}
							>
								{signed(locale, reason.amount)}
							</span>
						</li>
					))}
				</ul>
				<span data-land-total mix={css({ fontSize: "0.75rem", color: "var(--hud-muted)" })}>
					{t("landValue.total", {
						raise: locale.percent(value.raise),
						lower: locale.percent(value.lower),
					})}
				</span>
				{more === 0 ? null : (
					<span data-reasons-more mix={css({ fontSize: "0.75rem", color: "var(--hud-muted)" })}>
						{t("landValue.more", { count: more })}
					</span>
				)}
			</aside>
		);
	};
}
