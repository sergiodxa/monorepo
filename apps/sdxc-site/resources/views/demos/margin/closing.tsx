/**
 * The last band before the footer: one line sending the reader to try Margin on a call of
 * their own, with the same pair of actions the hero offers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { Link, LinkButton } from "@sdxc/ui";
import { ClosingCta, LandingHeader } from "@sdxc/ui/landing";
import { landingCtaChrome } from "@sdxc/ui/styles";

import { FREE_HOURS } from "~/resources/views/demos/margin/estimate";

/**
 * Renders the closing statement on the plain paper under a rule.
 *
 * @returns The render function producing the band.
 */
export default function MarginClosing() {
	return () => (
		<ClosingCta tone="plain" ruled>
			<LandingHeader layout="center">
				<LandingHeader.Eyebrow>Your next call</LandingHeader.Eyebrow>
				<LandingHeader.Title>Bring the notes, check every line</LandingHeader.Title>
				<LandingHeader.Description>
					{`Upload a recording you already have. The first ${FREE_HOURS} hours each month cost nothing.`}
				</LandingHeader.Description>
				<LandingHeader.Actions>
					<LinkButton href="/examples/margin/sign-up" color="brand" mix={[landingCtaChrome()]}>
						Try it on a recording
					</LinkButton>
					<Link href="#limits" color="neutral" mix={[raw({ fontWeight: "500" })]}>
						Read what it gets wrong
					</Link>
				</LandingHeader.Actions>
			</LandingHeader>
		</ClosingCta>
	);
}
