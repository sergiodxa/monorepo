/**
 * A price in its three sizes, on sale with the saving worked out, split into payments, and set
 * inside a sentence.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { Price } from "./price.js";

export default {
	sizes: () => (
		<div mix={css({ display: "grid", gap: "1rem" })}>
			<Price amount={4500} currency="USD" size="sm" />
			<Price amount={4500} currency="USD" />
			<Price amount={4500} currency="USD" size="lg" />
		</div>
	),
	onSale: () => (
		<div mix={css({ display: "grid", gap: "1rem" })}>
			<Price amount={3600} currency="USD" compareAt={4500} size="sm" />
			<Price amount={3600} currency="USD" compareAt={4500} />
			<Price amount={3600} currency="USD" compareAt={4500} size="lg" />
			<Price amount={129900} currency="EUR" locale="de-DE" compareAt={159900} size="lg">
				<Price.Current />
				<Price.Compare>Vorher</Price.Compare>
				<Price.Save>Spare</Price.Save>
			</Price>
		</div>
	),
	installments: () => (
		<Price amount={2900} currency="USD" installments={4}>
			<Price.Current>From</Price.Current>
			<Price.Installments />
		</Price>
	),
	insideText: () => (
		<p mix={css({ margin: 0, maxInlineSize: "28rem" })}>
			The oak frame adds <Price amount={1800} currency="USD" size="sm" inline /> to any print, and
			the walnut one <Price amount={2400} currency="USD" compareAt={3000} size="sm" inline /> this
			week.
		</p>
	),
} satisfies Stories;
