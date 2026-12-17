/**
 * New recovery codes in columns that all hold the same number, with buttons that copy or
 * print them all. It is the only time they can be read, so their face tells look-alikes apart.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { bg, border, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { flex, items, justify } from "@sdxc/u/layout";
import { is, m, p, pb, pi } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";

import { CodeValue } from "~/resources/components/code-value";
import CopyButton from "~/resources/components/copy-button";
import { PrintButton } from "~/resources/components/print-button";
import { RecoveryCodeSheet } from "~/resources/components/recovery-code-sheet";

/** Room for five columns. Ten codes split evenly into two or five, so it never uses three or four. */
const WIDE = "@container (min-width: 40rem)";

export namespace RecoveryCodeList {
	export interface Labels {
		/** What the list is, over it. */
		list: string;
		copy: string;
		copied: string;
		print: string;
		/** What the printed page says around the codes. */
		sheet: RecoveryCodeSheet.Labels;
	}
}

/** Renders the list with its buttons, and the sheet it prints as. */
export default function RecoveryCodeList(
	handle: Handle<{ codes: string[]; labels: RecoveryCodeList.Labels }>,
) {
	let captionId = `${handle.id}-caption`;

	return () => {
		let { codes, labels } = handle.props;

		return (
			<div
				mix={[
					is("100%"),
					rounded("lg"),
					border({ color: "neutral", width: 1 }),
					bg("neutral.tint"),
					raw({ overflow: "hidden", containerType: "inline-size" }),
				]}
			>
				<div
					mix={[
						flex(),
						items("center"),
						justify("between"),
						pi("1rem", "0.5rem"),
						pb(1.5),
						raw({ borderBlockEnd: "1px solid var(--ui-neutral-border)" }),
					]}
				>
					<span id={captionId} mix={[text("sm"), fg("neutral.muted")]}>
						{labels.list}
					</span>
					<div mix={[flex(), items("center")]}>
						<PrintButton label={labels.print} />
						<CopyButton value={codes.join("\n")} label={labels.copy} copiedLabel={labels.copied} />
					</div>
				</div>
				<ul
					aria-labelledby={captionId}
					mix={[
						m(0),
						p(4),
						raw({
							listStyle: "none",
							display: "grid",
							gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
							[WIDE]: { gridTemplateColumns: "repeat(5, minmax(0, 1fr))" },
							gap: "0.5rem 1rem",
							textAlign: "center",
						}),
					]}
				>
					{codes.map((code) => (
						<li key={code}>
							<CodeValue>{code}</CodeValue>
						</li>
					))}
				</ul>
				<RecoveryCodeSheet codes={codes} labels={labels.sheet} />
			</div>
		);
	};
}
