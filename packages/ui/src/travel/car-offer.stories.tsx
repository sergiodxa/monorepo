/**
 * Rental cars as search results: an electric compact with everything on it, and a van with only
 * what every offer has.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { Badge } from "../components/badge.js";
import { Button } from "../components/button.js";

import { CarOffer } from "./car-offer.js";

/** A side view of an invented hatchback in the theme's colors, standing in for a photo. */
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

/** A side view of an invented passenger van, in the neutral ink. */
function VanArt() {
	return () => (
		<svg viewBox="0 0 200 110" role="img" aria-label="Passenger van">
			<ellipse cx="100" cy="96" rx="88" ry="6" fill="var(--ui-neutral-border)" />
			<path
				d="M14 26c0-6 4-10 10-10h108c8 0 14 3 19 9l22 27c10 3 15 8 15 17v13c0 4-3 6-6 6H20c-4 0-6-2-6-6z"
				fill="var(--ui-neutral-fg-muted)"
			/>
			<path
				d="M28 28h30v22H28zM66 28h30v22H66zM104 28h26c5 0 8 1 11 5l14 17h-51z"
				fill="var(--ui-neutral-bg-tint)"
			/>
			<circle cx="50" cy="88" r="14" fill="var(--ui-neutral-fg-emphasis)" />
			<circle cx="50" cy="88" r="6" fill="var(--ui-neutral-border)" />
			<circle cx="154" cy="88" r="14" fill="var(--ui-neutral-fg-emphasis)" />
			<circle cx="154" cy="88" r="6" fill="var(--ui-neutral-border)" />
		</svg>
	);
}

export default {
	electricCompact: () => (
		<div mix={css({ maxInlineSize: "48rem" })}>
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
						<Button>View deal</Button>
					</CarOffer.Actions>
				</CarOffer.Price>
			</CarOffer>
		</div>
	),
	plainVan: () => (
		<div mix={css({ maxInlineSize: "48rem" })}>
			<CarOffer>
				<CarOffer.Art>
					<VanArt />
				</CarOffer.Art>
				<CarOffer.Details>
					<CarOffer.Title>
						Passenger van<CarOffer.Model>Aldous Traveller L2 or similar</CarOffer.Model>
					</CarOffer.Title>
					<CarOffer.Specs>
						<CarOffer.Spec kind="seats">9 seats</CarOffer.Spec>
						<CarOffer.Spec kind="doors">4 doors</CarOffer.Spec>
						<CarOffer.Spec kind="transmission">Manual</CarOffer.Spec>
						<CarOffer.Spec kind="fuel">Diesel</CarOffer.Spec>
						<CarOffer.Spec kind="mileage">200 km a day</CarOffer.Spec>
					</CarOffer.Specs>
					<CarOffer.Vendor>
						<CarOffer.Company>
							<CarOffer.CompanyName>Harbour Wheels</CarOffer.CompanyName>
						</CarOffer.Company>
						<CarOffer.Pickup>Shuttle, 10 min · Merrow Airport</CarOffer.Pickup>
					</CarOffer.Vendor>
				</CarOffer.Details>
				<CarOffer.Price>
					<CarOffer.Amount>
						$94<CarOffer.Unit>/ day</CarOffer.Unit>
					</CarOffer.Amount>
					<CarOffer.Total>$658 total for 7 days</CarOffer.Total>
					<CarOffer.Actions>
						<Button variant="outline" color="neutral">
							View deal
						</Button>
					</CarOffer.Actions>
				</CarOffer.Price>
			</CarOffer>
		</div>
	),
} satisfies Stories;
