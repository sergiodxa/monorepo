/**
 * Part of the audit log: some visits and, under them, whatever loads the older ones once it is
 * scrolled near. What loads is another of these, so the list goes on to its end inside one card.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { LazyFrame } from "@sdxc/lazy-frame/ui";
import { borderEdge, fg } from "@sdxc/u/color";
import { m, p } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { text, textAlign } from "@sdxc/u/typography";

import type { AuditItem } from "~/app/http/view-models/audit";

import { AuditEntry } from "~/resources/views/admin/audit-entry";
import { AuditVisit } from "~/resources/views/admin/audit-visit";

/** How far below the screen the older visits start loading, so they are there when reached. */
const REACH = "800px 0px";

namespace AuditList {
	export interface Props {
		/** Words each entry around the people and apps it links. */
		intl: I18n<any>;
		items: AuditItem[];
		/** The address of the page that starts with these visits. */
		href: string;
		/** The page that starts after these, and where its list alone comes from. */
		older: { href: string; src: string } | null;
		/** Whether to say that nothing older is left, after some of it was loaded. */
		isEnd: boolean;
		labels: {
			/** Names the list for assistive technology. */
			list: string;
			refused: string;
			matched: string;
			older: string;
			loading: string;
			end: string;
		};
	}
}

/** Separates what follows something from it, as the rows of a card are. */
function ruled() {
	return when(
		"& > * + *",
		borderEdge("block-start", { color: "neutral", width: 1, style: "solid" }),
	);
}

/** Renders the visits, then the link that becomes the older ones. */
export default function AuditList(handle: Handle<AuditList.Props>) {
	return () => {
		let { intl, items, href, older, isEnd, labels } = handle.props;
		let { refused, matched } = labels;

		return (
			<div mix={[ruled()]}>
				<div role="list" aria-label={labels.list} mix={[ruled()]}>
					{items.map((item) =>
						item.kind === "visit" ? (
							<AuditVisit visit={item} intl={intl} refused={refused} matched={matched} />
						) : (
							<AuditEntry row={item.row} intl={intl} refused={refused} />
						),
					)}
				</div>
				{older && (
					<LazyFrame
						src={older.src}
						url={older.href}
						parentUrl={href}
						rootMargin={REACH}
						fallback={
							<p
								role="status"
								mix={[m(0), p(4), textAlign("center"), text("sm"), fg("neutral.muted")]}
							>
								{labels.loading}
							</p>
						}
					>
						<p mix={[m(0), p(4), textAlign("center"), text("sm")]}>
							<a href={older.href} rel="next" mix={[fg("neutral.emphasis")]}>
								{labels.older}
							</a>
						</p>
					</LazyFrame>
				)}
				{isEnd && (
					<p mix={[m(0), p(4), textAlign("center"), text("sm"), fg("neutral.muted")]}>
						{labels.end}
					</p>
				)}
			</div>
		);
	};
}
