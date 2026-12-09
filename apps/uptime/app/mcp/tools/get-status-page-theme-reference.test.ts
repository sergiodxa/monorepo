/**
 * Tests `get_status_page_theme_reference` over `/mcp`: a key that reads status pages gets
 * the reference the editor lists, and a key without that scope never sees the tool.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { ThemeReference } from "~/app/services/status-page-theme-reference";

import { translate } from "~/app/initializers/i18n";
import { themeReference } from "~/app/services/status-page-theme-reference";
import { createTestDatabase } from "~/app/test/db";
import { callTool, seedKey, seedTeam, sendMcp } from "~/app/test/mcp";

describe("get_status_page_theme_reference", () => {
	test("answers the reference the editor lists, in English", async () => {
		let { db } = createTestDatabase();
		let team = await seedTeam(db);
		let key = await seedKey(db, team.id, ["mcp", "status-pages:read"]);

		let answer = await callTool(db, key, "get_status_page_theme_reference");

		expect(answer.isError).toBe(false);
		let reference = answer.json as ThemeReference;
		expect(reference).toEqual(themeReference(translate("en").t));
		expect(reference.components.map((component) => component.name)).toContain("uptime-bar");
		expect(reference.filters).toContain("upcase");
	});

	test("stays hidden from a key that cannot read status pages", async () => {
		let { db } = createTestDatabase();
		let team = await seedTeam(db);
		let key = await seedKey(db, team.id, ["mcp", "monitors:read"]);

		let body = await sendMcp(db, key, "tools/list");

		let names = (body.result?.tools ?? []).map((tool) => tool.name);
		expect(names).not.toContain("get_status_page_theme_reference");
		expect(names).not.toContain("get_status_page_theme");
		expect(names).not.toContain("update_status_page_theme");
	});
});
