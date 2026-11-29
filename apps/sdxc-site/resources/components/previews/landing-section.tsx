/**
 * Live preview for `LandingSection`: a default plain band holding a header and its
 * actions, then a tinted inset panel and a brand band at the closing spacing. A band is a
 * page-width surface, so the preview meets the frame's edges.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Button, CtaGroup, HeadingScope, LinkButton } from "@sdxc/ui";
import { LandingHeader, LandingSection } from "@sdxc/ui/landing";
import { landingCtaChrome } from "@sdxc/ui/styles";

/** The source the page shows, matching the markup below. */
const CODE = `<LandingSection>
	<LandingHeader>
		<LandingHeader.Eyebrow>Status pages</LandingHeader.Eyebrow>
		<LandingHeader.Title>Tell customers before they ask</LandingHeader.Title>
		<LandingHeader.Description>
			Publish incidents and maintenance from <strong>the dashboard your team already watches</strong>.
		</LandingHeader.Description>
	</LandingHeader>
	<CtaGroup>
		<Button color="brand" mix={[landingCtaChrome()]}>Create a status page</Button>
		<LinkButton href="/examples/status" variant="surface" mix={[landingCtaChrome()]}>
			See an example
		</LinkButton>
	</CtaGroup>
</LandingSection>

<LandingSection tone="tinted" spacing="compact" inset>
	<LandingHeader>
		<LandingHeader.Eyebrow>Integrations</LandingHeader.Eyebrow>
		<LandingHeader.Title>Alerts where your team already talks</LandingHeader.Title>
		<LandingHeader.Description>…</LandingHeader.Description>
	</LandingHeader>
</LandingSection>

<LandingSection tone="brand" spacing="cta" align="center" inset>
	<LandingHeader layout="center">
		<LandingHeader.Title>Five monitors free, forever</LandingHeader.Title>
		<LandingHeader.Description>…</LandingHeader.Description>
	</LandingHeader>
	<CtaGroup>…</CtaGroup>
</LandingSection>`;

/** What the preview registry reads: the source to show, and the bands to draw edge to edge. */
export default {
	code: CODE,
	viewports: true,
	render: () => (
		<HeadingScope>
			<LandingSection>
				<LandingHeader>
					<LandingHeader.Eyebrow>Status pages</LandingHeader.Eyebrow>
					<LandingHeader.Title>Tell customers before they ask</LandingHeader.Title>
					<LandingHeader.Description>
						Publish incidents and maintenance from{" "}
						<strong>the dashboard your team already watches</strong>.
					</LandingHeader.Description>
				</LandingHeader>
				<CtaGroup>
					<Button color="brand" mix={[landingCtaChrome()]}>
						Create a status page
					</Button>
					<LinkButton href="/examples/status" variant="surface" mix={[landingCtaChrome()]}>
						See an example
					</LinkButton>
				</CtaGroup>
			</LandingSection>
			<LandingSection tone="tinted" spacing="compact" inset>
				<LandingHeader>
					<LandingHeader.Eyebrow>Integrations</LandingHeader.Eyebrow>
					<LandingHeader.Title>Alerts where your team already talks</LandingHeader.Title>
					<LandingHeader.Description>
						Slack, PagerDuty, Opsgenie and plain webhooks, wired in a minute each.
					</LandingHeader.Description>
				</LandingHeader>
			</LandingSection>
			<LandingSection tone="brand" spacing="cta" align="center" inset>
				<LandingHeader layout="center">
					<LandingHeader.Title>Five monitors free, forever</LandingHeader.Title>
					<LandingHeader.Description>
						Six regions, thirty-second checks and a public status page, before you pay anything.
					</LandingHeader.Description>
				</LandingHeader>
				<CtaGroup>
					<Button color="neutral" mix={[landingCtaChrome()]}>
						Start monitoring
					</Button>
					<LinkButton href="/examples/pricing" variant="surface" mix={[landingCtaChrome()]}>
						Compare plans
					</LinkButton>
				</CtaGroup>
			</LandingSection>
		</HeadingScope>
	),
};
