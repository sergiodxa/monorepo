/**
 * The help area as a story draws it: a page beside the tree of guides, at the address it has, in
 * either language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { TableOfContents } from "@sdxc/ui";
import type { Handle, RemixNode } from "remix/component";

import type { DocBody } from "~/resources/docs/blocks";
import type { DocSlug } from "~/resources/docs/registry";

import {
	STORY_INTL,
	STORY_INTL_ES,
	STORY_LOCALE,
	STORY_LOCALE_ES,
	STORY_T,
	STORY_T_ES,
	StoryPage,
} from "~/app/test/stories";
import { docsFigures } from "~/resources/docs/figures";
import { docHref, findDocPage } from "~/resources/docs/registry";
import DocsLayout from "~/resources/layouts/docs";
import HelpFeedback from "~/resources/views/docs/feedback";
import HelpPage from "~/resources/views/docs/page";
import routes from "~/routes/web";

/** What a guide's body is handed, in English and in Spanish. */
export const STORY_GUIDE: DocBody.Props = {
	t: STORY_T,
	figures: docsFigures(STORY_LOCALE),
	locale: STORY_LOCALE,
};

/** {@link STORY_GUIDE} for a body written in Spanish. */
export const STORY_GUIDE_ES: DocBody.Props = {
	t: STORY_T_ES,
	figures: docsFigures(STORY_LOCALE_ES),
	locale: STORY_LOCALE_ES,
};

namespace StoryHelp {
	export interface Props {
		/** The page being read, which lights its row in the tree. */
		path?: string;
		spanish?: boolean;
		toc?: TableOfContents.Item[];
		footer?: RemixNode;
		children: RemixNode;
	}
}

/** A page of the help area inside its layout. */
export function StoryHelp(handle: Handle<StoryHelp.Props>) {
	return () => {
		let { children, footer, path = routes.docs.index.href(), spanish, toc } = handle.props;
		return (
			<StoryPage locale={spanish ? STORY_LOCALE_ES : STORY_LOCALE}>
				<DocsLayout
					t={spanish ? STORY_T_ES : STORY_T}
					isSignedIn={false}
					activePath={path}
					toc={toc}
					footer={footer}
				>
					{children}
				</DocsLayout>
			</StoryPage>
		);
	};
}

namespace StoryGuide {
	export interface Props {
		slug: DocSlug;
		toc: TableOfContents.Item[];
		spanish?: boolean;
		/** Whether the reader just said how the page did. */
		sent?: boolean;
		/** The guide's own body. */
		children: RemixNode;
	}
}

/** A guide as a reader opens it: its title, its body and the vote under it. */
export function StoryGuide(handle: Handle<StoryGuide.Props>) {
	return () => {
		let { children, sent = false, slug, spanish = false, toc } = handle.props;
		let page = findDocPage(slug);
		if (!page) throw new Error(`There is no guide called ${slug}`);
		let t = spanish ? STORY_T_ES : STORY_T;
		return (
			<StoryHelp
				path={docHref(slug)}
				spanish={spanish}
				toc={toc}
				footer={<HelpFeedback t={t} path={docHref(slug)} sent={sent} />}
			>
				<HelpPage
					t={t}
					intl={spanish ? STORY_INTL_ES : STORY_INTL}
					locale={spanish ? STORY_LOCALE_ES : STORY_LOCALE}
					page={page}
				>
					{children}
				</HelpPage>
			</StoryHelp>
		);
	};
}
