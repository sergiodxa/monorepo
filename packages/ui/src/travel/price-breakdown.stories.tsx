/**
 * The receipt of a four-night stay, with the working under a line and a discount, and a bare
 * one with a single charge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { PriceBreakdown } from "./price-breakdown.js";

export default {
	stay: () => (
		<div mix={css({ maxInlineSize: "22rem" })}>
			<PriceBreakdown>
				<PriceBreakdown.Lines>
					<PriceBreakdown.Line amount="$728.00">
						4 nights
						<PriceBreakdown.Detail>$182 × 4 nights</PriceBreakdown.Detail>
					</PriceBreakdown.Line>
					<PriceBreakdown.Line amount="$45.00">Cleaning fee</PriceBreakdown.Line>
					<PriceBreakdown.Line amount="$61.10">Service fee</PriceBreakdown.Line>
					<PriceBreakdown.Line amount="$72.80" tone="discount">
						Early booking discount
					</PriceBreakdown.Line>
					<PriceBreakdown.Total amount="$761.30">Total (USD)</PriceBreakdown.Total>
				</PriceBreakdown.Lines>
				<PriceBreakdown.Note>You won't be charged yet</PriceBreakdown.Note>
			</PriceBreakdown>
		</div>
	),
	oneCharge: () => (
		<div mix={css({ maxInlineSize: "18rem" })}>
			<PriceBreakdown>
				<PriceBreakdown.Lines>
					<PriceBreakdown.Line amount="$1,184.00">
						1 adult, MRW to KTH
						<PriceBreakdown.Detail>
							Taxes, airport charges and one checked bag included
						</PriceBreakdown.Detail>
					</PriceBreakdown.Line>
					<PriceBreakdown.Total amount="$1,184.00">Total</PriceBreakdown.Total>
				</PriceBreakdown.Lines>
			</PriceBreakdown>
		</div>
	),
} satisfies Stories;
