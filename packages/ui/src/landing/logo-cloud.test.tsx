/**
 * Covers {@link LogoCloud} applying mark sizing to direct children.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "@remix-run/component/server";
import { describe, expect, test } from "vitest";

import { LogoCloud } from "./logo-cloud.js";

describe("LogoCloud", () => {
	test("sizes direct children with the logo-cloud mark recipe", async () => {
		let html = await renderToString(
			<LogoCloud muted>
				<LogoCloud.Marks>
					<img src="/acme.svg" alt="" />
					<img src="/globex.svg" alt="" />
				</LogoCloud.Marks>
			</LogoCloud>,
		);

		expect(html).toContain('data-slot="logo-cloud"');
		expect(html).toContain('data-muted="true"');
		expect(html).toContain('data-layout="row"');
		expect(html).toContain("var(--ui-landing-logo-height");
		expect(html).toContain('src="/acme.svg"');
	});

	test("draws a label above the marks, and no label when it is left out", async () => {
		let labelled = await renderToString(
			<LogoCloud>
				<LogoCloud.Label>Trusted by</LogoCloud.Label>
				<LogoCloud.Marks>
					<svg aria-label="Acme" />
				</LogoCloud.Marks>
			</LogoCloud>,
		);
		expect(labelled).toMatch(/data-slot="logo-cloud-label".*data-slot="logo-cloud-marks"/s);

		let bare = await renderToString(
			<LogoCloud>
				<LogoCloud.Marks>
					<svg aria-label="Acme" />
				</LogoCloud.Marks>
			</LogoCloud>,
		);
		expect(bare).not.toContain("logo-cloud-label");
	});
});
