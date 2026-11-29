/**
 * Live preview for `FareOptions`: Basic, Standard and Flex fares as radio cards in one form,
 * Standard chosen and ribboned "Recommended", each listing what it includes with a check,
 * a cross or a coin for a fee.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { FareOptions } from "@sdxc/ui/travel/fare-options";

/** The source the page shows, matching the markup below. */
const CODE = `<FareOptions
	name="fare"
	statusLabels={{ yes: "Included", no: "Not included", fee: "Available for a fee" }}
>
	<FareOptions.Legend>Choose your fare</FareOptions.Legend>
	<FareOptions.List>
		<FareOptions.Option value="basic">
			<FareOptions.Title>Basic</FareOptions.Title>
			<FareOptions.Price>
				$412
				<FareOptions.PriceDetail>Round trip</FareOptions.PriceDetail>
			</FareOptions.Price>
			<FareOptions.Features>
				<FareOptions.Feature included="yes">Personal item</FareOptions.Feature>
				<FareOptions.Feature included="fee">Carry-on bag</FareOptions.Feature>
				<FareOptions.Feature included="no">Changes</FareOptions.Feature>
			</FareOptions.Features>
		</FareOptions.Option>
		<FareOptions.Option value="standard" checked>
			<FareOptions.Ribbon>Recommended</FareOptions.Ribbon>
			<FareOptions.Title>Standard</FareOptions.Title>
			…
		</FareOptions.Option>
	</FareOptions.List>
</FareOptions>`;

/** What every fare lists, in the same order so the cards compare line by line. */
const FEATURES: Record<string, Array<{ label: string; included: FareOptions.Included }>> = {
	basic: [
		{ label: "Personal item", included: "yes" },
		{ label: "Carry-on bag", included: "fee" },
		{ label: "Checked bag", included: "fee" },
		{ label: "Seat choice", included: "fee" },
		{ label: "Changes", included: "no" },
	],
	standard: [
		{ label: "Personal item", included: "yes" },
		{ label: "Carry-on bag", included: "yes" },
		{ label: "Checked bag", included: "fee" },
		{ label: "Seat choice", included: "yes" },
		{ label: "Changes", included: "fee" },
	],
	flex: [
		{ label: "Personal item", included: "yes" },
		{ label: "Carry-on bag", included: "yes" },
		{ label: "Checked bag", included: "yes" },
		{ label: "Seat choice", included: "yes" },
		{ label: "Free changes", included: "yes" },
	],
};

/** Props {@link Fare} reads. */
interface FareProps {
	value: string;
	title: string;
	price: string;
	detail: string;
	ribbon?: string;
	checked?: boolean;
}

/**
 * One fare card: its title, price and the shared feature list for that fare.
 *
 * @param handle Runtime handle carrying the fare's value, words and state.
 * @returns The render function producing the card.
 */
function Fare(handle: Handle<FareProps>) {
	return () => {
		let { value, title, price, detail, ribbon, checked } = handle.props;
		return (
			<FareOptions.Option value={value} checked={checked}>
				{ribbon === undefined ? null : <FareOptions.Ribbon>{ribbon}</FareOptions.Ribbon>}
				<FareOptions.Title>{title}</FareOptions.Title>
				<FareOptions.Price>
					{price}
					<FareOptions.PriceDetail>{detail}</FareOptions.PriceDetail>
				</FareOptions.Price>
				<FareOptions.Features>
					{(FEATURES[value] ?? []).map((feature) => (
						<FareOptions.Feature included={feature.included}>{feature.label}</FareOptions.Feature>
					))}
				</FareOptions.Features>
			</FareOptions.Option>
		);
	};
}

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<form
			action="#fare"
			mix={[raw({ inlineSize: "100%", maxInlineSize: "46rem", marginBlock: "1.5rem" })]}
		>
			<FareOptions
				name="fare"
				statusLabels={{ yes: "Included", no: "Not included", fee: "Available for a fee" }}
			>
				<FareOptions.Legend>Choose your fare</FareOptions.Legend>
				<FareOptions.List>
					<Fare value="basic" title="Basic" price="$412" detail="Round trip" />
					<Fare
						value="standard"
						title="Standard"
						price="$468"
						detail="+$56"
						ribbon="Recommended"
						checked
					/>
					<Fare value="flex" title="Flex" price="$544" detail="+$132" />
				</FareOptions.List>
			</FareOptions>
		</form>
	),
};
