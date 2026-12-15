/**
 * Run with Bun by `escape.test.ts`: resolves `#platform/escape` under Bun's own conditions,
 * escapes every shared case and prints the variant and what each case wrote as JSON, so the
 * expectations stay in the Vitest file.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import platform from "#platform/escape";

import { observe } from "./escape.cases.js";

process.stdout.write(
	JSON.stringify({ variant: platform.variant, observed: observe(platform.escapeMarkup) }),
);
