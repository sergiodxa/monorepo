/**
 * Tests `get_status_page_theme` over `/mcp`: a page that never saved a theme answers with
 * the default theme flagged unsaved, a saved theme comes back as written, and another
 * team's page reads as missing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Database } from "remix/data-table";

import { generateUUID } from "@sdxc/uuid/v4";
import { describe, expect, test } from "vitest";

import type { InsertStatusPage } from "~/database/schema";

import { encodeId } from "~/app/services/typed-id";
import { createTestDatabase } from "~/app/test/db";
import { callTool, seedKey, seedTeam } from "~/app/test/mcp";
import { statusPages } from "~/database/schema";
import { DEFAULT_THEME_SOURCE } from "~/resources/views/status-pages/default-theme";

/** Seeds a status page for `teamId`, with the theme columns a test sets. */
async function seedPage(
	db: Database,
	teamId: string,
	theme: Partial<Pick<InsertStatusPage, "theme_source" | "theme_enabled">> = {},
) {
	let id = generateUUID();
	await db.create(
		statusPages,
		{ id, team_id: teamId, name: "Acme", slug: `acme-${id}`, title: "Acme Status", ...theme },
		{ touch: true },
	);
	return encodeId("sp", id);
}

describe("get_status_page_theme", () => {
	test("answers the default theme, flagged unsaved, for a page without one", async () => {
		let { db } = createTestDatabase();
		let team = await seedTeam(db);
		let key = await seedKey(db, team.id, ["mcp", "status-pages:read"]);
		let statusPageId = await seedPage(db, team.id);

		let answer = await callTool(db, key, "get_status_page_theme", { statusPageId });

		expect(answer.isError).toBe(false);
		expect(answer.json).toEqual({
			theme: { saved: false, enabled: false, ...DEFAULT_THEME_SOURCE },
		});
	});

	test("answers a saved theme as its author wrote it", async () => {
		let { db } = createTestDatabase();
		let team = await seedTeam(db);
		let key = await seedKey(db, team.id, ["mcp", "status-pages:read"]);
		let source = { layout: "<h1>{{ page.title }}</h1>", partials: { card: "<p>card</p>" } };
		let statusPageId = await seedPage(db, team.id, { theme_source: source, theme_enabled: true });

		let answer = await callTool(db, key, "get_status_page_theme", { statusPageId });

		expect(answer.json).toEqual({ theme: { saved: true, enabled: true, ...source } });
	});

	test("reads another team's page as missing", async () => {
		let { db } = createTestDatabase();
		let team = await seedTeam(db);
		let other = await seedTeam(db);
		let key = await seedKey(db, team.id, ["mcp", "status-pages:read"]);
		let statusPageId = await seedPage(db, other.id);

		let answer = await callTool(db, key, "get_status_page_theme", { statusPageId });

		expect(answer.isError).toBe(true);
		expect(answer.text).toBe("Status page not found");
	});
});
