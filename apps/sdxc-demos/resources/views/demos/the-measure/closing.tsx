/**
 * The last band before the footer: one line that sends the reader to the pricing or the
 * free chapter, set on the paper under a rule like a book's closing page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { weight } from "@sdxc/u/typography";
import { Link, LinkButton } from "@sdxc/ui";
import { ClosingCta, LandingHeader } from "@sdxc/ui/landing";
import { landingCtaChrome } from "@sdxc/ui/styles";

/**
 * Renders the closing statement on the plain paper with the buy button and an underlined
 * link to the free chapter, the same pair the hero offers.
 *
 * @returns The render function producing the band.
 */
export default function BookClosing() {
	return () => (
		<ClosingCta tone="plain" ruled>
			<LandingHeader layout="center">
				<LandingHeader.Eyebrow>The last page</LandingHeader.Eyebrow>
				<LandingHeader.Title>Your next paragraph could read better</LandingHeader.Title>
				<LandingHeader.Description>
					Start with the free chapter, or get the whole book and every lesson today.
				</LandingHeader.Description>
				<LandingHeader.Actions>
					<LinkButton href="#pricing" color="brand" mix={[landingCtaChrome()]}>
						Buy the book — $39
					</LinkButton>
					<Link href="#sample" color="neutral" mix={[weight("medium")]}>
						Read chapter 2 free
					</Link>
				</LandingHeader.Actions>
			</LandingHeader>
		</ClosingCta>
	);
}
