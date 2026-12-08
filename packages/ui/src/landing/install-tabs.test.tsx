/**
 * Covers {@link InstallTabs}: one radio per dialect tied to its label, the command row that
 * shows only while its option is selected, and parts that draw alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "@remix-run/component/server";
import { describe, expect, test } from "vitest";

import { InstallTabs } from "./install-tabs.js";

describe("InstallTabs", () => {
	test("ties each dialect's label to its radio and names its command for a copy button", async () => {
		let html = await renderToString(
			<InstallTabs name="pkg" aria-label="Install">
				<InstallTabs.Option value="bun" defaultChecked>
					<InstallTabs.Label>bun</InstallTabs.Label>
					<InstallTabs.Panel>
						<InstallTabs.Command>bun add @sdxc/ui</InstallTabs.Command>
						<button type="button">Copy</button>
					</InstallTabs.Panel>
				</InstallTabs.Option>
				<InstallTabs.Option value="npm">
					<InstallTabs.Label>npm</InstallTabs.Label>
					<InstallTabs.Panel>
						<InstallTabs.Command>npm add @sdxc/ui</InstallTabs.Command>
					</InstallTabs.Panel>
				</InstallTabs.Option>
			</InstallTabs>,
		);

		expect(html.match(/type="radio"/g)).toHaveLength(2);
		expect(html).toContain('for="pkg-bun"');
		expect(html).toContain('id="pkg-bun-value"');
		expect(html).toContain('id="pkg-npm-value"');
		expect(html).toContain("<button");
		expect(html).toContain("display: flex");
	});

	test("draws a label alone tied to a placeholder radio", async () => {
		let html = await renderToString(<InstallTabs.Label>bun</InstallTabs.Label>);

		expect(html).toContain('data-slot="install-tabs-label"');
		expect(html).toContain('for="install-tabs-option"');
	});
});
