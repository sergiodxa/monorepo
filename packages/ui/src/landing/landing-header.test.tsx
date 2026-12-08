/**
 * Covers {@link LandingHeader} eyebrow variants, chapter title sizing, and
 * centered alignment so section openers keep the landing type contract.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "@remix-run/component/server";
import { describe, expect, test } from "vitest";

import { LandingHeader } from "./landing-header.js";

describe("LandingHeader", () => {
	test("renders a chapter title and optional lead", async () => {
		let html = await renderToString(
			<LandingHeader>
				<LandingHeader.Title>Ship with shared measure</LandingHeader.Title>
				<LandingHeader.Description>Support copy for the claim.</LandingHeader.Description>
			</LandingHeader>,
		);

		expect(html).toContain("Ship with shared measure");
		expect(html).toContain("Support copy for the claim.");
		expect(html).toContain('data-size="chapter"');
		expect(html).toContain("var(--ui-landing-chapter-size");
		expect(html).toContain("var(--ui-landing-lead-size");
	});

	test("applies eyebrow variants through data-variant", async () => {
		let pill = await renderToString(
			<LandingHeader>
				<LandingHeader.Eyebrow variant="pill">New</LandingHeader.Eyebrow>
				<LandingHeader.Title>Title</LandingHeader.Title>
			</LandingHeader>,
		);
		let mono = await renderToString(
			<LandingHeader>
				<LandingHeader.Eyebrow variant="mono">Section</LandingHeader.Eyebrow>
				<LandingHeader.Title>Title</LandingHeader.Title>
			</LandingHeader>,
		);
		let numbered = await renderToString(
			<LandingHeader>
				<LandingHeader.Eyebrow variant="numbered" index="01">
					Features
				</LandingHeader.Eyebrow>
				<LandingHeader.Title>Title</LandingHeader.Title>
			</LandingHeader>,
		);
		let fallback = await renderToString(
			<LandingHeader>
				<LandingHeader.Eyebrow>Section</LandingHeader.Eyebrow>
				<LandingHeader.Title>Title</LandingHeader.Title>
			</LandingHeader>,
		);

		expect(pill).toContain('data-variant="pill"');
		expect(mono).toContain('data-variant="mono"');
		expect(numbered).toContain('data-variant="numbered"');
		expect(numbered).toContain('data-slot="eyebrow-index"');
		expect(fallback).toContain('data-variant="mono"');
		expect(mono).toContain("text-transform: var(--ui-landing-eyebrow-transform, uppercase)");
	});

	test("centers the stack in the center layout", async () => {
		let html = await renderToString(
			<LandingHeader layout="center">
				<LandingHeader.Title>Centered</LandingHeader.Title>
				<LandingHeader.Description>Lead</LandingHeader.Description>
			</LandingHeader>,
		);

		expect(html).toContain('data-layout="center"');
		expect(html).toContain("text-align: center");
	});

	test("draws each part alone with the chapter defaults", async () => {
		let eyebrow = await renderToString(<LandingHeader.Eyebrow>Alone</LandingHeader.Eyebrow>);
		let title = await renderToString(<LandingHeader.Title>Alone</LandingHeader.Title>);
		let lead = await renderToString(<LandingHeader.Description>Alone</LandingHeader.Description>);

		expect(eyebrow).toContain('data-variant="mono"');
		expect(title).toContain('data-size="chapter"');
		expect(lead).toContain('data-slot="landing-header-description"');
	});

	test("renders only the parts it is given, with no wrapper for a missing one", async () => {
		let html = await renderToString(
			<LandingHeader>
				<LandingHeader.Title>Only a title</LandingHeader.Title>
			</LandingHeader>,
		);

		expect(html).toContain("Only a title");
		expect(html).not.toContain('data-landing-header-part="eyebrow"');
		expect(html).not.toContain('data-landing-header-part="description"');
		expect(html).not.toContain('data-slot="landing-header-action"');
	});

	test("draws a display header with the quiet eyebrow, hero lead and phone-stacked actions", async () => {
		let html = await renderToString(
			<LandingHeader size="display">
				<LandingHeader.Eyebrow>News</LandingHeader.Eyebrow>
				<LandingHeader.Title>Big</LandingHeader.Title>
				<LandingHeader.Actions>
					<a href="/start">Start</a>
				</LandingHeader.Actions>
				<LandingHeader.Note>No card</LandingHeader.Note>
			</LandingHeader>,
		);

		expect(html).toContain('data-variant="quiet"');
		expect(html).toContain('data-size="display"');
		expect(html).toContain('data-stack="phone"');
		expect(html).toContain('data-slot="landing-hero-note"');
	});

	test("sets a subtitle inside the title and an action beside the copy", async () => {
		let html = await renderToString(
			<LandingHeader>
				<LandingHeader.Title tone="statement">
					<strong>Fast.</strong> Everywhere.
					<LandingHeader.Subtitle>Under a second.</LandingHeader.Subtitle>
				</LandingHeader.Title>
				<LandingHeader.Action>
					<a href="/all">See all</a>
				</LandingHeader.Action>
			</LandingHeader>,
		);

		expect(html).toMatch(/<h[1-6][^>]*>.*landing-header-subtitle.*<\/h[1-6]>/s);
		expect(html).toContain('data-slot="landing-header-statement"');
		expect(html).toContain('data-landing-header-part="action"');
		expect(html).toContain("grid-row: 1 / span 12");
	});
});
