/**
 * `stories import`: reads a Markdown manuscript into a story, creating the story when it does
 * not exist, with every chapter as a draft. It refuses a story that already has chapters, so
 * running it twice changes nothing the second time; `--remote` writes production through wrangler.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";

import type { AnyCommandContext } from "@sdxc/cli";
import type { Result } from "@sdxc/result";

import { createCommand, failure, success } from "@sdxc/cli";
import { Models } from "@sdxc/data-model/cli";
import { isFailure } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v7";
import { validate } from "@sdxc/validate";
import * as s from "remix/data-schema";

import type { BlogModels } from "~/app/models";
import type { ImportSummary } from "~/app/services/stories/import";
import type { NewStoryRow } from "~/app/services/stories/import-sql";
import type { ManuscriptChapter } from "~/app/services/stories/manuscript";
import type { SyncSummary } from "~/app/services/stories/sync";

import commandset from "~/app/commands";
import { DATABASE_NAME, PROJECT_ROOT } from "~/app/initializers/local-database";
import { importManuscript, importRows, summarize } from "~/app/services/stories/import";
import { importSql, sqlLiteral } from "~/app/services/stories/import-sql";
import { readManuscript } from "~/app/services/stories/manuscript";
import { syncManuscript } from "~/app/services/stories/sync";

/** What `wrangler d1 execute --json` prints for the story lookup, held under `printed`. */
const REMOTE_STORY = s.object({
	printed: s.array(
		s.object({ results: s.array(s.object({ id: s.string(), chapters: s.number() })) }),
	),
});

/** A story as production holds it: its id and how many chapters it has. */
interface RemoteStory {
	id: string;
	chapters: number;
}

/** The flags a run reads. */
interface ImportFlags {
	story: string;
	title?: string | undefined;
	dryRun?: boolean | undefined;
}

/** The report printed after a run: totals, the parts and the cast with their colors. */
function report(summary: ImportSummary, verb: string): string {
	let cast = summary.cast
		.map(
			(member) =>
				`  ${member.name.padEnd(16)} ${String(member.blocks).padStart(6)}  ${member.colorLight}${member.hand ? `  ${member.hand}` : ""}`,
		)
		.join("\n");
	return [
		`${verb} ${summary.chapters} chapters, ${summary.blocks} blocks, ${summary.words} words`,
		`Parts: ${summary.parts.join(", ")}`,
		`Cast (${summary.cast.length}):`,
		cast,
		"",
	].join("\n");
}

