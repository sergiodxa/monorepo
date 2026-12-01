/**
 * Covers the tutorial editor's public link: an edit links the saved post's public URL in full so
 * the author can open it in one click, while the new-tutorial form has no URL to link yet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRouter } from "remix/router";
import { describe, expect, test } from "vitest";

import { PlacementViewModel } from "~/app/http/view-models/cms/placement";
import { TutorialViewModel } from "~/app/http/view-models/cms/tutorials";
import { pageRenderer } from "~/app/test/renderer";
import routes from "~/routes/web";

import { CMSTutorialsActionView } from "./tutorials";

/** Renders the tutorial form through the renderer production hands the controller. */
async function renderForm(model: CMSTutorialsActionView.Props) {
	let router = createRouter({ middleware: pageRenderer() });

	router.get("/cms/tutorials/form", (ctx) => ctx.render(CMSTutorialsActionView, model));

	let response = await router.fetch(new Request("https://blog.test/cms/tutorials/form"));
	return await response.text();
}

describe("the tutorial editor's public link", () => {
	test("an edit links the tutorial's public URL", async () => {
		let html = await renderForm({
			...TutorialViewModel.edit({
				tutorial: { id: "t1", title: "A Tool", slug: "a-tool", published_at: null },
			}),
			placement: PlacementViewModel.form([]),
		});

		let href = routes.post.href({ postType: "tutorials", postSlug: "a-tool" });
		expect(html).toMatch(new RegExp(`<a [^>]*href="${href}"[^>]*>${href}</a>`));
	});

	test("a new tutorial has no public URL to link", async () => {
		let html = await renderForm({
			...TutorialViewModel.new({}),
			placement: PlacementViewModel.form([]),
		});

		expect(html).toContain("New tutorial");
		expect(html).not.toContain(`href="/tutorials/`);
	});
});
