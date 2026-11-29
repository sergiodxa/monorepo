/**
 * Live preview for `PriceBreakdown`: four nights at a cabin with a cleaning fee, a weekly
 * discount in green and the total under a rule, the nightly line and the total in named
 * outputs a booking form's script could reprice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { PriceBreakdown } from "@sdxc/ui/travel/price-breakdown";

/** The source the page shows, matching the markup below. */
const CODE = `<PriceBreakdown>
	<PriceBreakdown.Lines>
		<PriceBreakdown.Line amount="$728.00" name="nights">
			4 nights
			<PriceBreakdown.Detail>$182 × 4 nights</PriceBreakdown.Detail>
		</PriceBreakdown.Line>
		<PriceBreakdown.Line amount="$45.00">Cleaning fee</PriceBreakdown.Line>
		<PriceBreakdown.Line amount="$61.10">Service fee</PriceBreakdown.Line>
		<PriceBreakdown.Line amount="$72.80" tone="discount">Weekly stay discount</PriceBreakdown.Line>
		<PriceBreakdown.Total amount="$761.30" name="total">Total (USD)</PriceBreakdown.Total>
	</PriceBreakdown.Lines>
	<PriceBreakdown.Note>You won't be charged yet</PriceBreakdown.Note>
</PriceBreakdown>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<form
			action="#reserve"
			mix={[
				raw({
					inlineSize: "100%",
					maxInlineSize: "22rem",
					marginBlock: "1.5rem",
					padding: "1.25rem",
					border: "1px solid var(--ui-neutral-border)",
					borderRadius: "0.75rem",
				}),
			]}
		>
			<PriceBreakdown>
				<PriceBreakdown.Lines>
					<PriceBreakdown.Line amount="$728.00" name="nights" line="nights">
						4 nights
						<PriceBreakdown.Detail>$182 × 4 nights</PriceBreakdown.Detail>
					</PriceBreakdown.Line>
					<PriceBreakdown.Line amount="$45.00" line="cleaning">
						Cleaning fee
					</PriceBreakdown.Line>
					<PriceBreakdown.Line amount="$61.10" line="service">
						Service fee
					</PriceBreakdown.Line>
					<PriceBreakdown.Line amount="$72.80" tone="discount" line="discount">
						Weekly stay discount
					</PriceBreakdown.Line>
					<PriceBreakdown.Total amount="$761.30" name="total">
						Total (USD)
					</PriceBreakdown.Total>
				</PriceBreakdown.Lines>
				<PriceBreakdown.Note>You won't be charged yet</PriceBreakdown.Note>
			</PriceBreakdown>
		</form>
	),
};
