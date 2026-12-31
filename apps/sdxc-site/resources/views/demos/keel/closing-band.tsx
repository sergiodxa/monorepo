/**
 * The last band of Keel's page before the footer, which repeats the hero's action for a reader who
 * got this far.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { LinkButton } from "@sdxc/ui";
import { ClosingCta, LandingHeader } from "@sdxc/ui/landing";
import { landingCtaChrome } from "@sdxc/ui/styles";

/**
 * The closing call on a near-black inset panel, echoing the workflow band: one sentence
 * of promise, the primary action and a quieter route to sales.
 *
 * @returns The render function producing the band.
 */
export function ClosingBand() {
	return () => (
		<ClosingCta id="start" tone="inverse" inset>
			<LandingHeader layout="center">
				<LandingHeader.Title>Ship usage pricing this sprint</LandingHeader.Title>
				<LandingHeader.Description>
					Send your first event in ten minutes and invoice real customers when you are ready.
					Starter is free until you bill $10k a month.
				</LandingHeader.Description>
				<LandingHeader.Actions>
					<LinkButton href="#top" color="brand" mix={[landingCtaChrome()]}>
						Start free
					</LinkButton>
					<LinkButton href="#faq" variant="surface" mix={[landingCtaChrome()]}>
						Talk to sales
					</LinkButton>
				</LandingHeader.Actions>
			</LandingHeader>
		</ClosingCta>
	);
}