/** A byte count as people read it, in KB or MB past a thousand bytes. */
function size(bytes: number): string {
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
	return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/**
 * The story at `slug` in production with its chapter count, or `null` when there is none.
 * Output that is not the JSON wrangler prints for one query is a failure.
 */
async function remoteStory(
	ctx: AnyCommandContext,
	slug: string,
): Promise<Result<RemoteStory | null, Error>> {
	let query = `SELECT "id", (SELECT COUNT(*) FROM "story_chapters" WHERE "story_id" = "stories"."id") AS "chapters" FROM "stories" WHERE "slug" = ${sqlLiteral(slug)}`;
	let ran = await ctx.exec(
		["bunx", "wrangler", "d1", "execute", DATABASE_NAME, "--remote", "--json", "--command", query],
		{ cwd: PROJECT_ROOT, stdio: "collect" },
	);
	if (isFailure(ran)) return ran;
	let printed = ran.data.stdout;
	let json: unknown;
	try {
		json = JSON.parse(printed.slice(printed.indexOf("[")));
	} catch {
		return failure(new Error(`wrangler d1 execute printed ${printed.trim()}`));
	}
	let parsed = await validate({ printed: json }, REMOTE_STORY);
	if (isFailure(parsed)) {
		return failure(new Error(`wrangler d1 execute printed ${printed.trim()}`));
	}
	return success(parsed.data.printed[0]?.results[0] ?? null);
}

/**
 * Writes the manuscript into production: it looks the story up, refuses one with chapters or
 * a missing one without `--title`, renders every row to a SQL file and has wrangler execute
 * it. A dry run writes the file and prints its path without executing it.
 */
async function importRemote(
	ctx: AnyCommandContext,
	flags: ImportFlags,
	manuscript: ReadonlyArray<ManuscriptChapter>,
): Promise<Result<void, Error>> {
	let found = await remoteStory(ctx, flags.story);
	if (isFailure(found)) return found;
	if (found.data !== null && found.data.chapters > 0) {
		return failure(
			new Error(
				`${flags.story} already has chapters in production; edit them in the CMS, where pasting a chapter keeps its comments`,
			),
		);
	}

	let now = new Date().toISOString();
	let story: NewStoryRow | null = null;
	let storyId = found.data?.id ?? generateUUID();
	if (found.data === null) {
		if (!flags.title)
			return failure(new Error(`No story ${flags.story}; pass --title to create it`));
		story = {
			id: storyId,
			slug: flags.story,
			title: flags.title,
			created_at: now,
			updated_at: now,
		};
	}
	let rows = await importRows(storyId, manuscript, now);
	let sql = importSql(rows, story);
	let path = join(await mkdtemp(join(tmpdir(), "stories-import-")), "import.sql");
	await writeFile(path, sql);

	if (flags.dryRun) {
		ctx.stdout(report(rows.summary, "Would import"));
		ctx.stdout(
			`${story === null ? "Into" : "Creating"} story ${flags.story} in production\nSQL: ${path} (${size(Buffer.byteLength(sql))})\n`,
		);
		return success();
	}

	let applied = await ctx.exec(
		["bunx", "wrangler", "d1", "execute", DATABASE_NAME, "--remote", "--yes", "--file", path],
		{ cwd: PROJECT_ROOT },
	);
	if (isFailure(applied)) {
		return failure(new Error(`${applied.error.message}; the SQL is kept at ${path}`));
	}
	await rm(path, { force: true });
	ctx.stdout(report(rows.summary, "Imported"));
	return success();
}

/**
 * Writes the manuscript into the local database, creating the story first when `--title`
 * names it. A story with chapters is synced: each chapter updated in place or added as a draft.
 */
async function importLocal(
	models: BlogModels,
	flags: ImportFlags,
	manuscript: ReadonlyArray<ManuscriptChapter>,
): Promise<Result<string, Error>> {
	let story = await models.stories.findBySlug(flags.story);
	if (story === null) {
		if (!flags.title)
			return failure(new Error(`No story ${flags.story}; pass --title to create it`));
		let created = await models.stories.create({ slug: flags.story, title: flags.title });
		if (isFailure(created)) return failure(created.error);
		story = created.data;
	}
	if (await models.chapters.existIn(story.id)) {
		let synced = await syncManuscript(models, story, manuscript);
		if (isFailure(synced)) return failure(synced.error);
		return success(syncReport(synced.data));
	}
	let imported = await importManuscript(models, story, manuscript);
	if (isFailure(imported)) return failure(imported.error);
	return success(report(imported.data, "Imported"));
}

/** A chapter list as ranges, `1-3, 7`, so a sync of eighty chapters prints one line. */
function ranges(numbers: ReadonlyArray<number>): string {
	let sorted = [...numbers].sort((a, b) => a - b);
	let runs: Array<string> = [];
	for (let index = 0; index < sorted.length; index++) {
		let start = sorted[index]!;
		while (sorted[index + 1] === sorted[index]! + 1) index++;
		runs.push(start === sorted[index] ? String(start) : `${start}-${sorted[index]}`);
	}
	return runs.length === 0 ? "none" : runs.join(", ");
}

/** The report printed after syncing into a story that already had chapters. */
function syncReport(summary: SyncSummary): string {
	return [
		`Synced: ${summary.created.length} new, ${summary.updated.length} updated, ${summary.unchanged.length} unchanged`,
		`New (drafts): ${ranges(summary.created)}`,
		`Updated: ${ranges(summary.updated)}`,
		summary.untouched.length > 0
			? `Not in the manuscript, left as they are: ${ranges(summary.untouched)}`
			: "",
		summary.newCharacters.length > 0
			? `New characters awaiting review: ${[...new Set(summary.newCharacters)].join(", ")}`
			: "",
		"",
	]
		.filter((line, index, lines) => line !== "" || index === lines.length - 1)
		.join("\n");
}

/**
 * Reads the manuscript, then prints what it found on a dry run, or writes it and prints what
 * it wrote. A manuscript with an unreadable heading or an unclosed tag writes nothing, and
 * `--remote` leaves the local database unopened.
 */
export default createCommand(commandset.stories.import, async (ctx) => {
	let path = resolve(PROJECT_ROOT, ctx.arguments.file.replace(/^~(?=\/)/, homedir()));
	let manuscript = readManuscript(await readFile(path, "utf8"));
	if (isFailure(manuscript)) {
		let problems = manuscript.error.problems
			.map(
				(problem) =>
					`  ${problem.chapter === null ? "" : `chapter ${problem.chapter}: `}${problem.message}`,
			)
			.join("\n");
		return failure(new Error(`${manuscript.error.message}:\n${problems}`));
	}

	if (ctx.flags.remote) return importRemote(ctx, ctx.flags, manuscript.data);

	if (ctx.flags.dryRun) {
		ctx.stdout(report(summarize(manuscript.data), "Would import"));
		return success();
	}

	let imported = await importLocal(ctx.require(Models) as BlogModels, ctx.flags, manuscript.data);
	if (isFailure(imported)) return failure(imported.error);
	ctx.stdout(imported.data);
	return success();
});
