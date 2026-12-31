/**
 * What the same setup costs on both sides. Our prices come from the pricing model, so the table
 * follows it; the other product's stay as quoted.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { mbs } from "@sdxc/u/size";
import { font, text, textAlign, weight } from "@sdxc/u/typography";
import { viewReveal } from "@sdxc/ui/animations";
import { Table } from "@sdxc/ui/app";
import { LandingHeader, LandingSection } from "@sdxc/ui/landing";

import type { MarketingContent } from "~/resources/content/marketing";

import { monthlyCostForUsage } from "~/config/pricing";

/** Formats a monthly USD price in `locale`, keeping cents only when there are any. */
function formatMonthlyUsd(locale: string, amount: number): string {
	return amount.toLocaleString(locale, {
		style: "currency",
		currency: "USD",
		minimumFractionDigits: 0,
		maximumFractionDigits: 2,
	});
}

/**
 * What we charge for a cost-comparison row: computed from `config/pricing.ts`
 * using the row's own `usage`, so every table tracks the live pricing model.
 * Falls back to the row's authored `ourCost` for seat-priced scenarios.
 */
function ourCostFor(row: MarketingContent.PricingScenario, locale: string): string {
	if (row.usage) return `${formatMonthlyUsd(locale, monthlyCostForUsage(row.usage).totalUsd)}/mo`;
	return row.ourCost ?? "—";
}

/**
 * What the row wins on: the yearly difference when the competitor's price is one
 * subtractable number and we come out cheaper, otherwise the row's own note. Never
 * both — a row claiming a saving and a qualitative win at once reads as padding.
 */
function savingsFor(row: MarketingContent.PricingScenario, locale: string, t: Translate): string {
	if (row.usage && row.theirCostUsd !== undefined) {
		let yearly = (row.theirCostUsd - monthlyCostForUsage(row.usage).totalUsd) * 12;
		if (yearly > 0) {
			return t("landing.comparison.pricing.savingsPerYear", {
				amount: formatMonthlyUsd(locale, Math.round(yearly)),
			});
		}
	}

	return row.savingsNote ?? "";
}

namespace ComparisonCosts {
	export interface Props {
		competitor: string;
		scenarios: MarketingContent.PricingScenario[];
		t: Translate;
		locale: string;
	}
}

/** Renders a row per setup with what it saves, anchored at `#pricing`. */
export default function ComparisonCosts(handle: Handle<ComparisonCosts.Props>) {
	return () => {
		let { competitor, locale, scenarios, t } = handle.props;

		return (
			<LandingSection id="pricing" mix={[viewReveal()]}>
				<LandingHeader layout="center">
					<LandingHeader.Eyebrow>{t("landing.comparison.pricing.badge")}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t("landing.comparison.pricing.title")}</LandingHeader.Title>
					<LandingHeader.Description>
						{t("landing.comparison.pricing.description")}
					</LandingHeader.Description>
				</LandingHeader>

				<Table.Container>
					<Table aria-label={t("landing.comparison.pricing.tableLabel", { competitor })}>
						<Table.Header>
							<Table.Row>
								<Table.Column>{t("landing.comparison.pricing.scenarioHeader")}</Table.Column>
								<Table.Column>{competitor}</Table.Column>
								<Table.Column>{t("landing.comparison.tableProductHeader")}</Table.Column>
								<Table.Column>{t("landing.comparison.pricing.savingsHeader")}</Table.Column>
							</Table.Row>
						</Table.Header>
						<Table.Body>
							{scenarios.map((row) => (
								<Table.Row key={row.scenario}>
									<Table.Cell mix={[weight(500), fg("neutral.emphasis")]}>
										{row.scenario}
									</Table.Cell>
									<Table.Cell mix={[font("mono"), text("sm"), fg("neutral")]}>
										{row.theirCost}
									</Table.Cell>
									<Table.Cell mix={[font("mono"), text("sm"), weight(600), fg("brand")]}>
										{ourCostFor(row, locale)}
									</Table.Cell>
									<Table.Cell mix={[font("mono"), text("sm"), weight(600), fg("success")]}>
										{savingsFor(row, locale, t)}
									</Table.Cell>
								</Table.Row>
							))}
						</Table.Body>
					</Table>
				</Table.Container>

				<p mix={[mbs(6), textAlign("center"), text("sm"), fg("neutral.muted")]}>
					{t("landing.comparison.pricing.footnote", { competitor })}
				</p>
			</LandingSection>
		);
	};
}
