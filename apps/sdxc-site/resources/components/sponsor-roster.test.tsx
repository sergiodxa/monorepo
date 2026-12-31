/**
 * The counts on the sponsors page read as sentences whether one person or many funded the work.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";

import { renderToString } from "remix/component/server";
import { describe, expect, test } from "vitest";

import { storySponsors } from "~/app/test/stories";
import { PastSponsors, sponsorRosterTags } from "~/resources/components/sponsor-roster";

/** The text a reader sees, with the comments the renderer sets between two texts removed. */
async function textOf(node: RemixNode): Promise<string> {
	let html = await renderToString(node);
	return html.replaceAll(/<!--.*?-->/g, "").replaceAll(/\s+/g, " ");
}

/** The link under the window of current sponsors. */
function footer(past: number): Promise<string> {
	let { "current-sponsors": CurrentSponsors } = sponsorRosterTags({
		current: storySponsors(1),
		past: storySponsors(past),
	});
	if (!CurrentSponsors) throw new Error("The current-sponsors tag is missing");
	return textOf(<CurrentSponsors />);
}

describe("sponsor counts", () => {
	test("one past sponsor is written in the singular", async () => {
		expect(await footer(1)).toContain("And 1 past sponsor, below");
		expect(await textOf(<PastSponsors sponsors={storySponsors(1)} />)).toContain(
			"One sponsor has funded this work before.",
		);
	});

	test("several past sponsors are counted", async () => {
		expect(await footer(3)).toContain("And 3 past sponsors, below");
		expect(await textOf(<PastSponsors sponsors={storySponsors(3)} />)).toContain(
			"3 people and teams have funded this work before.",
		);
	});
});
