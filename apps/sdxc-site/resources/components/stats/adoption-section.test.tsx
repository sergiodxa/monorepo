/**
 * The adoption section's count of packages deps.dev has never answered for, which reads as a
 * sentence for one package and for several.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { expect, test } from "vitest";

import { STORY_ADOPTION } from "~/app/test/stats-stories";
import AdoptionSection from "~/resources/components/stats/adoption-section";

/** The section's markup with these packages missing from deps.dev. */
function rendered(missing: string[]): Promise<string> {
	return renderToString(<AdoptionSection snapshot={{ ...STORY_ADOPTION, missing }} />);
}

test("one missing package is written in the singular", async () => {
	expect(await rendered(["jobs"])).toContain("1 package is not on deps.dev yet.");
});

test("several missing packages are counted", async () => {
	expect(await rendered(["jobs", "result"])).toContain("2 packages are not on deps.dev yet.");
});
