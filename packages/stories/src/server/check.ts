/**
 * Renders every story once, as its page would, and lists the ones that fail. It covers a file
 * that does not import, a view or layout that throws, a stylesheet that does not build and an
 * island whose browser code does not compile.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";

import { Assets, buildStyles } from "./assets.js";
import { CONFIG_FILE, Project } from "./project.js";
import { loadRemix } from "./remix.js";
import { renderStoryPage } from "./story-page.js";

/** One story, or one whole file, that does not work. */
export interface CheckFailure {
	/** The file's path from the app's root. */
	file: string;
	/** Absent when the file itself failed to load. */
	story?: string;
	message: string;
}

/** What `sdxc-stories check` found. */
export interface CheckReport {
	/** How many story files there are. */
	files: number;
	/** How many stories were rendered, failures included. */
	stories: number;
	failures: CheckFailure[];
	/** Why nothing could be checked, such as a config file that does not load. */
	fatal?: string;
}

/**
 * Checks the app in `root`. Every story is tried, whatever failed before it.
 *
 * @param root - Absolute path of the app's folder.
 */
export async function checkStories(root: string): Promise<CheckReport> {
	let project = new Project(root);
	let assets = new Assets(root);
	let report: CheckReport = { files: 0, stories: 0, failures: [] };

	let [config, remix] = await Promise.all([project.config(), loadRemix(root)]);
	if (isFailure(config)) return { ...report, fatal: `${CONFIG_FILE}: ${config.error.message}` };
	if (isFailure(remix)) return { ...report, fatal: remix.error.message };
	let styles = await buildStyles(config.data.path);
	if (isFailure(styles)) return { ...report, fatal: `${CONFIG_FILE}: ${styles.error.message}` };

	let files = await project.files();
	report.files = files.length;
	for (let file of files) {
		if (file.error) report.failures.push({ file: file.path, message: file.error.message });
		for (let story of file.stories) {
			report.stories += 1;
			let page = await renderStoryPage({
				story,
				frames: file.frames,
				layout: config.data.layout,
				remix: remix.data,
				assets,
			});
			if (isFailure(page)) {
				report.failures.push({ file: file.path, story: story.name, message: page.error.message });
			}
		}
	}
	return report;
}
