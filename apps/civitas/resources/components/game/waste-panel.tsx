/**
 * Who collects the city's waste, in the services menu: what the region charges against what the
 * city's own service would cost, the regional agreement with a way to end it, and a way to start
 * collecting or ask the region back. Ending it asks first when the city's trucks fall short.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { iife } from "@sdxc/iife";
import { Button } from "@sdxc/ui";
import { css } from "remix/component";

import type { AgreementOf } from "~/app/services/simulation/agreements";
import type { WasteReport } from "~/app/services/simulation/waste";

import type { Locale } from "./language";
import type { WorldView } from "./view";

/**
 * The player's regional waste agreement while it binds, proposed or active, or null once it has
 * ended or before the city asked for one.
 */
export function wasteAgreement(
	view: Pick<WorldView, "agreements" | "player">,
): AgreementOf<"waste-collection"> | null {
	for (let agreement of Object.values(view.agreements)) {
		if (agreement.kind !== "waste-collection" || agreement.terms.client !== view.player) continue;
		if (agreement.status === "active" || agreement.status === "proposed") return agreement;
	}
	return null;
}

/**
 * Whether the city has started collecting its waste: the setting a game starts with, or, after
 * `start-waste-collection` in an older save, the regional agreement or daily report it brings.
 */
export function wasteCollected(
	view: Pick<WorldView, "agreements" | "player" | "settings" | "diagnostics">,
): boolean {
	if (view.settings.waste === "collected" || view.diagnostics.waste != null) return true;
	return Object.values(view.agreements).some(
		(agreement) => agreement.kind === "waste-collection" && agreement.terms.client === view.player,
	);
}

/**
 * The tonnes a day the city's trucks would leave behind without the region, or 0 when they can
 * carry it all to a site with room; a city with no room anywhere leaves everything it makes.
 */
export function wasteShortfall(report: WasteReport): number {
	let room = report.sites.some((site) => site.fill < 1);
	if (!room) return report.made;
	return Math.max(0, report.made - report.capacity);
}

/**
 * The waste panel for the city's collection. `collected` false is a game that has never
 * collected; a report without the regional service is one whose agreement has ended.
 */
export function WastePanel(
	handle: Handle<{
		locale: Locale;
		collected: boolean;
		report: WasteReport | null;
		agreement: AgreementOf<"waste-collection"> | null;
		provider: string;
	}>,
) {
	return () => {
		let { agreement, collected, locale, provider, report } = handle.props;
		let { t } = locale;
		let line = css({ margin: "0", fontSize: "0.75rem", lineHeight: "1.35" });
		let muted = css({ margin: "0", fontSize: "0.6875rem", color: "var(--hud-muted)" });
		if (!collected) {
			return (
				<form data-waste-panel data-action="start" mix={css({ display: "grid", gap: "0.375rem" })}>
					<Button type="submit" size="sm" name="waste" value="start">
						{t("waste.start")}
					</Button>
					<p mix={muted}>{t("waste.startGrace")}</p>
				</form>
			);
		}
		return (
			<div data-waste-panel mix={css({ display: "grid", gap: "0.5rem" })}>
				{report === null ? null : (
					<p data-waste-quote mix={line}>
						<WasteQuoteLine locale={locale} report={report} regional={agreement !== null} />
					</p>
				)}
				{agreement === null ? (
					<form data-action="ask-back" mix={css({ display: "grid", gap: "0.375rem" })}>
						<p mix={muted}>{t("waste.ended")}</p>
						<Button type="submit" size="sm" variant="outline" name="waste" value="ask-back">
							{t("waste.askBack")}
						</Button>
					</form>
				) : (
					<AgreementRow
						locale={locale}
						agreement={agreement}
						provider={provider}
						shortfall={report === null ? null : wasteShortfall(report)}
					/>
				)}
			</div>
		);
	};
}

/**
 * The month's price of the city's waste: the region's beside the city's own service while the
 * agreement binds, the city's own alone after it ends. A city whose catalog lacks a running
 * cost for some waste building has no own price, and the line names the region's alone.
 */
function WasteQuoteLine(
	handle: Handle<{ locale: Locale; report: WasteReport; regional: boolean }>,
) {
	return () => {
		let { locale, regional, report } = handle.props;
		let { own } = report.quote;
		let priced = Number.isFinite(own);
		let region = locale.money(report.quote.regional);
		if (!regional) return priced ? locale.t("waste.ownCost", { own: locale.money(own) }) : null;
		if (!priced) return locale.t("waste.regionalCost", { regional: region });
		return locale.t("waste.quote", { regional: region, own: locale.money(own) });
	};
}

/**
 * The regional agreement with its terms and a way to end it: at once when the city's trucks
 * cover the city, behind a confirmation naming what goes uncollected when they fall short, and
 * once the first day's report has told which (`shortfall` null before it).
 */
function AgreementRow(
	handle: Handle<{
		locale: Locale;
		agreement: AgreementOf<"waste-collection">;
		provider: string;
		shortfall: number | null;
	}>,
) {
	return () => {
		let { agreement, locale, provider, shortfall } = handle.props;
		let { t } = locale;
		let end = (
			<Button type="submit" size="sm" variant="outline" name="waste" value="end">
				{t("waste.end")}
			</Button>
		);
		return (
			<form
				data-action="end"
				data-agreement={agreement.id}
				mix={css({ display: "grid", gap: "0.375rem", fontSize: "0.75rem" })}
			>
				<input type="hidden" name="agreement" value={agreement.id} />
				<strong>{t("waste.agreement")}</strong>
				<span mix={css({ color: "var(--hud-muted)" })}>
					{t("waste.terms", {
						provider,
						price: locale.money(agreement.terms.pricePerTonne),
					})}
				</span>
				{iife(() => {
					if (shortfall === null) return null;
					if (shortfall === 0) return end;
					return (
						<details data-waste-confirm>
							<summary mix={css({ cursor: "pointer", fontWeight: "700" })}>
								{t("waste.end")}
							</summary>
							<p data-waste-shortfall mix={css({ margin: "0.375rem 0", color: "#b3261e" })}>
								{t("waste.shortfall", { tonnes: Math.ceil(shortfall) })}
							</p>
							<Button type="submit" size="sm" color="danger" name="waste" value="end">
								{t("waste.endAnyway")}
							</Button>
						</details>
					);
				})}
			</form>
		);
	};
}
