/**
 * A bundle beside what its parts cost apart: a whole trip with flight, hotel and car, and a
 * weekend narrow enough to stack.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { Button } from "../components/button.js";

import { PackageSavings } from "./package-savings.js";

export default {
	wholeTrip: () => (
		<div mix={css({ maxInlineSize: "44rem" })}>
			<PackageSavings separateLabel="Booked separately">
				<PackageSavings.Title>Flight + Hotel + Car</PackageSavings.Title>
				<PackageSavings.Parts>
					<PackageSavings.Part kind="flight">
						<PackageSavings.PartLabel>Return flights MRW ⇄ VLS</PackageSavings.PartLabel>
						<PackageSavings.PartDetail>Larkwing Air · Economy</PackageSavings.PartDetail>
						<PackageSavings.Separate>$684</PackageSavings.Separate>
					</PackageSavings.Part>
					<PackageSavings.Part kind="stay">
						<PackageSavings.PartLabel>5 nights at Hotel Saltmarsh</PackageSavings.PartLabel>
						<PackageSavings.PartDetail>Double room · breakfast</PackageSavings.PartDetail>
						<PackageSavings.Separate>$824</PackageSavings.Separate>
					</PackageSavings.Part>
					<PackageSavings.Part kind="car">
						<PackageSavings.PartLabel>Compact car, 5 days</PackageSavings.PartLabel>
						<PackageSavings.PartDetail>Tallow Rent</PackageSavings.PartDetail>
						<PackageSavings.Separate>$190</PackageSavings.Separate>
					</PackageSavings.Part>
				</PackageSavings.Parts>
				<PackageSavings.Bundle>
					<PackageSavings.BundleLabel>Package price</PackageSavings.BundleLabel>
					<PackageSavings.Savings>You save $212</PackageSavings.Savings>
					<PackageSavings.Total>
						<PackageSavings.Separate>$1,698</PackageSavings.Separate>
						<PackageSavings.Amount>$1,486</PackageSavings.Amount>
					</PackageSavings.Total>
					<PackageSavings.BundleDetail>2 travelers · taxes included</PackageSavings.BundleDetail>
					<PackageSavings.Action>
						<Button>Book package</Button>
					</PackageSavings.Action>
				</PackageSavings.Bundle>
			</PackageSavings>
		</div>
	),
	weekendInAColumn: () => (
		<div mix={css({ maxInlineSize: "20rem" })}>
			<PackageSavings separateLabel="Booked separately">
				<PackageSavings.Title>Hotel + Kayak tour</PackageSavings.Title>
				<PackageSavings.Parts>
					<PackageSavings.Part kind="stay">
						<PackageSavings.PartLabel>2 nights at The Old Ropewalk</PackageSavings.PartLabel>
						<PackageSavings.PartDetail>Twin room</PackageSavings.PartDetail>
						<PackageSavings.Separate>$310</PackageSavings.Separate>
					</PackageSavings.Part>
					<PackageSavings.Part kind="activity">
						<PackageSavings.PartLabel>
							Guided kayak tour around the harbor islands
						</PackageSavings.PartLabel>
						<PackageSavings.PartDetail>Saturday, 3 hours</PackageSavings.PartDetail>
						<PackageSavings.Separate>$96</PackageSavings.Separate>
					</PackageSavings.Part>
				</PackageSavings.Parts>
				<PackageSavings.Bundle>
					<PackageSavings.BundleLabel>Package price</PackageSavings.BundleLabel>
					<PackageSavings.Savings>You save $41</PackageSavings.Savings>
					<PackageSavings.Total>
						<PackageSavings.Separate>$406</PackageSavings.Separate>
						<PackageSavings.Amount>$365</PackageSavings.Amount>
					</PackageSavings.Total>
					<PackageSavings.Action>
						<Button>Book package</Button>
					</PackageSavings.Action>
				</PackageSavings.Bundle>
			</PackageSavings>
		</div>
	),
} satisfies Stories;
