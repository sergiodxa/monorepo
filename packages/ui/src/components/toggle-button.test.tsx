/**
 * Tests for {@link ToggleButton}: a glyph at either edge of a label is marked so that
 * side's padding drops a step, an icon-only toggle marks neither edge and takes the
 * icon-only button's square footprint, and the host carries an inset-free pointer target box.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "@remix-run/component/server";
import { describe, expect, test } from "vitest";

import { ToggleButton } from "./toggle-button.js";

describe(ToggleButton.name, () => {
	test("marks a leading glyph beside a label", async () => {
		let html = await renderToString(
			<ToggleButton aria-pressed={false}>
				<svg />
				Bold
			</ToggleButton>,
		);

		expect(html).toMatch(/<button [^>]*data-glyph-start/);
		expect(html).not.toMatch(/<button [^>]*data-glyph-end/);
	});

	test("marks neither edge on an icon-only toggle", async () => {
		let html = await renderToString(
			<ToggleButton aria-pressed={false} aria-label="Bold">
				<svg />
			</ToggleButton>,
		);

		expect(html).not.toMatch(/<button [^>]*data-glyph-/);
	});

	test("sizes an icon-only toggle from the icon-only button's custom properties", async () => {
		let html = await renderToString(
			<ToggleButton aria-pressed={false} size="sm" aria-label="Bold">
				<svg />
			</ToggleButton>,
		);

		expect(html).toMatch(/<button [^>]*data-icon-only/);
		expect(html).toContain("inline-size: var(--ui-button-icon-size-sm, 2rem);");
		expect(html).toContain("inline-size: var(--ui-button-icon-size-md, 2.5rem);");
	});

	test("keeps a labelled toggle sized by its label", async () => {
		let html = await renderToString(
			<ToggleButton aria-pressed={false}>
				<svg />
				Bold
			</ToggleButton>,
		);

		expect(html).not.toMatch(/<button [^>]*data-icon-only/);
	});

	test("draws a target-size box that holds however the toggle is positioned", async () => {
		let html = await renderToString(
			<ToggleButton aria-pressed={false} size="sm" aria-label="Bold">
				<svg />
			</ToggleButton>,
		);

		expect(html).toMatch(
			/&::after \{[^}]*position: absolute;[^}]*inline-size: var\(--ui-target-size, 1\.5rem\);/,
		);
	});
});
