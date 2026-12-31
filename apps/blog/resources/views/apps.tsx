/**
 * View for `/apps`: a short page opener, then each shipped product as its own band — copy
 * on one side, screenshots or a product window on the other, sides alternating so the page
 * reads as a tour. Renders in either language from the same structured page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";

import { vstack } from "@sdxc/u/layout";
import { minIs } from "@sdxc/u/size";

import type { AppsPage } from "~/app/services/apps-page";

import { BlogLayout } from "~/resources/layouts/blog";
import { AppBand } from "~/resources/views/apps/app-band";
import { Hero } from "~/resources/views/apps/hero";
import routes from "~/routes/web";

/**
 * Types used by the `/apps` renderer.
 */
export namespace AppsView {
	/** Data required to render the page. */
	export interface Model {
		page: AppsPage;
	}
}

/**
 * The page.
 *
 * @returns View function rendering `/apps` in the page's language.
 */
export function AppsView() {
	return ({ model, assets }: { model: AppsView.Model; assets: DocumentAssets }) => {
		let { page } = model;

		return (
			<BlogLayout
				assets={assets}
				locale={page.locale}
				title={page.title}
				description={page.description}
				activePath={routes.apps.href()}
				translated
				wide
			>
				<main mix={[vstack({ gap: 0, align: "stretch" }), minIs(0)]}>
					<Hero page={page} />
					{page.apps.map((app, index) => (
						<AppBand key={app.id} app={app} page={page} index={index} />
					))}
				</main>
			</BlogLayout>
		);
	};
}
