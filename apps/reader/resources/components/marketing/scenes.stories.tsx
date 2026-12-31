/**
 * Stories of the small scenes that each show one thing the app does, cropped the way a feature's
 * card holds them, and all of them in Spanish.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle, RemixNode } from "remix/component";

import { gap, grid } from "@sdxc/u/layout";
import { maxIs, p } from "@sdxc/u/size";

import { STORY_T, STORY_T_ES, StoryBand } from "~/app/test/stories";
import {
	AgentsScene,
	ArticleScene,
	CadenceScene,
	DataScene,
	FiltersScene,
	NotifyScene,
	OrganizeScene,
	SearchScene,
} from "~/resources/components/marketing/scenes";

/** A scene at the width a page's column gives it. */
function StoryScene(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<StoryBand>
			<div mix={[p(6), maxIs("36rem")]}>{handle.props.children}</div>
		</StoryBand>
	);
}

export default {
	cadence: () => (
		<StoryScene>
			<CadenceScene t={STORY_T} framed />
		</StoryScene>
	),
	filters: () => (
		<StoryScene>
			<FiltersScene t={STORY_T} framed />
		</StoryScene>
	),
	search: () => (
		<StoryScene>
			<SearchScene t={STORY_T} framed />
		</StoryScene>
	),
	article: () => (
		<StoryScene>
			<ArticleScene t={STORY_T} framed />
		</StoryScene>
	),
	notify: () => (
		<StoryScene>
			<NotifyScene t={STORY_T} framed />
		</StoryScene>
	),
	organize: () => (
		<StoryScene>
			<OrganizeScene t={STORY_T} framed />
		</StoryScene>
	),
	data: () => (
		<StoryScene>
			<DataScene t={STORY_T} framed />
		</StoryScene>
	),
	agents: () => (
		<StoryScene>
			<AgentsScene t={STORY_T} framed />
		</StoryScene>
	),
	inSpanish: () => (
		<StoryBand spanish>
			<div mix={[p(6), maxIs("36rem"), grid(), gap(6)]}>
				<CadenceScene t={STORY_T_ES} framed />
				<FiltersScene t={STORY_T_ES} framed />
				<SearchScene t={STORY_T_ES} framed />
				<ArticleScene t={STORY_T_ES} framed />
				<NotifyScene t={STORY_T_ES} framed />
				<OrganizeScene t={STORY_T_ES} framed />
				<DataScene t={STORY_T_ES} framed />
				<AgentsScene t={STORY_T_ES} framed />
			</div>
		</StoryBand>
	),
} satisfies Stories;
