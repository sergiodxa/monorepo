/**
 * Covers {@link PricingBand} markup: plan cards, the featured flag, the price and period,
 * the checked feature list, the plan headings one level under the band title, and parts
 * rendered alone with the context defaults.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "@remix-run/component/server";
import { describe, expect, test } from "vitest";

import { CheckList, CheckRow } from "./check-row.js";
import { LandingHeader } from "./landing-header.js";
import { PricingBand } from "./pricing-band.js";

describe("PricingBand", () => {
	test("renders every plan with its price, period, features and action", async () => {
		let html = await renderToString(
			<PricingBand columns={2}>
				<LandingHeader>
					<LandingHeader.Title>Pricing</LandingHeader.Title>
				</LandingHeader>
				<PricingBand.Plans>
					<PricingBand.Plan>
						<PricingBand.PlanHeader>
							<PricingBand.Name>Hobby</PricingBand.Name>
						</PricingBand.PlanHeader>
						<PricingBand.Price>$0</PricingBand.Price>
						<PricingBand.Description>For side projects</PricingBand.Description>
						<CheckList>
							<CheckRow>Five monitors</CheckRow>
						</CheckList>
						<PricingBand.Action>
							<a href="/signup">Start free</a>
						</PricingBand.Action>
					</PricingBand.Plan>
					<PricingBand.Plan featured>
						<PricingBand.PlanHeader>
							<PricingBand.Name>Team</PricingBand.Name>
							<span>Most popular</span>
						</PricingBand.PlanHeader>
						<PricingBand.Price>
							$29<PricingBand.Period>/month</PricingBand.Period>
						</PricingBand.Price>
						<PricingBand.Action>
							<a href="/signup?plan=team">Start trial</a>
						</PricingBand.Action>
					</PricingBand.Plan>
				</PricingBand.Plans>
			</PricingBand>,
		);

		expect(html).toContain('data-columns="2"');
		expect(html.match(/data-slot="pricing-plan"/g)).toHaveLength(2);
		expect(html).toContain("/month");
		expect(html).toContain("Most popular");
		expect(html).toContain('data-slot="check-list"');
		expect(html).toContain("Five monitors");
		expect(html).toContain('href="/signup?plan=team"');
		expect(html).toMatch(/<h2[^>]*>Pricing<\/h2>/);
		expect(html).toMatch(/<h3[^>]*data-slot="pricing-plan-name"[^>]*>Hobby<\/h3>/);
	});

	test("marks only the featured plan", async () => {
		let html = await renderToString(
			<PricingBand>
				<PricingBand.Plans>
					<PricingBand.Plan>
						<PricingBand.Name>Hobby</PricingBand.Name>
					</PricingBand.Plan>
					<PricingBand.Plan featured>
						<PricingBand.Name>Team</PricingBand.Name>
					</PricingBand.Plan>
				</PricingBand.Plans>
			</PricingBand>,
		);

		expect(html.match(/data-featured="true"/g)).toHaveLength(1);
		expect(html).toMatch(/data-featured="true"[^>]*>[\s\S]*?Team/);
		expect(html).toContain("@container ui-landing-pricing (min-width:");
	});

	test("draws only the parts a plan is given", async () => {
		let html = await renderToString(
			<PricingBand>
				<PricingBand.Plans>
					<PricingBand.Plan>
						<PricingBand.Price>Custom</PricingBand.Price>
					</PricingBand.Plan>
				</PricingBand.Plans>
			</PricingBand>,
		);

		expect(html).not.toContain('data-slot="check-list"');
		expect(html).not.toContain('data-slot="pricing-plan-period"');
		expect(html).not.toContain('data-slot="pricing-plan-action"');
		expect(html).not.toContain("data-featured");
		expect(html).not.toContain("<header");
	});

	test("a plan grid alone falls back to three columns", async () => {
		let html = await renderToString(
			<PricingBand.Plans>
				<PricingBand.Plan>
					<PricingBand.Name>Solo</PricingBand.Name>
				</PricingBand.Plan>
			</PricingBand.Plans>,
		);

		expect(html).toContain('data-columns="3"');
		expect(html).toContain("Solo");
	});
});
