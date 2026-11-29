/**
 * Live preview for `ClosingCta`: the default inverse band a landing ends on, then the same
 * close as a brand panel inset from the page edges. A band is a page-width surface, so
 * both meet the frame's edges.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Button, HeadingScope, LinkButton } from "@sdxc/ui";
import { ClosingCta, LandingHeader } from "@sdxc/ui/landing";
import { landingCtaChrome } from "@sdxc/ui/styles";

/** The source the page shows, matching the markup below. */
const CODE = `<ClosingCta>
	<LandingHeader layout="center">
		<LandingHeader.Title>Start watching your endpoints today</LandingHeader.Title>
		<LandingHeader.Description>
			Five monitors and a status page, <strong>free for as long as you need them</strong>.
		</LandingHeader.Description>
		<LandingHeader.Actions>
			<Button color="brand" mix={[landingCtaChrome()]}>Create an account</Button>
			<LinkButton href="/examples/sales" variant="surface" mix={[landingCtaChrome()]}>
				Talk to us
			</LinkButton>
		</LandingHeader.Actions>
	</LandingHeader>
</ClosingCta>

<ClosingCta tone="brand" inset>
	<LandingHeader layout="center">
		<LandingHeader.Eyebrow>Ready when you are</LandingHeader.Eyebrow>
		<LandingHeader.Title>Your next outage is already scheduled</LandingHeader.Title>
		<LandingHeader.Description>…</LandingHeader.Description>
		<LandingHeader.Actions>…</LandingHeader.Actions>
	</LandingHeader>
</ClosingCta>`;

/** What the preview registry reads: the source to show, and the bands to draw. */
export default {
	code: CODE,
	viewports: true,
	render: () => (
		<HeadingScope>
			<ClosingCta>
				<LandingHeader layout="center">
					<LandingHeader.Title>Start watching your endpoints today</LandingHeader.Title>
					<LandingHeader.Description>
						Five monitors and a status page, <strong>free for as long as you need them</strong>.
					</LandingHeader.Description>
					<LandingHeader.Actions>
						<Button color="brand" mix={[landingCtaChrome()]}>
							Create an account
						</Button>
						<LinkButton href="/examples/sales" variant="surface" mix={[landingCtaChrome()]}>
							Talk to us
						</LinkButton>
					</LandingHeader.Actions>
				</LandingHeader>
			</ClosingCta>
			<ClosingCta tone="brand" inset>
				<LandingHeader layout="center">
					<LandingHeader.Eyebrow>Ready when you are</LandingHeader.Eyebrow>
					<LandingHeader.Title>Your next outage is already scheduled</LandingHeader.Title>
					<LandingHeader.Description>
						Find out from a probe, not a customer. Setup takes <strong>under five minutes</strong>.
					</LandingHeader.Description>
					<LandingHeader.Actions>
						<Button color="neutral" mix={[landingCtaChrome()]}>
							Start monitoring
						</Button>
						<LinkButton href="/examples/pricing" variant="surface" mix={[landingCtaChrome()]}>
							Compare plans
						</LinkButton>
					</LandingHeader.Actions>
				</LandingHeader>
			</ClosingCta>
		</HeadingScope>
	),
};
