/**
 * Run with Bun by `threaded.test.ts`: observes WebP jobs on Bun's threads and prints them as
 * one line of JSON, so the expectations stay in the Vitest file.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { observe } from "./threaded.cases.js";

process.stdout.write(`${JSON.stringify(await observe())}\n`);
