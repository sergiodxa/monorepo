/**
 * Covers {@link LandingHero} rendering title, CTAs, and media placement slots.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "@remix-run/component/server";
import { describe, expect, test } from "vitest";

import { Button } from "../components/button.js";

import { LandingHeader } from "./landing-header.js";
import { LandingHero } from "./landing-hero.js";

describe("LandingHero", () => {
	test("renders display title, lead, actions, and end media", async () => {
		let html = await renderToString(
			<LandingHero layout="split">
				<LandingHero.Header>
					<LandingHeader.Title>Ship faster</LandingHeader.Title>
					<LandingHeader.Description>
						Assemble landings from shared patterns.
					</LandingHeader.Description>
					<LandingHeader.Actions>
						<Button size="lg">Start</Button>
					</LandingHeader.Actions>
				</LandingHero.Header>
				<LandingHero.Media>
					<img src="/shot.png" alt="Product" />
				</LandingHero.Media>
			</LandingHero>,
		);

		expect(html).toContain("Ship faster");
		expect(html).toContain("Assemble landings");
		expect(html).toContain("Start");
		expect(html).toContain('data-slot="landing-hero-media"');
		expect(html).toContain('data-layout="split"');
		expect(html).toContain('data-size="display"');
	});

	test("places media below the copy by default, with the note and proof under the actions", async () => {
		let html = await renderToString(
			<LandingHero>
				<LandingHero.Header layout="center">
					<LandingHeader.Title>Centered</LandingHeader.Title>
					<LandingHeader.Note>No card required</LandingHeader.Note>
					<LandingHeader.Proof>
						<span>Trusted</span>
					</LandingHeader.Proof>
				</LandingHero.Header>
				<LandingHero.Media>
					<div>Shot</div>
				</LandingHero.Media>
			</LandingHero>,
		);

		expect(html).toContain('data-slot="landing-hero-note"');
		expect(html).toContain('data-slot="landing-hero-proof"');

		expect(html).toContain("Centered");
		expect(html).toContain("Shot");
		expect(html).not.toContain('data-slot="split"');
	});

	test("draws the eyebrow as a quiet pill, linked with an arrow when given an href", async () => {
		let html = await renderToString(
			<LandingHero>
				<LandingHero.Header>
					<LandingHeader.Eyebrow href="/blog/status">Status pages are here</LandingHeader.Eyebrow>
					<LandingHeader.Title>Title</LandingHeader.Title>
				</LandingHero.Header>
			</LandingHero>,
		);

		expect(html).toMatch(/<a[^>]*href="\/blog\/status"[^>]*data-variant="quiet"/);
		expect(html).toContain('data-slot="eyebrow-arrow"');
	});

	test("draws its media and below hook alone with the stack defaults", async () => {
		let media = await renderToString(
			<LandingHero.Media>
				<img src="/shot.png" alt="" />
			</LandingHero.Media>,
		);
		let below = await renderToString(<LandingHero.Below>Hook</LandingHero.Below>);

		expect(media).toContain('data-variant="framed"');
		expect(media).toContain("clamp(3rem, 2.55rem + 1.94cqi, 4rem)");
		expect(below).toContain('data-slot="landing-hero-below"');
	});

	test("lays out a header alone, and fades a background media behind it", async () => {
		let alone = await renderToString(
			<LandingHero>
				<LandingHero.Header>
					<LandingHeader.Title>Only copy</LandingHeader.Title>
				</LandingHero.Header>
			</LandingHero>,
		);
		let background = await renderToString(
			<LandingHero>
				<LandingHero.Header>
					<LandingHeader.Title>Over a photo</LandingHeader.Title>
				</LandingHero.Header>
				<LandingHero.Media variant="background">
					<LandingHero.Backdrop>Rings</LandingHero.Backdrop>
					<img src="/bg.jpg" alt="" />
				</LandingHero.Media>
			</LandingHero>,
		);

		expect(alone).not.toContain('data-slot="landing-hero-media"');
		expect(alone).toContain("<h1");
		expect(background).toContain('data-variant="background"');
		expect(background).toContain("opacity:");
	});
});
