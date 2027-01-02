/**
 * The last band of Hollyhock's page: the pickup order again, and the phone number for anyone who
 * would rather call.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { when } from "@sdxc/u/state";
import { LinkButton } from "@sdxc/ui";
import { ClosingCta, LandingHeader } from "@sdxc/ui/landing";
import { landingCtaChrome } from "@sdxc/ui/styles";

import { PHONE } from "~/resources/views/demos/hollyhock/site-chrome";

/**
 * The closing call on an inset terracotta panel: the same pickup order the hero leads with,
 * in cream in both themes so it reads as the one action (the band's own tokens hold its
 * subtree in dark, hence the forced fill), and the phone number for anyone who'd rather talk.
 *
 * @returns The render function producing the band.
 */
export function Closing() {
	return () => (
		<ClosingCta id="come-by" tone="brand" inset>
			<LandingHeader layout="center">
				<LandingHeader.Title>Tomorrow's bread, kept back for you</LandingHeader.Title>
				<LandingHeader.Description>
					Order tonight, collect any time we're open tomorrow. Or just come by; the kettle's always
					on.
				</LandingHeader.Description>
				<LandingHeader.Actions>
					<LinkButton
						href="#order"
						variant="surface"
						mix={[
							landingCtaChrome(),
							raw({
								backgroundColor: "oklch(0.975 0.018 85) !important",
								color: "oklch(0.38 0.11 38) !important",
								boxShadow: "none !important",
							}),
							when("&:hover", raw({ backgroundColor: "oklch(0.93 0.03 80) !important" })),
						]}
					>
						Order for pickup
					</LinkButton>
					<LinkButton href={PHONE.href} variant="ghost" mix={[landingCtaChrome()]}>
						Call {PHONE.label}
					</LinkButton>
				</LandingHeader.Actions>
			</LandingHeader>
		</ClosingCta>
	);
}
