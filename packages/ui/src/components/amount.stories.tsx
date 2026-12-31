/**
 * Money as a headline balance with small cents, and in the signs, currencies, locales and compact
 * form a statement needs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { Amount } from "./amount.js";

/** One labelled line of the statement. */
function Row(handle: Handle<{ label: string; children: RemixNode }>) {
	return () => (
		<div
			mix={css({
				display: "flex",
				justifyContent: "space-between",
				gap: "1.5rem",
				paddingBlock: "0.5rem",
				borderBlockEnd: "1px solid var(--ui-neutral-border)",
			})}
		>
			<span mix={css({ color: "var(--ui-neutral-fg-muted)", fontSize: "0.875rem" })}>
				{handle.props.label}
			</span>
			{handle.props.children}
		</div>
	);
}

export default {
	balance: () => (
		<p mix={css({ margin: 0, fontSize: "2.5rem", fontWeight: "600" })}>
			<Amount value={1284056} currency="EUR" locale="en-IE" smallMinor />
		</p>
	),
	formats: () => (
		<div mix={css({ maxInlineSize: "24rem" })}>
			<Row label="Money in">
				<Amount value={210000} currency="EUR" sign="ledger" />
			</Row>
			<Row label="Money out">
				<Amount value={-2340} currency="EUR" sign="ledger" />
			</Row>
			<Row label="Yen">
				<Amount value={84500} currency="JPY" />
			</Row>
			<Row label="German">
				<Amount value={129950} currency="EUR" locale="de-DE" />
			</Row>
			<Row label="Currency code">
				<Amount value={129950} currency="USD" display="code" />
			</Row>
			<Row label="Compact">
				<Amount value={1250000} currency="USD" compact />
			</Row>
		</div>
	),
} satisfies Stories;
