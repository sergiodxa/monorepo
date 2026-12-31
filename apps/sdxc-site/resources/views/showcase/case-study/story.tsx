/**
 * The body of a case study: the article as it was written, with the facts about the item beside
 * it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { toRemix } from "@sdxc/markdown/remix";
import { raw } from "@sdxc/u/general";
import { gap, grid, gridTemplate } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { is, maxIs, p } from "@sdxc/u/size";
import { Typeset } from "@sdxc/ui";

import type { Anchor } from "~/app/services/article";
import type { ShowcaseItem } from "~/app/services/case-studies";
import type { ShowcaseUsage } from "~/scripts/showcase-usage";

import { DOCS_COMPONENTS } from "~/resources/components/markdown-components";
import CaseStudyFigure from "~/resources/views/showcase/case-study/figure";
import CaseStudyRail from "~/resources/views/showcase/case-study/rail";
import { CASE_STUDY_WIDTH } from "~/resources/views/showcase/case-study/width";

namespace CaseStudyStory {
	export interface Props {
		/** The case study's Markdown, parsed. */
		document: Parameters<typeof toRemix>[0];
		item: ShowcaseItem;
		usage: ShowcaseUsage;
		anchors: Anchor[];
	}
}

/** The article and its rail, side by side where the screen has room. */
export default function CaseStudyStory(handle: Handle<CaseStudyStory.Props>) {
	return () => {
		let { anchors, document, item, usage } = handle.props;

		return (
			<div
				mix={[
					is("100%"),
					maxIs(CASE_STUDY_WIDTH),
					p(16, 4),
					grid(),
					gap(12),
					media("(min-width: 64rem)", gridTemplate({ columns: "minmax(0, 1fr) 16rem" })),
				]}
			>
				<article id="case-study" mix={[raw({ minInlineSize: 0, maxInlineSize: "46rem" })]}>
					<Typeset preset="docs">
						{toRemix(document, { components: { ...DOCS_COMPONENTS, image: CaseStudyFigure } })}
					</Typeset>
				</article>
				<CaseStudyRail item={item} usage={usage} anchors={anchors} />
			</div>
		);
	};
}
