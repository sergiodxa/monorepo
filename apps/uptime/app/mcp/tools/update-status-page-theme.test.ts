/**
 * Tests `update_status_page_theme` over `/mcp`: a theme that passes the save's check is
 * stored with its compiled templates, a refused one reports each located problem and leaves
 * the stored theme alone, and a read-only key never sees the tool.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Database } from "remix/data-table";

import { generateUUID } from "@sdxc/uuid/v4";
import { describe, expect, test } from "vitest";

import type { ThemeProblem } from "~/app/services/status-page-theme";

import { encodeId } from "~/app/services/typed-id";
import { createTestDatabase } from "~/app/test/db";
import { callTool, seedKey, seedTeam, sendMcp } from "~/app/test/mcp";
import { bindModels } from "~/app/test/models";
import { statusPages } from "~/database/schema";

/** Seeds a status page for `teamId` and returns its UUID. */
async function seedPage(db: Database, teamId: string): Promise<string> {
	let id = generateUUID();
	await db.create(
		statusPages,
		{ id, team_id: teamId, name: "Acme", slug: `acme-${id}`, title: "Acme Status" },
		{ touch: true },
	);
	return id;
}

describe("update_status_page_theme", () => {
	test("stores a theme that passes the check, turned on when asked", async () => {
		let { db } = createTestDatabase();
		let team = await seedTeam(db);
		let key = await seedKey(db, team.id, ["mcp", "status-pages:write"]);
		let id = await seedPage(db, team.id);
		let theme = {
			layout: "{% for monitor in monitors %}{% render 'card', monitor: monitor %}{% endfor %}",
			partials: { card: "<status-badge status={{ monitor.status }}></status-badge>" },
		};

		let answer = await callTool(db, key, "update_status_page_theme", {
			statusPageId: encodeId("sp", id),
			...theme,
			enabled: true,
		});

		expect(answer.isError).toBe(false);
		expect(answer.json).toEqual({ theme: { saved: true, enabled: true, ...theme } });
		let page = await bindModels(db).statusPages.find(id);
		expect(page?.theme_source).toEqual(theme);
		expect(page?.theme_enabled).toBe(true);
		expect(page?.theme_templates?.partials.card).toBeDefined();
	});

	test("keeps the page's setting when enabled is left out", async () => {
		let { db } = createTestDatabase();
		let team = await seedTeam(db);
		let key = await seedKey(db, team.id, ["mcp", "status-pages:write"]);
		let id = await seedPage(db, team.id);

		let answer = await callTool(db, key, "update_status_page_theme", {
			statusPageId: encodeId("sp", id),
			layout: "<h1>{{ page.title }}</h1>",
		});

		expect(answer.json).toEqual({
			theme: { saved: true, enabled: false, layout: "<h1>{{ page.title }}</h1>", partials: {} },
		});
	});

	test("refuses a broken theme with every located problem and stores nothing", async () => {
		let { db } = createTestDatabase();
		let team = await seedTeam(db);
		let key = await seedKey(db, team.id, ["mcp", "status-pages:write"]);
		let id = await seedPage(db, team.id);

		let answer = await callTool(db, key, "update_status_page_theme", {
			statusPageId: encodeId("sp", id),
			layout: "<p>\n  {% render 'missing' %}\n</p>",
			partials: { "Bad Name": "<p></p>" },
			enabled: true,
		});

		expect(answer.isError).toBe(true);
		let refusal = answer.json as { saved: boolean; problems: ThemeProblem[] };
		expect(refusal.saved).toBe(false);
		expect(refusal.problems).toEqual([
			expect.objectContaining({ template: "Bad Name", line: null, column: null }),
		]);
		let page = await bindModels(db).statusPages.find(id);
		expect(page?.theme_source).toBeNull();
		expect(page?.theme_enabled).toBe(false);
	});

	test("points a template problem at its line and column", async () => {
		let { db } = createTestDatabase();
		let team = await seedTeam(db);
		let key = await seedKey(db, team.id, ["mcp", "status-pages:write"]);
		let id = await seedPage(db, team.id);

		let answer = await callTool(db, key, "update_status_page_theme", {
			statusPageId: encodeId("sp", id),
			layout: "<p>\n  {% render 'missing' %}\n</p>",
		});

		let refusal = answer.json as { problems: ThemeProblem[] };
		expect(refusal.problems).toEqual([
			expect.objectContaining({ template: "layout", line: 2, column: 3 }),
		]);
	});

	test("stays hidden from a key that only reads status pages", async () => {
		let { db } = createTestDatabase();
		let team = await seedTeam(db);
		let key = await seedKey(db, team.id, ["mcp", "status-pages:read"]);

		let body = await sendMcp(db, key, "tools/list");

		let names = (body.result?.tools ?? []).map((tool) => tool.name);
		expect(names).toContain("get_status_page_theme");
		expect(names).not.toContain("update_status_page_theme");
	});
});
