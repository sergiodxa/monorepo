/**
 * The question of somebody hurt opens on leaving them for later, and offers to go together only when nobody else is
 * being walked.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { expect, test } from "vitest";

import { LANGUAGES, translatorFor } from "~/app/services/play/language";

import { HurtMenu } from "./hurt-menu";

test.each(LANGUAGES)("in %s it opens on the answer that changes nothing", async (language) => {
	let t = translatorFor(language);
	let shown = (canCome: boolean) =>
		renderToString(<HurtMenu id="h" t={t} who="adventurer-3" pay={260} canCome={canCome} />);
	let buttons = (await shown(true)).match(/<button[^>]*>/g) ?? [];
	expect(buttons).toHaveLength(2);
	expect(buttons[0]).toContain("autofocus");
	expect(await shown(true)).toContain("260");
	expect((await shown(false)).match(/<button[^>]*>/g)).toHaveLength(1);
});
