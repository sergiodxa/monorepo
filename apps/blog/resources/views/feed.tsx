/**
 * View for the site home/feed page. Renders the author intro, an RSS link, and a
 * chronological "Activity" timeline of posts as an `h-feed` of `h-entry` rows, each an
 * activity row with an optional preview badge, notes and TILs read in place.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";

import { mf } from "@sdxc/microformats/ui";
import { gap, grid } from "@sdxc/u/layout";

import type { FeedViewModel } from "~/app/http/view-models/feed";
import type { Kind } from "~/app/models/kinds";

import { LISTING_ENTRIES, socialCardVersion } from "~/app/services/social-card";
import { ACTOR_ID } from "~/config/activitypub";
import { PROFILE } from "~/config/profile";
import { BlogLayout } from "~/resources/layouts/blog";
import { Activity } from "~/resources/views/feed/activity";
import { Intro } from "~/resources/views/feed/intro";

/**
 * Shapes the feed page model consumed by the view renderer.
 */
export namespace FeedView {
	/**
	 * One activity entry in the feed list.
	 */
	export interface ActivityItem {
		href: string;
		label: string;
		date: string;
		preview: boolean;
		/** Which emoji the row leads with; a bookmark's `href` is marked up as `u-bookmark-of`. */
		kind: Kind;
		/** A note's or TIL's content, read in the row with the date linking to `href`. */
		inline?: FeedViewModel.Inline;
	}

	/**
	 * Contains all data required to render the feed page.
	 */
	export interface Model {
		activity: Array<ActivityItem>;
	}
}

/**
 * Builds the feed page renderer used by the feed route response: the intro, the
 * subscription links, and the activity timeline as an `h-feed` of `h-entry` rows.
 */
export function FeedView() {
	return ({ model, assets }: { model: FeedView.Model; assets: DocumentAssets }) => (
		<BlogLayout
			assets={assets}
			title={PROFILE.name}
			description={PROFILE.summary}
			activePath="/"
			activity={ACTOR_ID}
			card={{
				path: "/",
				version: socialCardVersion(
					...model.activity
						.slice(0, LISTING_ENTRIES)
						.flatMap((item) => [item.href, item.label, item.date]),
				),
			}}
		>
			<main mix={[mf("h-feed"), grid(), gap(4)]}>
				<Intro />
				<Activity activity={model.activity} />
			</main>
		</BlogLayout>
	);
}
