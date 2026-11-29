/**
 * Live preview for `CarOffer`: a compact electric car from Tallow Rent at Merrow Airport, with
 * its spec chips, two perks, the company's rating, and the daily price over the total and a
 * "View deal" button.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { Badge, Button } from "@sdxc/ui";
import { CarOffer } from "@sdxc/ui/travel/car-offer";

/** The source the page shows, matching the markup below. */
const CODE = `<CarOffer>
	<CarOffer.Art>
		<CarArt />
	</CarOffer.Art>
	<CarOffer.Details>
		<CarOffer.Badges>
			<Badge color="success" variant="secondary">
				Great value
			</Badge>
		</CarOffer.Badges>
		<CarOffer.Title>
			Compact<CarOffer.Model>Velo C3 or similar</CarOffer.Model>
		</CarOffer.Title>
		<CarOffer.Specs>
			<CarOffer.Spec kind="seats">5 seats</CarOffer.Spec>
			<CarOffer.Spec kind="bags">2 bags</CarOffer.Spec>
			<CarOffer.Spec kind="transmission">Automatic</CarOffer.Spec>
			<CarOffer.Spec kind="electric">Electric · 380 km</CarOffer.Spec>
			<CarOffer.Spec kind="ac">A/C</CarOffer.Spec>
		</CarOffer.Specs>
		<CarOffer.Perks>
			<CarOffer.Perk>Free cancellation</CarOffer.Perk>
			<CarOffer.Perk>Unlimited mileage</CarOffer.Perk>
		</CarOffer.Perks>
		<CarOffer.Vendor>
			<CarOffer.Company>
				<CarOffer.CompanyName>Tallow Rent</CarOffer.CompanyName>
				<CarOffer.Rating>8.6 · Excellent</CarOffer.Rating>
			</CarOffer.Company>
			<CarOffer.Pickup>In terminal · Merrow Airport</CarOffer.Pickup>
		</CarOffer.Vendor>
	</CarOffer.Details>
	<CarOffer.Price>
		<CarOffer.Amount>
			$38<CarOffer.Unit>/ day</CarOffer.Unit>
		</CarOffer.Amount>
		<CarOffer.Total>$266 total for 7 days</CarOffer.Total>
		<CarOffer.Actions>
			<Button type="button">View deal</Button>
		</CarOffer.Actions>
	</CarOffer.Price>
</CarOffer>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[raw({ inlineSize: "100%", maxInlineSize: "48rem", marginBlock: "1.5rem" })]}>
			<CarOffer>
				<CarOffer.Art>
					<CarArt />
				</CarOffer.Art>
				<CarOffer.Details>
					<CarOffer.Badges>
						<Badge color="success" variant="secondary">
							Great value
						</Badge>
					</CarOffer.Badges>
					<CarOffer.Title>
						Compact<CarOffer.Model>Velo C3 or similar</CarOffer.Model>
					</CarOffer.Title>
					<CarOffer.Specs>
						<CarOffer.Spec kind="seats">5 seats</CarOffer.Spec>
						<CarOffer.Spec kind="bags">2 bags</CarOffer.Spec>
						<CarOffer.Spec kind="transmission">Automatic</CarOffer.Spec>
						<CarOffer.Spec kind="electric">Electric · 380 km</CarOffer.Spec>
						<CarOffer.Spec kind="ac">A/C</CarOffer.Spec>
					</CarOffer.Specs>
					<CarOffer.Perks>
						<CarOffer.Perk>Free cancellation</CarOffer.Perk>
						<CarOffer.Perk>Unlimited mileage</CarOffer.Perk>
					</CarOffer.Perks>
					<CarOffer.Vendor>
						<CarOffer.Company>
							<CarOffer.CompanyName>Tallow Rent</CarOffer.CompanyName>
							<CarOffer.Rating>8.6 · Excellent</CarOffer.Rating>
						</CarOffer.Company>
						<CarOffer.Pickup>In terminal · Merrow Airport</CarOffer.Pickup>
					</CarOffer.Vendor>
				</CarOffer.Details>
				<CarOffer.Price>
					<CarOffer.Amount>
						$38<CarOffer.Unit>/ day</CarOffer.Unit>
					</CarOffer.Amount>
					<CarOffer.Total>$266 total for 7 days</CarOffer.Total>
					<CarOffer.Actions>
						<Button type="button">View deal</Button>
					</CarOffer.Actions>
				</CarOffer.Price>
			</CarOffer>
		</div>
	),
};

/**
 * A side view of an invented hatchback in the theme's colours, standing in for a photo.
 *
 * @returns The render function producing the drawing.
 */
function CarArt() {
	return () => (
		<svg viewBox="0 0 200 110" role="img" aria-label="Compact hatchback">
			<ellipse cx="100" cy="96" rx="86" ry="6" fill="var(--ui-neutral-border)" />
			<path
				d="M18 78c0-10 6-16 18-18l26-4 20-20c5-5 11-7 19-7h40c8 0 14 3 19 9l14 17 12 3c9 2 14 8 14 16v8c0 4-3 6-6 6H24c-4 0-6-2-6-6z"
				fill="var(--ui-brand-bg-solid)"
			/>
			<path
				d="M70 56l17-16c3-3 7-4 11-4h17v20zM121 36h20c5 0 9 2 12 6l11 14h-43z"
				fill="var(--ui-brand-bg-tint)"
			/>
			<circle cx="56" cy="88" r="14" fill="var(--ui-neutral-fg-emphasis)" />
			<circle cx="56" cy="88" r="6" fill="var(--ui-neutral-border)" />
			<circle cx="150" cy="88" r="14" fill="var(--ui-neutral-fg-emphasis)" />
			<circle cx="150" cy="88" r="6" fill="var(--ui-neutral-border)" />
		</svg>
	);
}
