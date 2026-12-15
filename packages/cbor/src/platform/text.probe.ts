/**
 * Run with Bun by `text.test.ts`: resolves `#platform/text` under Bun's own conditions, encodes
 * every shared case and prints the variant and what each case observed as JSON, so the
 * expectations stay in the Vitest file.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import platform from "#platform/text";

import { TEXT_CASES, throughEncode } from "./text.cases.js";

let observed = TEXT_CASES.map((entry) => throughEncode(entry));

process.stdout.write(JSON.stringify({ variant: platform.variant, observed }));
