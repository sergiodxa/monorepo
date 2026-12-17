/**
 * Opens the production database from a terminal, for a command's `--remote`. Each statement is
 * one `cf d1 query`, signed in as whoever runs it, so a command works through the same models the
 * Worker does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { AnyCommandContext } from "@sdxc/cli";
import type { D1Binding } from "@sdxc/data-table-d1";

import { ExecError } from "@sdxc/cli";
import { createD1DatabaseAdapter } from "@sdxc/data-table-d1";
import { Database as LocalDatabase } from "@sdxc/database-middleware/cli";
import { isFailure } from "@sdxc/result";
import * as s from "remix/data-schema";
import { Database } from "remix/data-table";

import type { AuthModels } from "~/app/models";

import { DATABASE_ID, PROJECT_ROOT } from "~/app/initializers/local-database";
import registry from "~/app/models";

/** What `cf d1 query` prints: one result per statement sent. */
const QUERY_OUTPUT = s.array(
	s.object({
		results: s.array(s.record(s.string(), s.any())),
		meta: s.object({
			changes: s.optional(s.number()),
			last_row_id: s.optional(s.number()),
		}),
	}),
);

/**
 * Runs one statement in production. Its values travel in a file only this account can read,
 * removed right after, so a secret never shows in the machine's list of processes. What `cf`
 * says about a failure, such as needing to sign in, is printed as it is.
 */
async function query(ctx: AnyCommandContext, sql: string, params: unknown[]) {
	let directory = await mkdtemp(join(tmpdir(), "auth-d1-"));
	try {
		let file = join(directory, "batch.json");
		await writeFile(file, JSON.stringify([{ sql, params }]), { mode: 0o600 });
		let ran = await ctx.exec(["cf", "d1", "query", DATABASE_ID, "--batch", `@${file}`], {
			cwd: PROJECT_ROOT,
			env: { NO_COLOR: "1" },
			stdio: "collect",
		});
		if (isFailure(ran)) {
			if (ran.error instanceof ExecError) ctx.stderr(ran.error.output);
			throw ran.error;
		}
		let [result] = s.parse(QUERY_OUTPUT, JSON.parse(ran.data.stdout));
		if (!result) throw new Error("cf d1 query answered without a result");
		return result;
	} finally {
		await rm(directory, { recursive: true, force: true });
	}
}

/** The `DB` binding as the D1 adapter calls it, answered by `cf` from this machine. */
function remoteBinding(ctx: AnyCommandContext): D1Binding {
	return {
		prepare(sql) {
			let statement = (params: unknown[]) => {
				let run = async <Row>() => {
					let { results, meta } = await query(ctx, sql, params);
					return { results: results as Row[], meta };
				};
				return { all: run, run };
			};
			return { ...statement([]), bind: (...params) => statement(params) };
		},
		exec: (sql) => query(ctx, sql, []),
	};
}

/**
 * The models a command works with: production's with `--remote`, and otherwise the local ones
 * `bun dev` reads.
 *
 * @param ctx - The command's run.
 * @param remote - Whether the command was run with `--remote`.
 */
export function commandModels(ctx: AnyCommandContext, remote: boolean): AuthModels {
	if (!remote) return registry.bind({ db: ctx.require(LocalDatabase) });
	let db = new Database(createD1DatabaseAdapter(remoteBinding(ctx)), { now: () => Date.now() });
	return registry.bind({ db });
}
