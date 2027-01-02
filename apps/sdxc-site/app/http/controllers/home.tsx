/**
 * `GET /` — the landing page. The whole page is one markdown file rendered through the
 * site's tag components, so editing the pitch is editing that file. The parse runs per
 * request: work in the worker's global scope fails upload validation.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import { withBundleCache } from "~/app/http/caching";
import { homeSchema } from "~/app/initializers/seo";
import { readContent } from "~/app/services/content";
import { LANDING_COMPONENTS } from "~/resources/components/landing";
import { releaseTags } from "~/resources/components/release-pin";
import RuntimeShowcase from "~/resources/components/runtime-showcase";
import SiteHeader from "~/resources/components/site-header";
import { sponsorTags } from "~/resources/components/sponsors";
import homeSource from "~/resources/content/home.md?raw";
import DocumentLayout from "~/resources/layouts/document";
import MarketingView from "~/resources/views/marketing";
import routes from "~/routes/web";

/** The one-sentence summary search results and link previews show. */
const DESCRIPTION =
	"Small TypeScript packages built on web standards: Request and Response in, typed values out, and no framework underneath unless you ask for one.";

export default createAction(routes.home, async (ctx) => {
	let content = readContent(homeSource);

	if (isFailure(content)) {
		ctx.log.fail(content.error, { line: content.error.position?.start.line ?? null });
		throw content.error;
	}

	return await withBundleCache(ctx.request, () =>
		ctx.render(
			<DocumentLayout
				assets={ctx.assets}
				title="sdxc"
				description={DESCRIPTION}
				canonical={ctx.url.href}
				schema={homeSchema()}
			>
				<SiteHeader activePath={routes.home.href()} />

				<MarketingView
					document={content.data}
					components={{
						...LANDING_COMPONENTS,
						...sponsorTags(),
						...releaseTags(),
						"runtime-showcase": RuntimeShowcase,
					}}
				/>
			</DocumentLayout>,
		),
	);
});
