/**
 * The picture a case study opens with, as wide as the article and its rail below it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { border } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { is, maxIs, p } from "@sdxc/u/size";

import type { ShowcaseItem } from "~/app/services/case-studies";

import { ShowcaseScreenshot } from "~/resources/components/showcase-gallery";
import { CASE_STUDY_WIDTH } from "~/resources/views/showcase/case-study/width";

namespace CaseStudyCover {
	export interface Props {
		cover: NonNullable<ShowcaseItem["cover"]>;
	}
}

/** The cover, fetched ahead of the page's other images. */
export default function CaseStudyCover(handle: Handle<CaseStudyCover.Props>) {
	return () => {
		let { cover } = handle.props;

		return (
			<div mix={[is("100%"), maxIs(CASE_STUDY_WIDTH), p(0, 4)]}>
				<ShowcaseScreenshot
					id="cover"
					src={cover.src}
					alt={cover.alt}
					width={cover.width}
					height={cover.height}
					fetchpriority="high"
					mix={[
						border({ width: 1, color: "neutral" }),
						raw({
							display: "block",
							inlineSize: "100%",
							blockSize: "auto",
							borderRadius: "var(--ui-radius-xl, 1rem)",
							boxShadow: "0 24px 60px -32px color-mix(in oklch, CanvasText 35%, transparent)",
						}),
					]}
				/>
			</div>
		);
	};
}
