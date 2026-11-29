/**
 * The whole page the landing-page guide stacks: the hero, then the proof, feature and
 * questions bands from their own demos, and the closing band. One outer scope keeps its
 * hero below the guide's own title, and a staged status board stands in for the hero's screenshot.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Button, LinkButton } from "@sdxc/ui";
import { ClosingCta, LandingHeader, LandingHero, ProductFrame } from "@sdxc/ui/landing";
import { landingCtaChrome } from "@sdxc/ui/styles";

import { StatusBoard } from "~/resources/components/demo-media";
import faq from "~/resources/components/guide-demos/landing-pages/faq";
import features from "~/resources/components/guide-demos/landing-pages/features";
import proof from "~/resources/components/guide-demos/landing-pages/proof";

/** What the guide demo registry reads: the page, drawn at a desktop or a phone width. */
export default {
	viewports: true,
	render: () => (
		<>
			<LandingHero>
				<LandingHero.Header layout="center">
					<LandingHeader.Eyebrow href="/examples/changelog">
						Status pages are here
					</LandingHeader.Eyebrow>
					<LandingHeader.Title>Know it is down before your users do</LandingHeader.Title>
					<LandingHeader.Description>
						Checks from six regions, alerts that only fire when <strong>two regions agree</strong>,
						and a status page your customers trust.
					</LandingHeader.Description>
					<LandingHeader.Actions>
						<Button color="brand" mix={[landingCtaChrome()]}>
							Start free
						</Button>
						<LinkButton href="/examples/pricing" variant="surface" mix={[landingCtaChrome()]}>
							See pricing
						</LinkButton>
					</LandingHeader.Actions>
					<LandingHeader.Note>Five monitors free, no card required.</LandingHeader.Note>
				</LandingHero.Header>
				<LandingHero.Media>
					<ProductFrame stage="panel">
						<ProductFrame.Chrome>
							<ProductFrame.Lights />
							<ProductFrame.Title>Status</ProductFrame.Title>
							<ProductFrame.Url>status.example.com</ProductFrame.Url>
						</ProductFrame.Chrome>
						<ProductFrame.Body>
							<StatusBoard />
						</ProductFrame.Body>
					</ProductFrame>
				</LandingHero.Media>
			</LandingHero>

			{proof.render()}
			{features.render()}
			{faq.render()}
			<ClosingCta inset>
				<LandingHeader layout="center">
					<LandingHeader.Title>Start watching your endpoints today</LandingHeader.Title>
					<LandingHeader.Description>
						Five monitors and a status page, free for as long as you need them.
					</LandingHeader.Description>
					<LandingHeader.Actions>
						<Button color="brand" mix={[landingCtaChrome()]}>
							Create an account
						</Button>
						<LinkButton href="/examples/pricing" variant="surface" mix={[landingCtaChrome()]}>
							Talk to us
						</LinkButton>
					</LandingHeader.Actions>
				</LandingHeader>
			</ClosingCta>
		</>
	),
};
