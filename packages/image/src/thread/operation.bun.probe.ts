/**
 * Run with Bun by `operation.test.ts`: observes image operations on Bun's threads and prints
 * them as one line of JSON, so the expectations stay in the Vitest file.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { observe } from "./operation.cases.js";

process.stdout.write(`${JSON.stringify(await observe())}\n`);
