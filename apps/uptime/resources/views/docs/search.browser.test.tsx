/**
 * Lays the documentation's search page out in a real browser, where the popular guides that
 * follow an empty answer have to keep their distance from what is above them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";

import DocsSearchView from "~/resources/views/docs/search";

import "@sdxc/ui/reset.css";
import "@sdxc/ui/theme.css";
import "~/resources/css/colors.css";

/** Answers each key with itself; the layout asked about here does not depend on the words. */
const T = ((key: string) => key) as unknown as Translate;

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

test.each(["", "fax machine"])("sets the popular guides apart when asked %j", (query) => {
	mounted = render(
		<main>
			<DocsSearchView query={query} results={[]} popular={[]} t={T} />
		</main>,
	);
	let popular = mounted.$('[data-slot="next-steps"]')!;
	let above = popular.previousElementSibling!;

	expect(
		popular.getBoundingClientRect().top - above.getBoundingClientRect().bottom,
	).toBeGreaterThanOrEqual(24);
});
