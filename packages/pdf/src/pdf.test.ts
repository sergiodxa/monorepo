/**
 * Tests for the document: page sizes, the catalog and information dictionary, compressed
 * content streams and byte-for-byte deterministic output.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { decoded } from "@sdxc/image";
import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { inspect, pageContents } from "./inspect.js";
import { concat } from "./objects.js";
import { PDF } from "./pdf.js";

/**
 * Counts timer callbacks while `work` runs, so a test sees whether the work let other tasks
 * in. Each tick schedules the next with `setTimeout`, which only fires on a fresh turn.
 */
async function ticksDuring(work: () => Promise<unknown>): Promise<number> {
	let ticks = 0;
	let running = true;
	let tick = () => {
		if (!running) return;
		ticks += 1;
		setTimeout(tick, 0);
	};
	setTimeout(tick, 0);
	await work();
	running = false;
	return ticks;
}

/** The object whose head matches `pattern`. */
function find(file: ReturnType<typeof inspect>, pattern: RegExp): string {
	return [...file.objects.values()].find((object) => pattern.test(object.head))?.head ?? "";
}

describe("PDF", () => {
	test("writes a valid file with one empty letter page by default", async () => {
		let pdf = new PDF();
		pdf.page();
		let file = inspect(await pdf.bytes());
		expect(file.xrefValid).toBe(true);
		expect(find(file, /\/Type \/Page\b/)).toContain("/MediaBox [0 0 612 792]");
		expect(find(file, /\/Type \/Pages/)).toContain("/Count 1");
		expect(file.trailer).toMatch(/\/Root 1 0 R \/Info 3 0 R/);
	});

	test("sizes pages by name, by dimensions, and per page", async () => {
		let pdf = new PDF({ size: "a4" });
		let first = pdf.page();
		let second = pdf.page({ size: [300, 400] });
		expect([first.width, first.height]).toEqual([595.28, 841.89]);
		expect([second.width, second.height]).toEqual([300, 400]);
		let file = inspect(await pdf.bytes());
		let pages = [...file.objects.values()].filter((o) => /\/Type \/Page\b/.test(o.head));
		expect(pages.map((page) => /\/MediaBox \[([^\]]+)\]/.exec(page.head)?.[1])).toEqual([
			"0 0 595.28 841.89",
			"0 0 300 400",
		]);
	});

	test("writes metadata into the catalog and information dictionary", async () => {
		let pdf = new PDF({
			title: "Résumé",
			author: "Ada Lovelace",
			subject: "Work",
			keywords: ["engineer", "mathematician"],
			lang: "en",
			createdAt: new Date(Date.UTC(2026, 9, 26, 8, 5, 9)),
		});
		pdf.page();
		let file = inspect(await pdf.bytes());
		let catalog = find(file, /\/Type \/Catalog/);
		expect(catalog).toContain("/Lang (en)");
		expect(catalog).toContain("/ViewerPreferences << /DisplayDocTitle true >>");
		let info = file.objects.get(3)?.head ?? "";
		expect(info).toContain("/Title <FEFF");
		expect(info).toContain("/Author (Ada Lovelace)");
		expect(info).toContain("/Keywords (engineer, mathematician)");
		expect(info).toContain("/CreationDate (D:20261026080509Z)");
		expect(info).toContain("/Producer (@sdxc/pdf)");
	});

	test("compresses each page's content stream", async () => {
		let pdf = new PDF();
		pdf.page().line({ from: [0, 0], to: [10, 0] });
		pdf.page().rect({ x: 0, y: 0, width: 5, height: 5, fill: "#000000" });
		let file = inspect(await pdf.bytes());
		expect(find(file, /\/Filter \/FlateDecode/)).toMatch(/\/Length \d+/);
		let contents = await pageContents(file);
		expect(contents).toHaveLength(2);
		expect(contents[0]).toContain("0 792 m\n10 792 l");
		expect(contents[1]).toContain("0 787 5 5 re");
	});

	test("writes the same bytes for the same calls", async () => {
		let draw = () => {
			let pdf = new PDF({ title: "Same", createdAt: new Date(0) });
			pdf.page().rect({ x: 1, y: 2, width: 3, height: 4, stroke: "#123456", radius: 1 });
			return pdf.bytes();
		};
		expect(await draw()).toEqual(await draw());
	});

	test("streams the same bytes it answers, one object per chunk", async () => {
		let pdf = new PDF();
		pdf.page().line({ from: [0, 0], to: [1, 1] });
		pdf.page().line({ from: [0, 0], to: [2, 2] });
		let chunks: Uint8Array[] = [];
		for await (let chunk of pdf.stream()) chunks.push(chunk);
		expect(chunks.length).toBeGreaterThan(5);
		expect(concat(chunks)).toEqual(await pdf.bytes());
	});

	test("lets other tasks run while it writes a long document", async () => {
		let inter = new Uint8Array(
			readFileSync(join(import.meta.dirname, "../../font/src/fixtures/inter-regular.ttf")),
		);
		let pdf = new PDF();
		let font = unwrap(pdf.font(inter));
		for (let index = 0; index < 400; index++) {
			let page = pdf.page();
			for (let line = 0; line < 40; line++) {
				page.text(`Line ${line} of page ${index}, AVATAR WAVY Tower`, {
					x: 40,
					y: 40 + line * 14,
					font,
					size: 10,
				});
			}
		}
		expect(await ticksDuring(() => pdf.bytes())).toBeGreaterThan(1);
	});

	test("lets other tasks run while it reads a large image", async () => {
		let data = new Uint8ClampedArray(2000 * 1500 * 4);
		for (let index = 0; index < data.length; index++) data[index] = (index * 7) & 0xff;
		let pdf = new PDF();
		expect(
			await ticksDuring(() => pdf.image(decoded({ width: 2000, height: 1500, data }))),
		).toBeGreaterThan(1);
	});
});
