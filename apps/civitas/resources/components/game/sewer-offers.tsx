/**
 * The offer to lay sewers under the streets that have none, by neighbourhood and for the whole
 * city, each with the length and the price the engine quotes, so the player finds where the city
 * still lives on cesspits and sewers it from the networks flyout.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Button } from "@sdxc/ui";
import { css } from "remix/component";

import type {
	LiftOffer,
	SewerOffer,
	SewerOffers,
	WorksOption,
} from "~/app/services/simulation/commands";

import { toUnits } from "~/app/services/simulation/money";

import type { Locale } from "./language";

import { buildingName } from "./names";

/** A neighbourhood's offer with its name, the costliest first so the largest gaps lead. */
export interface NamedSewerOffer extends SewerOffer {
	neighbourhood: string;
	name: string;
}

/**
 * The neighbourhood offers by `names`, costliest first, leaving out any with no street left to
 * sewer; a neighbourhood without a name in the mirror keeps its id, so a just-founded one shows.
 */
export function namedOffers(
	offers: SewerOffers,
	names: Readonly<Record<string, { name: string }>>,
): NamedSewerOffer[] {
	return Object.entries(offers.neighbourhoods)
		.filter(([, offer]) => offer.length > 0)
		.map(([neighbourhood, offer]) => ({
			...offer,
			neighbourhood,
			name: names[neighbourhood]?.name ?? neighbourhood,
		}))
		.sort((a, b) => b.cost - a.cost);
}

/** A neighbourhood's lift offer with its name, the most homes first so the worst backup leads. */
export interface NamedLiftOffer extends LiftOffer {
	neighbourhood: string;
	name: string;
}

/** The lift offers by `names`, most homes first; unnamed land, keyed "", reads `unnamed`. */
export function namedLifts(
	offers: SewerOffers,
	names: Readonly<Record<string, { name: string }>>,
	unnamed: string,
): NamedLiftOffer[] {
	return Object.entries(offers.lifts ?? {})
		.map(([neighbourhood, offer]) => ({
			...offer,
			neighbourhood,
			name: neighbourhood === "" ? unnamed : (names[neighbourhood]?.name ?? neighbourhood),
		}))
		.sort((a, b) => b.homes - a.homes);
}

/**
 * The lift stations the city needs, one form per neighbourhood whose homes sit below the outfall:
 * the homes and people backing up, the price, and a button that places the station at the
 * engine's site, carried as `x`/`y`; a neighbourhood with no site says so and stays disabled.
 */
export function LiftOffersPanel(
	handle: Handle<{
		locale: Locale;
		offers: SewerOffers;
		names: Readonly<Record<string, { name: string }>>;
	}>,
) {
	return () => {
		let { locale, names, offers } = handle.props;
		let { t } = locale;
		return (
			<div
				data-lift-offers
				mix={css({
					display: "grid",
					gap: "0.375rem",
					fontSize: "0.75rem",
					inlineSize: "max-content",
					maxInlineSize: "100%",
				})}
			>
				<span mix={css({ maxInlineSize: "22rem" })}>{t("sewers.liftsWhy")}</span>
				{namedLifts(offers, names, t("sewers.unnamed")).map((offer) => (
					<LiftRow key={offer.neighbourhood} locale={locale} offer={offer} />
				))}
			</div>
		);
	};
}

/** One lift offer: where the homes back up, what the station costs, and its build button. */
function LiftRow(handle: Handle<{ locale: Locale; offer: NamedLiftOffer }>) {
	return () => {
		let { locale, offer } = handle.props;
		let { t } = locale;
		return (
			<form
				data-lift={offer.neighbourhood}
				data-place=""
				mix={css({
					display: "grid",
					gridTemplateColumns: "minmax(0, 1fr) auto",
					alignItems: "center",
					gap: "0.125rem 0.75rem",
					margin: "0",
					"& small": { color: "var(--hud-muted)", fontVariantNumeric: "tabular-nums" },
				})}
			>
				{offer.site === null ? null : (
					<>
						<input type="hidden" name="building" value="liftStation" />
						<input type="hidden" name="x" value={String(offer.site.x)} />
						<input type="hidden" name="y" value={String(offer.site.y)} />
					</>
				)}
				<span>
					{offer.name}
					<br />
					<small>
						{t("sewers.liftHomes", {
							homes: offer.homes,
							people: locale.integer(offer.people),
						})}
					</small>
					<br />
					<small>{t("sewers.liftCost", { cost: locale.money(toUnits(offer.cost)) })}</small>
				</span>
				<Button type="submit" size="sm" disabled={offer.site === null}>
					{t("sewers.buildLift")}
				</Button>
				{offer.site === null ? (
					<small data-lift-nosite mix={css({ gridColumn: "1 / -1", maxInlineSize: "22rem" })}>
						{t("sewers.liftNoSite")}
					</small>
				) : null}
			</form>
		);
	};
}

