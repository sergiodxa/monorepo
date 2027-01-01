/**
 * Writes the page a person opens after a comparison: every picture that changed, as it was and as
 * it is, with a frame around the part that differs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mkdir } from "node:fs/promises";
import { join } from "node:path";

import { renderToString } from "@remix-run/component/server";

import { DiffPage } from "../ui/diff-page.js";

import type { DiffReport } from "./diff.js";

/**
 * Writes `index.html` beside the folders holding the pictures.
 *
 * @param folder - Absolute path of the folder, which holds `before` and `after`.
 * @param ref - What the stories were compared with, as the person named it.
 */
export async function writeDiffPage(folder: string, ref: string, report: DiffReport) {
	await mkdir(folder, { recursive: true });
	let html = await renderToString(<DiffPage base={ref} report={report} />);
	await Bun.write(join(folder, "index.html"), `<!doctype html>${html}`);
}
