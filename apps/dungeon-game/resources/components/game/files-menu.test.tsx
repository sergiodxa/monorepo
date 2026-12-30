/**
 * The window of the files says how every copy went, in every language, and has nothing to copy in a
 * browser without games.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { describe, expect, test } from "vitest";

import { LANGUAGES, translatorFor } from "~/app/services/play/language";

import { FilesMenu } from "./files-menu";

describe.each(LANGUAGES)("in %s", (language) => {
	let t = translatorFor(language);

	test.each(["broken", "newer", "ended", "full", "press", "copied", "placed"] as const)(
		"says in words that a file is %s",
		async (news) => {
			let html = await renderToString(<FilesMenu id="files" t={t} hasGames news={news} />);
			expect(html).toContain(t(`games.news.${news}`));
		},
	);
});

test("a browser without games can only bring one", async () => {
	let html = await renderToString(
		<FilesMenu id="files" t={translatorFor("es")} hasGames={false} news={null} />,
	);
	let idle = [...html.matchAll(/<button[^>]*aria-disabled[^>]*>/g)].map(([button]) => button);

	expect(idle).toHaveLength(1);
	expect(idle[0]).toContain('value="copy-game"');
	expect(html).toContain('value="place-game"');
});
