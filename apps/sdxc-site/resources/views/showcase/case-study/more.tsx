/**
 * A case study's closing band, which leads back to the rest of the showcase.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { LinkButton } from "@sdxc/ui";

import { showcaseHref } from "~/app/services/case-studies";
import SectionBlock from "~/resources/components/section-block";

/** The way back to the showcase. */
export default function CaseStudyMore(_handle: Handle) {
	return () => {
		return (
			<SectionBlock id="more" title="See more in the showcase" tone="grid" align="center">
				<p>Every item has a case study like this one, from the apps in production to each demo.</p>
				<LinkButton href={showcaseHref()} color="neutral" variant="outline">
					Back to the showcase
				</LinkButton>
			</SectionBlock>
		);
	};
}
