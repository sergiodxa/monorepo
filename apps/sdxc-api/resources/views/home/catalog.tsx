/**
 * Every operation on sale with the package behind it and its price, as a table whose prices stay in
 * view on a phone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { mf } from "@sdxc/microformats/ui";
import { raw } from "@sdxc/u/general";
import { overflowX } from "@sdxc/u/overflow";
import { font, nowrap, tabularNums, textAlign } from "@sdxc/u/typography";
import { Fragment } from "remix/component";

import type { Operation } from "~/config/catalog";

import {
	INLINE_CODE,
	LINK,
	SECTION,
	SECTION_HEADING,
	SECTION_LEAD,
} from "~/resources/views/home/styles";

/** Table header cell; each column adds its own space after it. */
const TH = [
	raw({
		paddingBlock: "0.75rem",
		borderBottom: "1px solid var(--apis-line)",
		fontSize: "0.8rem",
		fontWeight: "600",
		textTransform: "uppercase",
		letterSpacing: "0.04em",
		color: "var(--apis-ink-soft)",
	}),
];

/** Table body cell; each column adds its own space after it. */
const TD = [
	raw({
		paddingBlock: "1rem",
		borderBottom: "1px solid var(--apis-line)",
		verticalAlign: "top",
	}),
];

/** Space after the id column, tighter on a phone so the price beside it stays in view. */
const ID_CELL = raw({
	paddingInlineEnd: "0.85rem",
	"@media (width < 40rem)": { paddingInlineEnd: "0.6rem" },
});

/**
 * Package column: one line where there is room, and on a phone a long name drops under its
 * scope so the price beside it stays in view.
 */
const PACKAGE_CELL = raw({
	paddingInlineEnd: "1.25rem",
	whiteSpace: "nowrap",
	"@media (width < 40rem)": { paddingInlineEnd: "0.6rem", whiteSpace: "normal" },
});

/**
 * Price column: physical right alignment and tabular mono figures so amounts
 * share one trailing edge down the column.
 */
const PRICE_TH = [...TH, nowrap(), textAlign("right"), tabularNums(), font("mono")];

/** Body cell companion to {@link PRICE_TH}. */
const PRICE_TD = [...TD, nowrap(), textAlign("right"), tabularNums(), font("mono")];

/** Writes an id or a package name so that on a phone it can break after its `.` or its `/`. */
function PhoneBreaks(handle: Handle<{ text: string }>) {
	return () =>
		handle.props.text.split(/(?<=[./])/u).map((part, index) => (
			<Fragment key={part}>
				{index > 0 ? <wbr mix={[raw({ "@media (width >= 40rem)": { display: "none" } })]} /> : null}
				{part}
			</Fragment>
		));
}

namespace Catalog {
	export interface Props {
		/** Priced operations from the catalog. */
		operations: readonly Operation[];
	}
}

/**
 * Renders the `#catalog` section. Each row is a citation of its package, for readers of the page's
 * microformats.
 *
 * @param handle Runtime handle carrying the operations, in the order to list them.
 * @returns The render function producing the section.
 */
export default function Catalog(handle: Handle<Catalog.Props>) {
	return () => {
		let { operations } = handle.props;

		return (
			<section id="catalog" mix={SECTION} aria-labelledby="catalog-heading">
				<h2 id="catalog-heading" mix={SECTION_HEADING}>
					Operations
				</h2>
				<p mix={SECTION_LEAD}>
					Each row wraps one published package. Prices are USDC atomic units (6 decimals) on the
					configured network.
				</p>
				<div
					mix={[
						overflowX("auto"),
						raw({
							borderTop: "1px solid var(--apis-line)",
							borderBottom: "1px solid var(--apis-line)",
						}),
					]}
				>
					<table
						mix={[
							raw({
								width: "100%",
								borderCollapse: "collapse",
								fontSize: "0.95rem",
								textAlign: "left",
							}),
						]}
					>
						<thead>
							<tr>
								<th mix={[TH, ID_CELL]}>Id</th>
								<th mix={[TH, PACKAGE_CELL]}>Package</th>
								<th mix={PRICE_TH}>Price</th>
							</tr>
						</thead>
						<tbody>
							{operations.map((operation) => (
								<tr key={operation.id} mix={[mf("h-cite")]}>
									<td mix={[TD, ID_CELL]}>
										<code mix={[mf("p-name"), ...INLINE_CODE]}>
											<PhoneBreaks text={operation.id} />
										</code>
										<div
											mix={[
												mf("p-summary"),
												raw({
													marginTop: "0.35rem",
													color: "var(--apis-ink-soft)",
													fontSize: "0.85rem",
												}),
											]}
										>
											{operation.description}
										</div>
									</td>
									<td mix={[TD, PACKAGE_CELL]}>
										<a
											href={`https://www.npmjs.com/package/${operation.package}`}
											mix={[mf("u-url"), LINK, font("mono"), raw({ fontSize: "0.9em" })]}
										>
											<PhoneBreaks text={operation.package} />
										</a>
									</td>
									<td mix={[mf("p-x-price"), ...PRICE_TD]}>{operation.priceUsd}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			</section>
		);
	};
}
