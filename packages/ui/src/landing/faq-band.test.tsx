/**
 * Covers {@link FaqBand} header and two-column accordion layout.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "@remix-run/component/server";
import { describe, expect, test } from "vitest";

import { Accordion } from "../components/accordion.js";

import { FaqBand } from "./faq-band.js";
import { LandingHeader } from "./landing-header.js";

describe("FaqBand", () => {
	test("renders title and two accordion columns", async () => {
		let html = await renderToString(
			<FaqBand columns={2}>
				<LandingHeader>
					<LandingHeader.Title>Questions</LandingHeader.Title>
				</LandingHeader>
				<FaqBand.Questions>
					<Accordion>
						<Accordion.Item>
							<Accordion.Trigger>One?</Accordion.Trigger>
							<Accordion.Content>Answer one.</Accordion.Content>
						</Accordion.Item>
					</Accordion>
					<Accordion>
						<Accordion.Item>
							<Accordion.Trigger>Two?</Accordion.Trigger>
							<Accordion.Content>Answer two.</Accordion.Content>
						</Accordion.Item>
					</Accordion>
				</FaqBand.Questions>
			</FaqBand>,
		);

		expect(html).toContain("Questions");
		expect(html).toContain("One?");
		expect(html).toContain("Two?");
		expect(html).toContain('data-columns="2"');
		expect(html).toContain("container: ui-landing-faq / inline-size");
		expect(html).toContain("@container ui-landing-faq (min-width:");
		expect(html).toMatch(/data-columns="2"[^>]*>\s*<div\b/);
	});

	test("draws its questions alone in one column", async () => {
		let html = await renderToString(
			<FaqBand.Questions>
				<div>Questions</div>
			</FaqBand.Questions>,
		);

		expect(html).toContain('data-columns="1"');
		expect(html).toContain('data-slot="faq-band-questions"');
	});
});
