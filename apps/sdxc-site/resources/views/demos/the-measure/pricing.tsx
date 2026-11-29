/**
 * The pricing band: the book alone and the book with the video course, side by side, with
 * the team licence offered in the band's lead. Each package is a one-time payment, bought
 * through a form that posts to the example checkout.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Badge, Link } from "@sdxc/ui";
import { CheckList, CheckRow, LandingHeader, PricingBand } from "@sdxc/ui/landing";

import { renderNearView } from "~/resources/views/demos/near-view";
import CheckoutButton from "~/resources/views/demos/the-measure/checkout-button";

/**
 * Renders the two packages in one row from the `md` container, the complete edition set in
 * ink and moved first on a phone, so the band fills whole rows at every width.
 *
 * @returns The render function producing the band.
 */
export default function BookPricing() {
	return () => (
		<PricingBand id="pricing" mix={[renderNearView(735, 1225)]} columns={2}>
			<LandingHeader>
				<LandingHeader.Eyebrow>Pricing</LandingHeader.Eyebrow>
				<LandingHeader.Title>Pick how you want to learn</LandingHeader.Title>
				<LandingHeader.Description>
					One payment, yours for good, with <strong>free updates</strong> for as long as the book is
					in print. Buying for a team of up to ten? The complete edition with a live Q&amp;A is
					$349,{" "}
					<Link href="/examples/book/team" color="neutral">
						with seats you can reassign
					</Link>
					.
				</LandingHeader.Description>
			</LandingHeader>
			<PricingBand.Plans>
				<PricingBand.Plan>
					<PricingBand.PlanHeader>
						<PricingBand.Name>The book</PricingBand.Name>
					</PricingBand.PlanHeader>
					<PricingBand.Price>
						$39<PricingBand.Period>one-time</PricingBand.Period>
					</PricingBand.Price>
					<PricingBand.Description>
						The second edition in every format, for reading on your own time.
					</PricingBand.Description>
					<CheckList>
						<CheckRow>312 pages, fourteen chapters</CheckRow>
						<CheckRow>PDF, EPUB and Kindle, DRM-free</CheckRow>
						<CheckRow>CSS starter files for every chapter</CheckRow>
						<CheckRow>Free updates for every edition</CheckRow>
					</CheckList>
					<PricingBand.Action>
						<CheckoutButton plan="book">Buy the book</CheckoutButton>
					</PricingBand.Action>
				</PricingBand.Plan>
				<PricingBand.Plan featured>
					<PricingBand.PlanHeader>
						<PricingBand.Name>Complete edition</PricingBand.Name>
						<Badge color="brand">Most chosen</Badge>
					</PricingBand.PlanHeader>
					<PricingBand.Price>
						$99<PricingBand.Period>one-time</PricingBand.Period>
					</PricingBand.Price>
					<PricingBand.Description>
						The book with the video course that sets every chapter live.
					</PricingBand.Description>
					<CheckList>
						<CheckRow>Everything in the book</CheckRow>
						<CheckRow>38 video lessons, six and a half hours</CheckRow>
						<CheckRow>The type scale workbook</CheckRow>
						<CheckRow>Private reader forum with Odile</CheckRow>
						<CheckRow>Certificate of completion</CheckRow>
					</CheckList>
					<PricingBand.Action>
						<CheckoutButton plan="complete" featured>
							Get the complete edition
						</CheckoutButton>
					</PricingBand.Action>
				</PricingBand.Plan>
			</PricingBand.Plans>
		</PricingBand>
	);
}
