/**
 * Live preview for `PackageSavings`: return flights, five nights and a compact car to Vellis,
 * each struck through at what it costs alone, beside the bundled price and its "You save $212"
 * badge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { Button } from "@sdxc/ui";
import { PackageSavings } from "@sdxc/ui/travel/package-savings";

/** The source the page shows, matching the markup below. */
const CODE = `<PackageSavings separateLabel="Booked separately">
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
		<PackageSavings.BundleDetail>2 travellers · taxes included</PackageSavings.BundleDetail>
		<PackageSavings.Action>
			<Button>Book package</Button>
		</PackageSavings.Action>
	</PackageSavings.Bundle>
</PackageSavings>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div
			mix={[
				raw({
					inlineSize: "100%",
					maxInlineSize: "44rem",
					marginBlock: "1.5rem",
					padding: "1.25rem",
					border: "1px solid var(--ui-neutral-border)",
					borderRadius: "0.75rem",
				}),
			]}
		>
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
					<PackageSavings.BundleDetail>2 travellers · taxes included</PackageSavings.BundleDetail>
					<PackageSavings.Action>
						<Button type="button">Book package</Button>
					</PackageSavings.Action>
				</PackageSavings.Bundle>
			</PackageSavings>
		</div>
	),
};
