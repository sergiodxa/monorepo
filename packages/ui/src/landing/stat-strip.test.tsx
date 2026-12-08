/**
 * Covers {@link StatStrip} ruled and gap variants plus item value/label slots.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "@remix-run/component/server";
import { describe, expect, test } from "vitest";

import { StatStrip } from "./stat-strip.js";

describe("StatStrip", () => {
	test("renders ruled cells with value and label", async () => {
		let html = await renderToString(
			<StatStrip>
				<StatStrip.Item>
					<StatStrip.Figure>42</StatStrip.Figure>
					<StatStrip.Label>Packages</StatStrip.Label>
				</StatStrip.Item>
				<StatStrip.Item>
					<StatStrip.Figure>12</StatStrip.Figure>
					<StatStrip.Label>Apps</StatStrip.Label>
				</StatStrip.Item>
			</StatStrip>,
		);

		expect(html).toContain('data-variant="ruled"');
		expect(html).toContain("42");
		expect(html).toContain("Packages");
		expect(html).toContain("border-inline-start");
		expect(html).toContain("container: ui-landing-stat-strip / inline-size");
	});

	test("uses a gap seam when variant is gap", async () => {
		let html = await renderToString(
			<StatStrip variant="gap">
				<StatStrip.Item>
					<StatStrip.Figure>99.99%</StatStrip.Figure>
					<StatStrip.Label>Uptime</StatStrip.Label>
				</StatStrip.Item>
			</StatStrip>,
		);

		expect(html).toContain('data-variant="gap"');
		expect(html).toContain("99.99%");
	});

	test("keeps the named container on the host and the column tracks on an inner wrapper", async () => {
		let html = await renderToString(
			<StatStrip>
				<StatStrip.Item>
					<StatStrip.Figure>42</StatStrip.Figure>
					<StatStrip.Label>Packages</StatStrip.Label>
				</StatStrip.Item>
				<StatStrip.Item>
					<StatStrip.Figure>12</StatStrip.Figure>
					<StatStrip.Label>Apps</StatStrip.Label>
				</StatStrip.Item>
			</StatStrip>,
		);

		expect(html).toMatch(/data-slot="stat-strip"[^>]*>\s*<div\b/);
		expect(html).toContain("container: ui-landing-stat-strip / inline-size");
		expect(html).toContain("@container ui-landing-stat-strip (min-width: 48rem)");
		expect(html).toContain("grid-auto-flow: column");

		let hostClasses = new Set(
			(html.match(/data-slot="stat-strip"[^>]*class="([^"]+)"/)?.[1] ?? "")
				.split(/\s+/)
				.filter(Boolean),
		);
		let tracksMatch = html.match(
			/@container ui-landing-stat-strip \(min-width:[^)]+\)\s*\{\s*\.([a-z0-9-]+)\s*\{/,
		);
		expect(tracksMatch?.[1]).toBeTruthy();
		expect(hostClasses.has(tracksMatch![1]!)).toBe(false);
	});

	test("draws a figure alone at the base step with the strip's defaults", async () => {
		let html = await renderToString(<StatStrip.Figure>42</StatStrip.Figure>);

		expect(html).toContain('data-slot="stat-strip-figure"');
		expect(html).toContain("font-variant-numeric: tabular-nums");
	});

	test("draws a cell with only a figure when the label is left out", async () => {
		let html = await renderToString(
			<StatStrip>
				<StatStrip.Item>
					<StatStrip.Figure>42</StatStrip.Figure>
				</StatStrip.Item>
			</StatStrip>,
		);

		expect(html).toContain("42");
		expect(html).not.toContain("stat-strip-label");
	});
});
