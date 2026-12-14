/**
 * Run with Bun by `threaded.test.ts`: writes documents with their image work on Bun's threads
 * and inline, and prints what it saw as one line of JSON, so the expectations stay in Vitest.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { observe } from "./threaded.cases.js";

process.stdout.write(`${JSON.stringify(await observe())}\n`);
