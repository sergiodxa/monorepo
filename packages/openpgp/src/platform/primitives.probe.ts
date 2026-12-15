/**
 * Runs every primitives case through `#platform/primitives` under Bun and prints the variant
 * it resolved and each answer as JSON, so the Vitest suite on Node can assert Bun's outcomes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import platform from "#platform/primitives";

import { PRIMITIVES_CASES } from "./primitives.cases.js";

let computed = [];
for (let entry of PRIMITIVES_CASES) computed.push(await entry.run(platform));

process.stdout.write(JSON.stringify({ variant: platform.variant, computed }));
