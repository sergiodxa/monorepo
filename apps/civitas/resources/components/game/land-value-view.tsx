/**
 * The land value view: the engine's value for one use tinted over dimmed terrain, cheap to
 * expensive, with a key; and a card at the cursor with the place's price, what raises it and what
 * lowers it, as the engine gives them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { iife } from "@sdxc/iife";
import { css } from "remix/component";

import type {
	LandEffectKind,
	LandUse,
	LandValue,
	LandValueMap,
} from "~/app/services/simulation/land-value";

import type { CardPlace } from "./card-place";
import type { Locale } from "./language";
import type { WorldView } from "./view";

import { cardStyle } from "./card-place";
import { DISPLAY_FONT, hudSurface } from "./hud";
import { buildingName } from "./names";

/** The uses the view can show, in the order the views menu offers them. */
export const LAND_USES: ReadonlyArray<LandUse> = ["homes", "commerce", "industry"];

/**
 * The ramp from the least to the most valuable land, as RGB stops: viridis, dark violet to
 * yellow, which keeps its order in lightness for every kind of colour blindness and in grey.
 */
export const RAMP: ReadonlyArray<readonly [number, number, number]> = [
	[68, 1, 84],
	[59, 82, 139],
	[33, 145, 140],
	[94, 201, 98],
	[253, 231, 37],
];

/** How opaque the tint is over the dimmed terrain: solid enough that the ramp reads true. */
const TINT_ALPHA = 0.85;

/** The veil over the terrain while the view is on, so the tint is read without the ground's hues. */
export const LAND_VEIL = "rgba(16, 22, 28, 0.62)";

/** The hatching on land the engine gives no value, drawn over the veil. */
export const UNVALUED_INK = "rgba(214, 220, 226, 0.2)";

/** The cheapest and dearest valued land on a map, the two ends the ramp is read between. */
export interface LandValueRange {
	min: number;
	max: number;
}

/**
 * The tint for a cell worth `value`: the ramp read where it falls between the map's cheapest and
 * dearest valued land, so a city whose prices sit close together still shows which streets lead;
 * null for land worth nothing, which the map hatches instead.
 */
export function landValueColor(value: number, range: LandValueRange): string | null {
	if (!(value > 0) || !(range.max > 0)) return null;
	let spread = range.max - range.min;
	let share = spread > 0 ? (value - range.min) / spread : 1;
	let at = Math.max(0, Math.min(1, share)) * (RAMP.length - 1);
	let low = Math.floor(at);
	let high = Math.min(RAMP.length - 1, low + 1);
	let mix = at - low;
	let from = RAMP[low] ?? RAMP[0]!;
	let to = RAMP[high] ?? from;
	let channel = (index: 0 | 1 | 2) => Math.round(from[index] + (to[index] - from[index]) * mix);
	return `rgba(${channel(0)}, ${channel(1)}, ${channel(2)}, ${TINT_ALPHA})`;
}

/** The cheapest and dearest valued cells of a map; land worth nothing counts toward neither. */
export function landValueRange(map: LandValueMap): LandValueRange {
	let min = Number.POSITIVE_INFINITY;
	let max = 0;
	for (let value of map.values) {
		if (!(value > 0)) continue;
		if (value > max) max = value;
		if (value < min) min = value;
	}
	return { min: max > 0 ? min : 0, max };
}

/** One reason in the card, signed as the share it adds to or takes from the rent. */
export interface LandReason {
	label: string;
	amount: number;
}

/** The reasons the card lists on each side; the rest are counted in one line. */
export const REASONS_SHOWN = 3;

/** The card's reasons, split by whether they raise or lower the price, and how many it leaves out. */
export interface LandReasons {
	raises: LandReason[];
	lowers: LandReason[];
	more: number;
}

/**
 * What lies nearby and moves a place's price: the engine's effects, one line per kind with their
 * shares summed, largest first on each side. A kind with one source names it ("Noise · Factory");
 * a kind with several counts them ("Parks nearby · 9").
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
		.filter((reason) => reason.amount !== 0)
		.sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount));
	let raising = nearby.filter((reason) => reason.amount > 0);
	let lowering = nearby.filter((reason) => reason.amount < 0);
	let raises = raising.slice(0, REASONS_SHOWN);
	let lowers = lowering.slice(0, REASONS_SHOWN);
	return { raises, lowers, more: nearby.length - raises.length - lowers.length };
}

/** The share as a signed percent, such as "+12%" or "−8%". */
function signed(locale: Locale, amount: number): string {
	let sign = amount < 0 ? "−" : "+";
	return `${sign}${locale.percent(Math.abs(amount))}`;
}

