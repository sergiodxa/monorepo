/**
 * Answers `cf d1 query` from an in-memory database, so a command's `--remote` runs its real
 * statements in a test and nothing leaves the machine.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { readFile } from "node:fs/promises";

import type { Exec } from "@sdxc/cli";

import { ExecError } from "@sdxc/cli";
import { failure, success } from "@sdxc/result";
import * as s from "remix/data-schema";

import { createTestDatabase } from "~/app/test/db";

/** The statements file `cf d1 query --batch` reads. */
const BATCH = s.array(s.object({ sql: s.string(), params: s.array(s.any()) }));

/**
 * @returns The database, the `exec` to hand `invoke()`, and every command line it was sent.
 */
export function createRemoteD1() {
	let { db, sqliteDb } = createTestDatabase();
	let commands: string[][] = [];

	let exec: Exec = async (command) => {
		commands.push([...command]);
		let file = command.at(-1) ?? "";
		if (command.slice(0, 3).join(" ") !== "cf d1 query" || !file.startsWith("@")) {
			return failure(new ExecError(`Unexpected ${command.join(" ")}`, { command, code: null }));
		}
		let batch = s.parse(BATCH, JSON.parse(await readFile(file.slice(1), "utf8")));
		let answers = batch.map(({ sql, params }) => {
			let results = sqliteDb.prepare(sql).all(...params);
			let [counted] = sqliteDb.prepare("select changes() as changes").all() as {
				changes: number;
			}[];
			return { results, success: true, meta: { changes: Number(counted?.changes ?? 0) } };
		});
		let stdout = JSON.stringify(answers);
		return success({ code: 0, stdout, stderr: "", output: stdout });
	};

	return { db, exec, commands };
}
