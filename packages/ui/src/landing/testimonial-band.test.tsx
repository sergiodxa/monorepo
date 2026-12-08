/**
 * Covers {@link TestimonialBand} markup: each quote is a figure pairing a blockquote with a
 * figcaption, the quote grid carries the requested column count, and parts render alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "@remix-run/component/server";
import { describe, expect, test } from "vitest";

import { LandingHeader } from "./landing-header.js";
import { TestimonialBand } from "./testimonial-band.js";

describe("TestimonialBand", () => {
	test("renders each quote as a figure with a blockquote and a figcaption", async () => {
		let html = await renderToString(
			<TestimonialBand columns={2}>
				<LandingHeader>
					<LandingHeader.Title>Loved by on-call teams</LandingHeader.Title>
				</LandingHeader>
				<TestimonialBand.Quotes>
					<TestimonialBand.Quote>
						<TestimonialBand.Text>
							We caught the outage <strong>before our customers did</strong>.
						</TestimonialBand.Text>
						<TestimonialBand.Caption>
							<TestimonialBand.Avatar>AR</TestimonialBand.Avatar>
							<TestimonialBand.Name>Ana Ruiz</TestimonialBand.Name>
							<TestimonialBand.JobTitle>SRE, Lumen</TestimonialBand.JobTitle>
						</TestimonialBand.Caption>
					</TestimonialBand.Quote>
					<TestimonialBand.Quote>
						<TestimonialBand.Text>Setup took five minutes.</TestimonialBand.Text>
						<TestimonialBand.Caption>
							<TestimonialBand.Name>Tom Hale</TestimonialBand.Name>
						</TestimonialBand.Caption>
					</TestimonialBand.Quote>
				</TestimonialBand.Quotes>
			</TestimonialBand>,
		);

		expect(html).toContain('data-columns="2"');
		expect(html.match(/<figure\b/g)).toHaveLength(2);
		expect(html.match(/<blockquote\b/g)).toHaveLength(2);
		expect(html).toMatch(/<figcaption\b[^>]*>[\s\S]*?Ana Ruiz[\s\S]*?SRE, Lumen/);
		expect(html).toContain("<strong>before our customers did</strong>");
		expect(html).toContain("flex-grow: 1");
		expect(html).toContain("@container ui-landing-testimonials (width >= 48rem)");
		expect(html.match(/data-slot="testimonial-avatar"/g)).toHaveLength(1);
	});

	test("a quote list alone falls back to a three-column grid", async () => {
		let html = await renderToString(
			<TestimonialBand.Quotes>
				<TestimonialBand.Quote>
					<TestimonialBand.Text>Quote</TestimonialBand.Text>
				</TestimonialBand.Quote>
			</TestimonialBand.Quotes>,
		);

		expect(html).toContain('data-columns="3"');
		expect(html).toContain('data-layout="grid"');
		expect(html).not.toContain('role="region"');
	});

	test("a carousel names its scroll region, and the caller can rename it", async () => {
		let named = await renderToString(
			<TestimonialBand layout="carousel">
				<TestimonialBand.Quotes />
			</TestimonialBand>,
		);
		let renamed = await renderToString(
			<TestimonialBand layout="carousel">
				<TestimonialBand.Quotes aria-label="Reviews" />
			</TestimonialBand>,
		);

		expect(named).toContain('aria-label="Testimonials"');
		expect(renamed).toContain('aria-label="Reviews"');
	});

	test("draws only the card parts it is given", async () => {
		let html = await renderToString(
			<TestimonialBand.Quote>
				<TestimonialBand.Text>Quote</TestimonialBand.Text>
			</TestimonialBand.Quote>,
		);

		expect(html).toContain('data-variant="card"');
		expect(html).not.toContain("<figcaption");
		expect(html).not.toContain('data-slot="testimonial-link"');
		expect(html).not.toContain('data-slot="testimonial-logo"');
	});
});
