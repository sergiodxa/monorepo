/**
 * Parsing and writing XML with this package against fast-xml-parser, @xmldom/xmldom, xml2js
 * and xmlbuilder2 on the cases in `cases.ts`, under Vitest while iterating. Run with
 * `vp test bench --run --project "packages (bench)" packages/xml/bench`; the README's table comes from
 * `bun run bench --only xml`, which times the same cases bundled.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { benchSuite } from "@sdxc/bench/vitest";

import { SUITE } from "./cases.js";

await benchSuite(SUITE, 1_500);
