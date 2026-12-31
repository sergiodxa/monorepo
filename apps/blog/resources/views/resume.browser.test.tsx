/**
 * Tests the résumé's layout in a real browser: a project's figures stay inside its card, however
 * many words a language needs for them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, onTestFinished, test } from "vitest";

import { resumeFor } from "~/app/services/resume";
import { openPage } from "~/app/test/page-frame";
import { renderPage } from "~/app/test/stories";
import { ResumeView } from "~/resources/views/resume";

test.each([320, 768, 1280])("keeps a project's figures in its card at %ipx", async (width) => {
	let resume = resumeFor("en");
	let openSource = resume.openSource.map((project) => ({
		...project,
		metric: "More than 1.6 million downloads every month and more than 2.3 thousand stars",
	}));
	let page = await openPage(renderPage(ResumeView, { resume: { ...resume, openSource } }), width);
	onTestFinished(page.close);
	let cards = page.document.querySelectorAll('[aria-labelledby="open-source"] li');

	expect(cards.length).toBeGreaterThan(0);
	for (let card of cards) expect(card.scrollWidth).toBeLessThanOrEqual(card.clientWidth);
});
