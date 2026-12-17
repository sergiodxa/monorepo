/**
 * The page control both admin listings share. Every destination is a plain link the
 * server already resolved, so paging needs no script. A wide list shows page numbers; a
 * narrow one shows "Page 2 of 7" between the two links, so the row always fits.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { justify } from "@sdxc/u/layout";
import { is, mbs } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { tabularNums, text } from "@sdxc/u/typography";
import { Pagination } from "@sdxc/ui";

import type { AdminView } from "~/app/http/view-models/admin";

/** The container the row names on its root, so it answers the list's width. */
const CONTAINER = "list-pagination";

/** Where the longest row of page numbers stops fitting. */
const NARROW = `@container ${CONTAINER} (width < 38rem)`;

/** Where the page numbers fit, and the status line gives way to them. */
const WIDE = `@container ${CONTAINER} (width >= 38rem)`;

namespace ListPagination {
	export interface Props {
		pagination: AdminView.Pagination;
	}
}

/**
 * Renders the page links, or nothing when there is only one page.
 *
 * Previous and next render as inert, non-navigating links at the ends of the range,
 * keeping the control's shape stable as the page count changes.
 */
export default function ListPagination(handle: Handle<ListPagination.Props>) {
	return () => {
		let { pagination } = handle.props;
		if (!pagination.visible) return null;

		return (
			<Pagination
				aria-label={pagination.label}
				mix={[mbs(4), raw({ containerType: "inline-size", containerName: CONTAINER })]}
			>
				<Pagination.List
					mix={[is("100%"), when(WIDE, justify("center")), when(NARROW, justify("between"))]}
				>
					<Pagination.Item>
						{pagination.previous.href ? (
							<Pagination.Link href={pagination.previous.href}>
								{pagination.previous.label}
							</Pagination.Link>
						) : (
							<Pagination.Link aria-disabled="true">{pagination.previous.label}</Pagination.Link>
						)}
					</Pagination.Item>

					{pagination.pages.map((item, index) => (
						<Pagination.Item
							key={item.type === "page" ? item.number : `gap-${index}`}
							mix={[when(NARROW, raw({ display: "none" }))]}
						>
							{item.type === "page" ? (
								<Pagination.Link href={item.href} aria-current={item.current ? "page" : undefined}>
									{String(item.number)}
								</Pagination.Link>
							) : (
								<Pagination.Link aria-disabled="true">…</Pagination.Link>
							)}
						</Pagination.Item>
					))}

					<Pagination.Item
						mix={[
							text("sm"),
							fg("neutral.muted"),
							tabularNums(),
							when(WIDE, raw({ display: "none" })),
						]}
					>
						{pagination.status}
					</Pagination.Item>

					<Pagination.Item>
						{pagination.next.href ? (
							<Pagination.Link href={pagination.next.href}>{pagination.next.label}</Pagination.Link>
						) : (
							<Pagination.Link aria-disabled="true">{pagination.next.label}</Pagination.Link>
						)}
					</Pagination.Item>
				</Pagination.List>
			</Pagination>
		);
	};
}
