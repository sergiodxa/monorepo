/**
 * Live example for the chapter variants of `LandingHeader`: a split header with its lead
 * beside the title, a two-tone statement with a subtitle, and a header row that ends in a
 * "See all" action.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ArrowRightIcon } from "@sdxc/icons";
import { LinkButton } from "@sdxc/ui";
import { LandingHeader, LandingSection } from "@sdxc/ui/landing";

/** The source the page shows, matching the markup below. */
const CODE = `<LandingHeader layout="split">
	<LandingHeader.Eyebrow>Observability</LandingHeader.Eyebrow>
	<LandingHeader.Title>Know what every function did, and why</LandingHeader.Title>
	<LandingHeader.Description>…</LandingHeader.Description>
</LandingHeader>

<LandingHeader>
	<LandingHeader.Title tone="statement">
		<strong>Status pages that load first.</strong> Even when your app is down.
		<LandingHeader.Subtitle>Every page in under a second.</LandingHeader.Subtitle>
	</LandingHeader.Title>
</LandingHeader>

<LandingHeader>
	<LandingHeader.Title>Flagship training</LandingHeader.Title>
	<LandingHeader.Action>
		<LinkButton href="/courses" variant="ghost">See all</LinkButton>
	</LandingHeader.Action>
</LandingHeader>`;

/** What the preview registry reads: the title, the source to show, and the bands to draw. */
export default {
	title: "Split, statement and header action",
	code: CODE,
	flush: true,
	viewports: true,
	render: () => (
		<>
			<LandingSection spacing="compact">
				<LandingHeader layout="split">
					<LandingHeader.Eyebrow>Observability</LandingHeader.Eyebrow>
					<LandingHeader.Title>Know what every function did, and why</LandingHeader.Title>
					<LandingHeader.Description>
						Traces, logs and metrics for every request, grouped by the deploy that served it.
					</LandingHeader.Description>
				</LandingHeader>
			</LandingSection>
			<LandingSection spacing="compact" ruled>
				<LandingHeader>
					<LandingHeader.Title tone="statement">
						<strong>Status pages that load first.</strong> Even when your app is down.
						<LandingHeader.Subtitle>Every page in under a second.</LandingHeader.Subtitle>
					</LandingHeader.Title>
				</LandingHeader>
			</LandingSection>
			<LandingSection spacing="compact" ruled>
				<LandingHeader>
					<LandingHeader.Title>Flagship training</LandingHeader.Title>
					<LandingHeader.Action>
						<LinkButton href="#courses" variant="ghost" color="neutral">
							See all
							<ArrowRightIcon data-slot="icon" aria-hidden="true" />
						</LinkButton>
					</LandingHeader.Action>
				</LandingHeader>
			</LandingSection>
		</>
	),
};
