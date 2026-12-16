/**
 * New recovery codes in two columns, with one button that copies them all. It is the only
 * time they can be read, so they are set large, in a face that tells look-alikes apart.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { bg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { flex, flexCol, gap, items } from "@sdxc/u/layout";
import { is, m, p } from "@sdxc/u/size";
import { css } from "remix/component";

import CopyButton from "~/resources/components/copy-button";

/** Renders the list and its copy button. */
export default function RecoveryCodeList(
	handle: Handle<{ codes: string[]; labels: { list: string; copy: string; copied: string } }>,
) {
	return () => {
		let { codes, labels } = handle.props;

		return (
			<div mix={[flex(), flexCol(), items("center"), gap(4)]}>
				<ul
					aria-label={labels.list}
					mix={[
						m(0),
						p(4),
						is("100%"),
						rounded("lg"),
						bg("neutral.bg-tint-hover"),
						css({
							listStyle: "none",
							display: "grid",
							gridTemplateColumns: "repeat(auto-fit, minmax(8.5rem, 1fr))",
							gap: "0.5rem 1rem",
							textAlign: "center",
						}),
					]}
				>
					{codes.map((code) => (
						<li key={code}>
							<code>{code}</code>
						</li>
					))}
				</ul>
				<CopyButton value={codes.join("\n")} label={labels.copy} copiedLabel={labels.copied} />
			</div>
		);
	};
}
