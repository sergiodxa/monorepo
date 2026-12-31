/**
 * The bar above every page: on the landing and in the docs shell, with its menu open on a narrow
 * screen, and with the search dialog open on a blank box and on a query.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories, StoryFrames } from "@sdxc/stories";

import { STORY_SEARCH_FRAMES, StoryPage } from "~/app/test/stories";
import SiteHeader from "~/resources/components/site-header";
import routes from "~/routes/web";

export const frames = STORY_SEARCH_FRAMES satisfies StoryFrames;

export default {
	landing: () => (
		<StoryPage siteFooter={false}>
			<SiteHeader activePath={routes.home.href()} />
		</StoryPage>
	),
	docs: () => (
		<StoryPage siteFooter={false}>
			<SiteHeader activePath={routes.docs.index.href()} docs />
		</StoryPage>
	),
	menuOpen: () => (
		<StoryPage siteFooter={false} press='[data-slot="site-header-menu-button"]'>
			<SiteHeader activePath={routes.home.href()} />
		</StoryPage>
	),
	searchOpen: () => (
		<StoryPage siteFooter={false}>
			<div data-story-press="[data-search-trigger]">
				<SiteHeader activePath={routes.home.href()} />
			</div>
		</StoryPage>
	),
	searchOpenWithQuery: () => (
		<StoryPage siteFooter={false}>
			<div data-story-press="[data-search-trigger]">
				<SiteHeader activePath={routes.search.href()} searchQuery="cookies" />
			</div>
		</StoryPage>
	),
} satisfies Stories;
