/**
 * Stories of the page a reader writes filters on: with filters, with none, previewing one that
 * catches posts and one that catches none, refused, and on a plan that writes none.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle } from "remix/component";

import type { RulesPage as RulesPageView } from "~/resources/views/settings/rules";

import {
	STORY_INTL,
	STORY_LOCALE,
	STORY_SIDEBAR,
	StoryApp,
	storyEntries,
} from "~/app/test/stories";
import { STORY_FEEDS, storyItem } from "~/app/test/story-library";
import { STORY_RULES } from "~/app/test/story-settings";
import RulesPage from "~/resources/views/settings/rules";
import SettingsPage from "~/resources/views/settings/settings";
import routes from "~/routes/web";

export const frames = STORY_SIDEBAR;

/** A filter still being typed. */
const CANDIDATE = { feedId: "feed_harbor", field: "title", value: "ferry", action: "flag" };

/** The filters' whole page, as its controller assembles it. */
function Rules(handle: Handle<Partial<RulesPageView.Props> & { nav?: boolean }>) {
	return () => {
		let { nav, ...page } = handle.props;
		return (
			<StoryApp heading={STORY_INTL.t("rules.heading")} path={routes.settings.href()}>
				<SettingsPage intl={STORY_INTL} current="filters" filters nav={nav}>
					<RulesPage
						intl={STORY_INTL}
						locale={STORY_LOCALE}
						held={STORY_RULES}
						feeds={STORY_FEEDS}
						entitled
						changesFilters
						changesPosts
						note={null}
						candidate={null}
						preview={null}
						entries={[]}
						saving
						returnTo={routes.rules.index.href()}
						{...page}
					/>
				</SettingsPage>
			</StoryApp>
		);
	};
}

export default {
	filters: () => <Rules />,
	none: () => <Rules held={[]} />,
	preview: () => (
		<Rules
			candidate={CANDIDATE}
			preview={{ ok: true, scanned: 200, matched: 1, items: [storyItem()], feeds: [] }}
			entries={storyEntries([storyItem()])}
		/>
	),
	previewWithoutMatches: () => (
		<Rules
			candidate={{ ...CANDIDATE, value: "submarine", action: "drop" }}
			preview={{ ok: true, scanned: 200, matched: 0, items: [], feeds: [] }}
		/>
	),
	created: () => (
		<Rules note={{ message: STORY_INTL.t("rules.notice.created"), color: "success" }} />
	),
	refused: () => (
		<Rules note={{ message: STORY_INTL.t("rules.notice.invalidValue"), color: "danger" }} />
	),
	notOnThePlan: () => <Rules held={[]} entitled={false} />,
	supportVisit: () => <Rules nav={false} changesFilters={false} changesPosts={false} />,
} satisfies Stories;
