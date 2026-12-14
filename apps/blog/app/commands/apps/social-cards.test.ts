/**
 * The `apps social-cards` command, which draws the Malfoid app pages' social cards, run here
 * against a temporary directory so the checked-in cards stay as the command last wrote them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { invoke } from "@sdxc/cli/test";
import { probe } from "@sdxc/jpeg/probe";
import { afterEach, beforeEach, describe, expect, test } from "vitest";

import { cli } from "~/app/initializers/cli";
import { SOCIAL_CARD_SIZE } from "~/app/services/social-card";

describe("apps social-cards", () => {
	let out = "";
	beforeEach(async () => {
		out = await mkdtemp(join(tmpdir(), "app-social-cards-"));
	});
	afterEach(async () => {
		await rm(out, { recursive: true, force: true });
	});

	test("writes each Puzzle page's card in each language as a card-sized JPEG", async () => {
		let run = await invoke(cli, ["apps", "social-cards", "--app", "puzzle", "--out", out]);

		expect(run.code).toBe(0);
		let directory = join(out, "apps/malfoid/puzzle/branding");
		expect((await readdir(directory)).sort()).toEqual([
			"social-card-privacy.es-AR.jpg",
			"social-card-privacy.jpg",
			"social-card-support.es-AR.jpg",
			"social-card-support.jpg",
			"social-card.es-AR.jpg",
			"social-card.jpg",
		]);
		let info = probe(new Uint8Array(await readFile(join(directory, "social-card.jpg"))));
		expect(info).toMatchObject({
			status: "success",
			data: { format: "jpeg", width: SOCIAL_CARD_SIZE.width, height: SOCIAL_CARD_SIZE.height },
		});
		expect(run.stdout).toContain(join(directory, "social-card.jpg"));
	});

	test("rejects an app without cards before drawing any", async () => {
		let run = await invoke(cli, ["apps", "social-cards", "--app", "reader", "--out", out]);

		expect(run.code).toBe(2);
		expect(await readdir(out)).toEqual([]);
	});
});