/**
 * The card at the cursor: the place's price for its land, then what raises it (jobs within reach
 * first, since without them land has no price) and what lowers it.
 */
export function LandValueCard(
	handle: Handle<{
		value: LandValue;
		use: LandUse;
		view: WorldView;
		locale: Locale;
		at: CardPlace;
	}>,
) {
	return () => {
		let { value, use, view, locale, at } = handle.props;
		let { t } = locale;
		let { raises, lowers, more } = landReasons(locale, view, value);
		return (
			<aside
				data-land-value-card
				aria-live="polite"
				style={cardStyle(at)}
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
				{value.base > 0 ? null : (
					<p data-land-unvalued mix={css({ margin: "0" })}>
						{t("landValue.unvalued")}
					</p>
				)}
				{value.base <= 0 ? null : (
					<ReasonList heading={t("landValue.raises")} reasons={raises} locale={locale}>
						<li data-reason-jobs>{t("landValue.jobs")}</li>
					</ReasonList>
				)}
				{value.base <= 0 || lowers.length === 0 ? null : (
					<ReasonList heading={t("landValue.lowers")} reasons={lowers} locale={locale} />
				)}
				{value.base <= 0 || more === 0 ? null : (
					<span data-reasons-more mix={css({ fontSize: "0.75rem", color: "var(--hud-muted)" })}>
						{t("landValue.more", { count: more })}
					</span>
				)}
			</aside>
		);
	};
}

/** One side of the card's reasons under its heading, gains in green and losses in red. */
function ReasonList(
	handle: Handle<{
		heading: string;
		reasons: ReadonlyArray<LandReason>;
		locale: Locale;
		children?: RemixNode;
	}>,
) {
	return () => {
		let { heading, reasons, locale, children } = handle.props;
		return (
			<section mix={css({ display: "grid", gap: "0.125rem" })}>
				<h3
					mix={css({
						margin: "0",
						fontSize: "0.75rem",
						fontWeight: "800",
						color: "var(--hud-muted)",
					})}
				>
					{heading}
				</h3>
				<ul
					mix={css({
						margin: "0",
						padding: "0",
						listStyle: "none",
						display: "grid",
						gap: "0.125rem",
					})}
				>
					{children}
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
			</section>
		);
	};
}

/**
 * The view's key: the ramp from cheap to expensive land, read against the most valuable land
 * shown, and the hatching that marks land with no price yet.
 */
export function LandValueLegend(handle: Handle<{ locale: Locale }>) {
	return () => {
		let { t } = handle.props.locale;
		let stops = RAMP.map(([r, g, b]) => `rgb(${r}, ${g}, ${b})`).join(", ");
		return (
			<figure
				data-land-legend
				mix={[
					hudSurface(),
					css({
						margin: "0",
						justifySelf: "center",
						inlineSize: "fit-content",
						maxInlineSize: "100%",
						padding: "0.375rem 0.75rem",
						borderRadius: "12px",
						display: "flex",
						flexWrap: "wrap",
						alignItems: "center",
						gap: "0.5rem 0.875rem",
						fontSize: "0.75rem",
						pointerEvents: "auto",
					}),
				]}
			>
				<figcaption mix={css({ fontWeight: "800" })}>{t("landValue.legend.title")}</figcaption>
				<span mix={css({ display: "flex", alignItems: "center", gap: "0.375rem" })}>
					<span>{t("landValue.legend.low")}</span>
					<span
						data-land-ramp
						aria-hidden="true"
						style={{ backgroundImage: `linear-gradient(to right, ${stops})` }}
						mix={css({ inlineSize: "7rem", blockSize: "0.625rem", borderRadius: "999px" })}
					/>
					<span>{t("landValue.legend.high")}</span>
				</span>
				<span mix={css({ display: "flex", alignItems: "center", gap: "0.375rem" })}>
					<span
						aria-hidden="true"
						style={{
							backgroundColor: LAND_VEIL,
							backgroundImage: `repeating-linear-gradient(135deg, ${UNVALUED_INK} 0 2px, transparent 2px 6px)`,
						}}
						mix={css({ inlineSize: "1.25rem", blockSize: "0.625rem", borderRadius: "3px" })}
					/>
					<span>{t("landValue.legend.unvalued")}</span>
				</span>
			</figure>
		);
	};
}
