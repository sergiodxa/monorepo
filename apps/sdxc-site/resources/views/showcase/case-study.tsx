/**
 * One showcase item's case study, from its headline to what it is built with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { toRemix } from "@sdxc/markdown/remix";
import { vstack } from "@sdxc/u/layout";
import { is } from "@sdxc/u/size";

import type { Anchor } from "~/app/services/article";
import type { ShowcaseItem } from "~/app/services/case-studies";
import type { ShowcaseUsage } from "~/scripts/showcase-usage";

import CaseStudyBuiltWith from "~/resources/views/showcase/case-study/built-with";
import CaseStudyCover from "~/resources/views/showcase/case-study/cover";
import CaseStudyHero from "~/resources/views/showcase/case-study/hero";
import CaseStudyMore from "~/resources/views/showcase/case-study/more";
import CaseStudyStory from "~/resources/views/showcase/case-study/story";

namespace CaseStudyView {
	export interface Props {
		/** The case study's Markdown, parsed. */
		document: Parameters<typeof toRemix>[0];
		item: ShowcaseItem;
		usage: ShowcaseUsage;
		/** The sections the rail lists. */
		anchors: Anchor[];
	}
}

/** The bands of the page, leaving out the ones the item has nothing for. */
export default function CaseStudyView(handle: Handle<CaseStudyView.Props>) {
	return () => {
		let { anchors, document, item, usage } = handle.props;

		return (
			<main mix={[vstack({ align: "center" }), is("100%")]}>
				<CaseStudyHero item={item} />
				{item.cover === null ? null : <CaseStudyCover cover={item.cover} />}
				<CaseStudyStory document={document} item={item} usage={usage} anchors={anchors} />
				{usage.packages.length > 0 ? <CaseStudyBuiltWith usage={usage} /> : null}
				<CaseStudyMore />
			</main>
		);
	};
}
