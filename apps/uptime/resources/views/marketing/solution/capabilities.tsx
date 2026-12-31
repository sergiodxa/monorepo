/**
 * What an audience or use-case page says the product covers, as an un-carded list. Six run three
 * across and any other count two across, so no item sits alone on the last row.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Icon } from "@sdxc/icons";
import { viewReveal } from "@sdxc/ui/animations";
import { Feature, LandingHeader, LandingSection } from "@sdxc/ui/landing";

import type { MarketingContent } from "~/resources/content/marketing";

import InlineCode from "~/resources/components/inline-code";

namespace SolutionCapabilities {
	export interface Labels {
		badge: string;
		title: string;
		description: string;
		learnMore: string;
	}

	export interface Props {
		features: MarketingContent.Feature[];
		labels: SolutionCapabilities.Labels;
	}
}

/** Renders each capability, linked to its own page when it has one. */
export default function SolutionCapabilities(handle: Handle<SolutionCapabilities.Props>) {
	return () => {
		let { features, labels } = handle.props;
		let columns: 2 | 3 = features.length % 3 === 0 ? 3 : 2;

		return (
			<LandingSection id="capabilities" tone="tinted" mix={[viewReveal()]}>
				<LandingHeader>
					<LandingHeader.Eyebrow>{labels.badge}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{labels.title}</LandingHeader.Title>
					<LandingHeader.Description>{labels.description}</LandingHeader.Description>
				</LandingHeader>
				<Feature.Grid variant="list" columns={columns}>
					{features.map((feature) => (
						<Feature key={feature.title} href={feature.href}>
							{feature.icon ? (
								<Feature.Icon>
									<Icon name={feature.icon} size={20} strokeWidth={1.5} aria-hidden="true" />
								</Feature.Icon>
							) : null}
							<Feature.Title>{feature.title}</Feature.Title>
							<Feature.Description>
								<InlineCode text={feature.description} />
							</Feature.Description>
							{feature.href ? (
								<Feature.Action>
									<Feature.Link href={feature.href} data-rmx-prefetch="intent">
										{labels.learnMore}
									</Feature.Link>
								</Feature.Action>
							) : null}
						</Feature>
					))}
				</Feature.Grid>
			</LandingSection>
		);
	};
}
