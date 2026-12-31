/**
 * A standing page between the site's bar and footer, short, and dated under a long title.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_SEARCH_FRAMES, StoryPage } from "~/app/test/stories";
import PageLayout from "~/resources/layouts/page";
import routes from "~/routes/web";

export const frames = STORY_SEARCH_FRAMES;

export default {
	usual: () => (
		<StoryPage>
			<PageLayout
				eyebrow="Philosophy"
				title="Small packages, one idea each"
				description="What the collection is for, and what it leaves out."
				activePath={routes.philosophy.href()}
			>
				<h2>One idea</h2>
				<p>A package does one thing, so a reader can hold the whole of it at once.</p>
				<ul>
					<li>It installs alone.</li>
					<li>It is documented alone.</li>
				</ul>
			</PageLayout>
		</StoryPage>
	),
	datedWithLongTitle: () => (
		<StoryPage>
			<PageLayout
				eyebrow="Security"
				title="Reporting a vulnerability in any of the packages, whichever one you found it in"
				description="Where to write, what to send along, how long an answer takes, and what happens between the report and the release that fixes it."
				lastUpdated="2026-10-08"
				activePath={routes.security.href()}
			>
				<p>Write to the address below rather than opening an issue.</p>
			</PageLayout>
		</StoryPage>
	),
} satisfies Stories;
