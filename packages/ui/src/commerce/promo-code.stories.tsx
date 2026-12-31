/**
 * The promo code of a cart: folded behind its question, on the order with a way to take it off,
 * and refused with the reason.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { PromoCode } from "./promo-code.js";

/** The fold with the field in it; `error` says why the server refused the `value` typed. */
function Field(handle: Handle<{ open?: boolean; value?: string; error?: string }>) {
	return () => (
		<PromoCode.Details open={handle.props.open}>
			<PromoCode.Toggle>Have a promo code?</PromoCode.Toggle>
			<PromoCode.Form action="/cart/promo">
				<PromoCode.Label>Promo code</PromoCode.Label>
				<PromoCode.Input defaultValue={handle.props.value} />
				<PromoCode.Apply>Apply</PromoCode.Apply>
				{handle.props.error === undefined ? null : (
					<PromoCode.Error>{handle.props.error}</PromoCode.Error>
				)}
			</PromoCode.Form>
		</PromoCode.Details>
	);
}

export default {
	folded: () => (
		<div mix={css({ maxInlineSize: "24rem" })}>
			<PromoCode>
				<Field />
			</PromoCode>
		</div>
	),
	applied: () => (
		<div mix={css({ maxInlineSize: "24rem" })}>
			<PromoCode>
				<PromoCode.Applied>
					<PromoCode.Code
						code="WALLS10"
						action="/cart/promo/remove"
						fields={{ code: "WALLS10" }}
						removeLabel="Remove"
					>
						10% off prints
					</PromoCode.Code>
					<PromoCode.Code
						code="WELCOME"
						action="/cart/promo/remove"
						fields={{ code: "WELCOME" }}
						removeLabel="Remove"
					>
						Free shipping on a first order
					</PromoCode.Code>
				</PromoCode.Applied>
				<Field />
			</PromoCode>
		</div>
	),
	refused: () => (
		<div mix={css({ maxInlineSize: "24rem" })}>
			<PromoCode invalid>
				<Field open value="SUMMER24" error="SUMMER24 ended on 31 August." />
			</PromoCode>
		</div>
	),
} satisfies Stories;
