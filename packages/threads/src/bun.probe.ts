/**
 * Runs the pool's scenarios under Bun, whose `bun` condition selects the Web Worker variant,
 * and prints what it saw as one line of JSON for `bun.test.ts` to assert.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { observe } from "./pool.cases.js";

process.stdout.write(
	`${JSON.stringify(await observe(new URL("./jobs.cases.ts", import.meta.url)))}\n`,
);
