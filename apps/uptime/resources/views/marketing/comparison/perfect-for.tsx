/**
 * The kind of team a comparison is decided for, in one quiet band.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { justify } from "@sdxc/u/layout";
import { viewReveal } from "@sdxc/ui/animations";
import { CheckList, CheckRow, LandingHeader, LandingSection } from "@sdxc/ui/landing";

import type { MarketingContent } from "~/resources/content/marketing";

namespace ComparisonPerfectFor {
	export interface Props {
		perfectFor: NonNullable<MarketingContent.ComparisonPage["perfectFor"]>;
	}
}

/** Renders who the product suits and the facts that say so. */
export default function ComparisonPerfectFor(handle: Handle<ComparisonPerfectFor.Props>) {
	return () => {
		let { perfectFor } = handle.props;

		return (
			<LandingSection tone="tinted" inset spacing="compact" mix={[viewReveal()]}>
				<LandingHeader layout="center">
					<LandingHeader.Title>{perfectFor.title}</LandingHeader.Title>
					<LandingHeader.Description>{perfectFor.description}</LandingHeader.Description>
				</LandingHeader>
				{perfectFor.highlights.length > 0 ? (
					<CheckList orientation="horizontal" mix={[justify("center")]}>
						{perfectFor.highlights.map((item) => (
							<CheckRow key={item}>{item}</CheckRow>
						))}
					</CheckList>
				) : null}
			</LandingSection>
		);
	};
}
