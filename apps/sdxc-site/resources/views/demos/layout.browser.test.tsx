/**
 * Holds a landing's lists to the markers the page leaves room for, which the site's reset takes
 * off every list that asks for none.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { demoLandingPage } from "~/app/test/demo-stories";
import { openDemo } from "~/app/test/demo-window";
import overprint from "~/resources/views/demos/overprint/index";

import "@sdxc/ui/reset.css";
import "@sdxc/ui/theme.css";

test("an Overprint ticket marks each thing it includes", async () => {
	let screen = await openDemo(await demoLandingPage(overprint, "overprint"), "");
	let items = [...screen.querySelectorAll("li")].filter(
		(item) => item.textContent === "Both stages, all day",
	);

	expect(items).toHaveLength(3);
	for (let item of items) expect(getComputedStyle(item).listStyleType).toBe("disc");
});
