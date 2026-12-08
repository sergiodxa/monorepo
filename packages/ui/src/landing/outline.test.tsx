/**
 * Guards the heading outline a composed landing page produces: one `<h1>` from the hero,
 * a `<h2>` per band and a `<h3>` per card, whether a page wraps its bands in a
 * `HeadingScope` or not.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";

import { renderToString } from "@remix-run/component/server";
import { describe, expect, test } from "vitest";

import { HeadingScope } from "../components/heading-scope.js";

import { Bento } from "./bento.js";
import { ClosingCta } from "./closing-cta.js";
import { FaqBand } from "./faq-band.js";
import { FeatureBand } from "./feature-band.js";
import { Feature } from "./feature.js";
import { LandingHeader } from "./landing-header.js";
import { LandingHero } from "./landing-hero.js";
import { LandingSection } from "./landing-section.js";
import { PricingBand } from "./pricing-band.js";
import { StepList } from "./step-list.js";

/**
 * Every heading in `html`, in document order, as `"h2:Title"`, so a failure prints the
 * outline a reader would hear.
 */
async function outline(node: RemixNode) {
	let html = await renderToString(node);
	let headings = [...html.matchAll(/<h([1-6])\b[^>]*>(.*?)<\/h\1>/g)];

	return headings.map(([, level, inner]) => `h${level}:${(inner ?? "").replace(/<[^>]+>/g, "")}`);
}

/** The page every documented landing component composes into, with no scope placed by hand. */
function page() {
	return (
		<>
			<LandingHero>
				<LandingHero.Header>
					<LandingHeader.Title>Hero</LandingHeader.Title>
				</LandingHero.Header>
			</LandingHero>
			<FeatureBand layout="grid" columns={2}>
				<LandingHeader>
					<LandingHeader.Title>Features</LandingHeader.Title>
				</LandingHeader>
				<FeatureBand.Body>
					<Feature>
						<Feature.Title>Cell</Feature.Title>
					</Feature>
				</FeatureBand.Body>
			</FeatureBand>
			<LandingSection>
				<LandingHeader>
					<LandingHeader.Title>Platform</LandingHeader.Title>
				</LandingHeader>
				<Bento>
					<Bento.Cell>
						<Bento.Title>Bento cell</Bento.Title>
					</Bento.Cell>
				</Bento>
			</LandingSection>
			<LandingSection>
				<LandingHeader>
					<LandingHeader.Title>Steps</LandingHeader.Title>
				</LandingHeader>
				<StepList>
					<StepList.Item>
						<StepList.Title>Step</StepList.Title>
						<StepList.Body>Body</StepList.Body>
					</StepList.Item>
				</StepList>
			</LandingSection>
			<FeatureBand layout="steps">
				<LandingHeader>
					<LandingHeader.Title>How</LandingHeader.Title>
				</LandingHeader>
				<FeatureBand.Body>
					<StepList.Item>
						<StepList.Title>Band step</StepList.Title>
						<StepList.Body>Body</StepList.Body>
					</StepList.Item>
				</FeatureBand.Body>
			</FeatureBand>
			<PricingBand>
				<LandingHeader>
					<LandingHeader.Title>Pricing</LandingHeader.Title>
				</LandingHeader>
				<PricingBand.Plans>
					<PricingBand.Plan>
						<PricingBand.Name>Team</PricingBand.Name>
					</PricingBand.Plan>
				</PricingBand.Plans>
			</PricingBand>
			<FaqBand>
				<LandingHeader>
					<LandingHeader.Title>FAQ</LandingHeader.Title>
				</LandingHeader>
				<FaqBand.Questions>
					<div />
				</FaqBand.Questions>
			</FaqBand>
			<ClosingCta>
				<LandingHeader layout="center">
					<LandingHeader.Title>Start</LandingHeader.Title>
				</LandingHeader>
			</ClosingCta>
		</>
	);
}

/** The outline {@link page} must produce. */
const EXPECTED = [
	"h1:Hero",
	"h2:Features",
	"h3:Cell",
	"h2:Platform",
	"h3:Bento cell",
	"h2:Steps",
	"h3:Step",
	"h2:How",
	"h3:Band step",
	"h2:Pricing",
	"h3:Team",
	"h2:FAQ",
	"h2:Start",
];

describe("landing heading outline", () => {
	test("a bare page gets one h1 from the hero, h2 bands and h3 cards", async () => {
		expect(await outline(page())).toEqual(EXPECTED);
	});

	test("one page-level HeadingScope leaves the outline unchanged", async () => {
		expect(await outline(<HeadingScope>{page()}</HeadingScope>)).toEqual(EXPECTED);
	});

	test("a page nested under an ambient level shifts every heading by that level", async () => {
		let headings = await outline(
			<HeadingScope level={2}>
				<LandingHero>
					<LandingHero.Header>
						<LandingHeader.Title>Hero</LandingHeader.Title>
					</LandingHero.Header>
				</LandingHero>
				<LandingSection>
					<LandingHeader>
						<LandingHeader.Title>Band</LandingHeader.Title>
					</LandingHeader>
				</LandingSection>
			</HeadingScope>,
		);

		expect(headings).toEqual(["h2:Hero", "h3:Band"]);
	});

	test("a band nested in a band titles one level under it", async () => {
		let headings = await outline(
			<LandingSection>
				<LandingHeader>
					<LandingHeader.Title>Outer</LandingHeader.Title>
				</LandingHeader>
				<LandingSection>
					<LandingHeader>
						<LandingHeader.Title>Inner</LandingHeader.Title>
					</LandingHeader>
				</LandingSection>
			</LandingSection>,
		);

		expect(headings).toEqual(["h2:Outer", "h3:Inner"]);
	});

	test("an explicit level wins on the hero and on a band", async () => {
		let headings = await outline(
			<>
				<LandingHero level={2}>
					<LandingHero.Header>
						<LandingHeader.Title>Hero</LandingHeader.Title>
					</LandingHero.Header>
				</LandingHero>
				<LandingSection level={4}>
					<LandingHeader>
						<LandingHeader.Title>Band</LandingHeader.Title>
					</LandingHeader>
				</LandingSection>
			</>,
		);

		expect(headings).toEqual(["h2:Hero", "h4:Band"]);
	});
});
