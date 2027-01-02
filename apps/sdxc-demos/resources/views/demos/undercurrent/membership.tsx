/**
 * The membership band: the free letter and episodes beside the paid membership, which adds
 * the monthly field recording and a private ad-free feed. The writing stays free, and the
 * band says that first so nobody pays to unlock what they came for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Link, LinkButton } from "@sdxc/ui";
import { CheckList, CheckRow, LandingHeader, PricingBand } from "@sdxc/ui/landing";
import { landingCtaChrome } from "@sdxc/ui/styles";

import { renderNearView } from "~/resources/views/demos/near-view";

/**
 * Renders the two ways in, the free one first, set as equals so neither shouts. Each action is a
 * plain link, so joining works without script.
 *
 * @returns The render function producing the band.
 */
export default function NewsletterMembership() {
	return () => (
		<PricingBand id="membership" mix={[renderNearView(813, 1112)]} columns={2}>
			<LandingHeader>
				<LandingHeader.Eyebrow>Membership</LandingHeader.Eyebrow>
				<LandingHeader.Title>Free to read, kept going by members</LandingHeader.Title>
				<LandingHeader.Description>
					Every letter and every episode is free, and stays free. About{" "}
					<strong>one reader in twelve</strong> pays for a membership, and that pays for the
					recording trips.{" "}
					<Link href="/examples/newsletter/gift" color="neutral">
						Give a year to someone
					</Link>
					.
				</LandingHeader.Description>
			</LandingHeader>
			<PricingBand.Plans>
				<PricingBand.Plan>
					<PricingBand.PlanHeader>
						<PricingBand.Name>Reader</PricingBand.Name>
					</PricingBand.PlanHeader>
					<PricingBand.Price>Free</PricingBand.Price>
					<PricingBand.Description>
						The letter every other Thursday and the episode every other Sunday.
					</PricingBand.Description>
					<CheckList>
						<CheckRow>Every letter, with the full archive</CheckRow>
						<CheckRow>Every episode, chapters and transcript</CheckRow>
						<CheckRow>Reply to any letter and Tove reads it</CheckRow>
					</CheckList>
					<PricingBand.Action>
						<LinkButton href="#subscribe" color="neutral" mix={[landingCtaChrome()]}>
							Subscribe free
						</LinkButton>
					</PricingBand.Action>
				</PricingBand.Plan>
				<PricingBand.Plan>
					<PricingBand.PlanHeader>
						<PricingBand.Name>Member</PricingBand.Name>
					</PricingBand.PlanHeader>
					<PricingBand.Price>
						$6<PricingBand.Period>a month, or $60 a year</PricingBand.Period>
					</PricingBand.Price>
					<PricingBand.Description>
						Everything free, plus the recordings we make on site.
					</PricingBand.Description>
					<CheckList>
						<CheckRow>A field recording each month, 40 minutes</CheckRow>
						<CheckRow>A private feed without sponsor reads</CheckRow>
						<CheckRow>Your questions answered first in the mailbag</CheckRow>
						<CheckRow>Cancel from any letter’s footer</CheckRow>
					</CheckList>
					<PricingBand.Action>
						<LinkButton
							href="/examples/newsletter/membership"
							color="brand"
							mix={[landingCtaChrome()]}
						>
							Become a member
						</LinkButton>
					</PricingBand.Action>
				</PricingBand.Plan>
			</PricingBand.Plans>
		</PricingBand>
	);
}
