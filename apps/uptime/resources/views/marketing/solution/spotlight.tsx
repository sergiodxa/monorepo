/**
 * The one capability an audience or use-case page argues in full: checkable facts and a link
 * beside the product scene that shows it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { ArrowRightIcon } from "@sdxc/icons";
import { vstack } from "@sdxc/u/layout";
import { LinkButton } from "@sdxc/ui";
import { viewReveal } from "@sdxc/ui/animations";
import { CheckList, CheckRow, FeatureBand, LandingHeader } from "@sdxc/ui/landing";

import type { MarketingContent } from "~/resources/content/marketing";

namespace SolutionSpotlight {
	export interface Props {
		spotlight: MarketingContent.Spotlight;
		/** The scene the spotlight names. */
		media: RemixNode;
	}
}

/** Renders the spotlight's copy beside its scene. */
export default function SolutionSpotlight(handle: Handle<SolutionSpotlight.Props>) {
	return () => {
		let { media, spotlight } = handle.props;

		return (
			<FeatureBand id="spotlight" layout="split" lean="media" mix={[viewReveal()]}>
				<FeatureBand.Copy>
					<LandingHeader>
						<LandingHeader.Eyebrow>{spotlight.eyebrow}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{spotlight.title}</LandingHeader.Title>
						<LandingHeader.Description>{spotlight.description}</LandingHeader.Description>
					</LandingHeader>
					<div mix={[vstack({ gap: 6, align: "start" })]}>
						<CheckList>
							{spotlight.points.map((point) => (
								<CheckRow key={point}>{point}</CheckRow>
							))}
						</CheckList>
						<LinkButton href={spotlight.href} prefetch="intent" color="neutral" variant="outline">
							{spotlight.linkLabel}
							<ArrowRightIcon size={16} strokeWidth={1.5} aria-hidden="true" />
						</LinkButton>
					</div>
				</FeatureBand.Copy>
				<FeatureBand.Media>{media}</FeatureBand.Media>
			</FeatureBand>
		);
	};
}