/** The works options cheapest over ten years first, the comparison the panel leads with. */
export function rankedWorks(offers: SewerOffers): WorksOption[] {
	return [...(offers.works ?? [])].sort((a, b) => a.tenYears - b.tenYears);
}

/**
 * Where the city could treat its sewage: each lagoon or plant on a site near the outfall or 1 and
 * 2 km away, with what building it costs, what it costs over ten years and a button that places it
 * with its sewer main, carried as `building`/`x`/`y`/`connect`; the cheapest over ten years leads.
 */
export function WorksOffersPanel(handle: Handle<{ locale: Locale; offers: SewerOffers }>) {
	return () => {
		let { locale, offers } = handle.props;
		let { t } = locale;
		return (
			<div
				data-works-offers
				mix={css({
					display: "grid",
					gap: "0.375rem",
					fontSize: "0.75rem",
					inlineSize: "max-content",
					maxInlineSize: "100%",
				})}
			>
				<span mix={css({ maxInlineSize: "22rem" })}>{t("sewers.worksWhy")}</span>
				{rankedWorks(offers).map((option, index) => (
					<WorksRow
						key={`${option.building}@${option.site.x},${option.site.y}`}
						locale={locale}
						option={option}
						cheapest={index === 0}
					/>
				))}
			</div>
		);
	};
}

/** One treatment option: what and where, its price and ten-year total, and its build button. */
function WorksRow(handle: Handle<{ locale: Locale; option: WorksOption; cheapest: boolean }>) {
	return () => {
		let { cheapest, locale, option } = handle.props;
		let { t } = locale;
		let money = (centavos: number) => locale.money(toUnits(centavos));
		return (
			<form
				data-works={option.building}
				data-place=""
				mix={css({
					display: "grid",
					gridTemplateColumns: "minmax(0, 1fr) auto",
					alignItems: "center",
					gap: "0.125rem 0.75rem",
					margin: "0",
					"& small": { color: "var(--hud-muted)", fontVariantNumeric: "tabular-nums" },
				})}
			>
				<input type="hidden" name="building" value={option.building} />
				<input type="hidden" name="x" value={String(option.site.x)} />
				<input type="hidden" name="y" value={String(option.site.y)} />
				<input type="hidden" name="connect" value="true" />
				<span>
					{buildingName(locale, option.building)}
					{cheapest ? (
						<strong data-works-cheapest mix={css({ marginInlineStart: "0.375rem" })}>
							{t("sewers.worksCheapest")}
						</strong>
					) : null}
					<br />
					<small>
						{t("sewers.worksWhere", {
							km: Math.round(option.distance / 100) / 10,
							capacity: locale.integer(option.capacity),
						})}
					</small>
					<br />
					<small data-works-price>
						{t("sewers.worksPrice", {
							cost: money(option.cost),
							tenYears: money(option.tenYears),
						})}
					</small>
					<br />
					<small>
						{t("sewers.worksParts", {
							construction: money(option.construction),
							land: money(option.land),
							main: money(option.main),
							monthly: money(option.monthly),
						})}
					</small>
				</span>
				<Button type="submit" size="sm" variant={cheapest ? "solid" : "outline"}>
					{t("sewers.buildLift")}
				</Button>
			</form>
		);
	};
}

/**
 * The offer to take up sanitation in a game that started without it: what changes and the year
 * the city is spared what it costs, with a button the page sends as `start-sanitation`.
 */
export function SanitationStart(handle: Handle<{ locale: Locale }>) {
	return () => {
		let { t } = handle.props.locale;
		return (
			<form
				data-sanitation-start
				mix={css({
					display: "grid",
					gap: "0.375rem",
					justifyItems: "start",
					margin: "0",
					fontSize: "0.75rem",
					maxInlineSize: "22rem",
				})}
			>
				<span>{t("sewers.startWhy")}</span>
				<Button type="submit" size="sm">
					{t("sewers.start")}
				</Button>
			</form>
		);
	};
}

