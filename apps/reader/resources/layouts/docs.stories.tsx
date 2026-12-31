/**
 * Stories of the layout around the help: its tree of guides beside a page, and the drawer that holds
 * the tree on a phone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { DocsPageHeader } from "@sdxc/ui/docs";

import { STORY_LOCALE, STORY_T, StoryPage, StoryPress } from "~/app/test/stories";
import { docHref } from "~/resources/docs/registry";
import DocsLayout from "~/resources/layouts/docs";

export default {
	shortPage: () => (
		<StoryPage locale={STORY_LOCALE}>
			<DocsLayout t={STORY_T} isSignedIn activePath={docHref("saving")}>
				<DocsPageHeader>
					<DocsPageHeader.Title>Save a post for later</DocsPageHeader.Title>
				</DocsPageHeader>
				<p>A saved post stays until you take it out, whatever happens to its feed.</p>
			</DocsLayout>
		</StoryPage>
	),
	menuOnAPhone: () => (
		<StoryPage locale={STORY_LOCALE}>
			<StoryPress selector='[data-slot="docs-menu"] button'>
				<DocsLayout t={STORY_T} isSignedIn={false} activePath={docHref("folders")}>
					<DocsPageHeader>
						<DocsPageHeader.Title>Group feeds in folders</DocsPageHeader.Title>
					</DocsPageHeader>
					<p>A folder reads its feeds as one stream.</p>
				</DocsLayout>
			</StoryPress>
		</StoryPage>
	),
} satisfies Stories;
