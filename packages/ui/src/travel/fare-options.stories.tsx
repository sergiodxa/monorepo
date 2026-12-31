/**
 * Three fares to compare line by line, with one recommended and chosen, and a flight whose
 * cheapest fare has sold out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { FareOptions } from "./fare-options.js";

/** What every fare lists, in the same order so the cards compare line by line. */
const FEATURES: Record<string, { label: string; included: FareOptions.Included }[]> = {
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
	disabled?: boolean;
}

/** One fare card: its title, price and the shared feature list for that fare. */
function Fare(handle: Handle<FareProps>) {
	return () => {
		let { value, title, price, detail, ribbon, checked, disabled } = handle.props;
		return (
			<FareOptions.Option value={value} checked={checked} disabled={disabled}>
				{ribbon === undefined ? null : <FareOptions.Ribbon>{ribbon}</FareOptions.Ribbon>}
				<FareOptions.Title>{title}</FareOptions.Title>
				<FareOptions.Price>
					{price}
					<FareOptions.PriceDetail>{detail}</FareOptions.PriceDetail>
				</FareOptions.Price>
				<FareOptions.Features>
					{(FEATURES[value] ?? []).map((feature) => (
						<FareOptions.Feature key={feature.label} included={feature.included}>
							{feature.label}
						</FareOptions.Feature>
					))}
				</FareOptions.Features>
			</FareOptions.Option>
		);
	};
}

export default {
	recommended: () => (
		<form mix={css({ maxInlineSize: "46rem" })}>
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
	soldOut: () => (
		<form mix={css({ maxInlineSize: "46rem" })}>
			<FareOptions
				name="fare"
				statusLabels={{ yes: "Included", no: "Not included", fee: "Available for a fee" }}
			>
				<FareOptions.Legend>Choose your fare</FareOptions.Legend>
				<FareOptions.List>
					<Fare value="basic" title="Basic" price="$412" detail="Sold out" disabled />
					<Fare value="flex" title="Flex" price="$544" detail="Last 2 seats" checked />
				</FareOptions.List>
			</FareOptions>
		</form>
	),
} satisfies Stories;