/**
 * The line that comes first while the city has no outfall, with a button that picks the outfall
 * tool; the form carries `data-action="place-outfall"` so the page tells it from an offer.
 */
export function OutfallFirst(handle: Handle<{ locale: Locale }>) {
	return () => {
		let { t } = handle.props.locale;
		return (
			<form
				data-action="place-outfall"
				data-needs-outfall
				mix={css({ display: "grid", gap: "0.375rem", justifyItems: "start", margin: "0" })}
			>
				<span>{t("sewers.outfallFirst")}</span>
				<Button type="submit" size="sm">
					{t("sewers.placeOutfall")}
				</Button>
			</form>
		);
	};
}

/**
 * The sewer offers as forms the page submits with `neighbourhood` (empty for the whole city).
 * Before the city has an outfall the offers stay listed but disabled under the outfall line;
 * an offer no road joins to the sewers says so and is disabled too.
 */
export function SewerOffersPanel(
	handle: Handle<{
		locale: Locale;
		offers: SewerOffers;
		names: Readonly<Record<string, { name: string }>>;
	}>,
) {
	return () => {
		let { locale, names, offers } = handle.props;
		let { t } = locale;
		if (offers.city.length === 0) {
			return (
				<p data-sewer-offers mix={css({ margin: "0", fontSize: "0.75rem" })}>
					{t("sewers.allSewered")}
				</p>
			);
		}
		return (
			<div
				data-sewer-offers
				mix={css({
					display: "grid",
					gap: "0.375rem",
					fontSize: "0.75rem",
					inlineSize: "max-content",
					maxInlineSize: "100%",
				})}
			>
				<strong>{t("sewers.title")}</strong>
				{offers.outfall ? null : <OutfallFirst locale={locale} />}
				{namedOffers(offers, names).map((offer) => (
					<OfferRow
						key={offer.neighbourhood}
						locale={locale}
						offer={offer}
						neighbourhood={offer.neighbourhood}
						name={offer.name}
						outfall={offers.outfall}
					/>
				))}
				<OfferRow
					locale={locale}
					offer={offers.city}
					neighbourhood=""
					name={t("sewers.city")}
					outfall={offers.outfall}
					primary
				/>
			</div>
		);
	};
}

/**
 * One offer: its name, length and price, the lots waiting for it, and its button, disabled
 * while the city has no outfall or while no road joins these streets to the sewers.
 */
function OfferRow(
	handle: Handle<{
		locale: Locale;
		offer: SewerOffer;
		neighbourhood: string;
		name: string;
		outfall: boolean;
		primary?: boolean;
	}>,
) {
	return () => {
		let { locale, name, neighbourhood, offer, outfall, primary } = handle.props;
		let { t } = locale;
		let usable = outfall && offer.joined;
		return (
			<form
				data-sewer-offer={neighbourhood}
				mix={css({
					display: "grid",
					gridTemplateColumns: "minmax(0, 1fr) auto",
					alignItems: "center",
					gap: "0.125rem 0.75rem",
					margin: "0",
					"& small": { color: "var(--hud-muted)", fontVariantNumeric: "tabular-nums" },
				})}
			>
				<input type="hidden" name="neighbourhood" value={neighbourhood} />
				<span>
					{name}
					<br />
					<small>
						{t("sewers.offer", {
							km: offer.length / 1000,
							cost: locale.money(toUnits(offer.cost)),
						})}
					</small>
					{offer.waiting > 0 ? (
						<>
							<br />
							<small data-sewer-waiting>{t("sewers.waiting", { count: offer.waiting })}</small>
						</>
					) : null}
					{offer.below === undefined ? null : (
						<>
							<br />
							<small data-sewer-below>{t("sewers.below", { count: offer.below })}</small>
						</>
					)}
				</span>
				<Button
					type="submit"
					size="sm"
					variant={primary === true ? "solid" : "outline"}
					disabled={!usable}
				>
					{t("sewers.lay")}
				</Button>
				{outfall && !offer.joined ? (
					<small data-sewer-unjoined mix={css({ gridColumn: "1 / -1", maxInlineSize: "22rem" })}>
						{t("sewers.unjoined")}
					</small>
				) : null}
			</form>
		);
	};
}
