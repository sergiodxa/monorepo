/**
 * Run with Bun by `thread.test.ts`: observes the codec-job scenarios under Bun and prints them
 * as one line of JSON, so the expectations stay in the Vitest file.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { observe } from "./observe.cases.js";

process.stdout.write(`${JSON.stringify(await observe())}\n`);
