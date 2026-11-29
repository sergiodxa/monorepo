/**
 * Live preview for `PromoCode`: a cart's promo box with one code applied and a second refused,
 * so the disclosure is open on the field with its error under it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { PromoCode } from "@sdxc/ui/commerce/promo-code";

/** The source the page shows. */
const CODE = `<PromoCode invalid={submission?.error !== undefined}>
	<PromoCode.Applied>
		{cart.codes.map((code) => (
			<PromoCode.Code code={code.code} action="/cart/promo/remove" fields={{ code: code.code }} removeLabel="Remove">
				{code.description}
			</PromoCode.Code>
		))}
	</PromoCode.Applied>
	<PromoCode.Details open={submission !== undefined}>
		<PromoCode.Toggle>Have a promo code?</PromoCode.Toggle>
		<PromoCode.Form action="/cart/promo">
			<PromoCode.Label>Promo code</PromoCode.Label>
			<PromoCode.Input value={submission?.code ?? ""} />
			<PromoCode.Apply>Apply</PromoCode.Apply>
			{submission?.error ? <PromoCode.Error>{submission.error}</PromoCode.Error> : null}
		</PromoCode.Form>
	</PromoCode.Details>
</PromoCode>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[raw({ inlineSize: "100%", maxInlineSize: "24rem" })]}>
			<PromoCode invalid>
				<PromoCode.Applied>
					<PromoCode.Code
						code="WALLS10"
						action="#remove"
						fields={{ code: "WALLS10" }}
						removeLabel="Remove"
					>
						10% off prints
					</PromoCode.Code>
				</PromoCode.Applied>
				<PromoCode.Details open>
					<PromoCode.Toggle>Have a promo code?</PromoCode.Toggle>
					<PromoCode.Form action="#promo">
						<PromoCode.Label>Promo code</PromoCode.Label>
						<PromoCode.Input value="SUMMER24" />
						<PromoCode.Apply>Apply</PromoCode.Apply>
						<PromoCode.Error>SUMMER24 ended on 31 August.</PromoCode.Error>
					</PromoCode.Form>
				</PromoCode.Details>
			</PromoCode>
		</div>
	),
};
