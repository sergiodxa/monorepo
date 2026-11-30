/**
 * The page for an address the house has no room at: a misplaced-card note in the site's
 * voice, a search over everything, and the rooms that do exist.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";

import type { View } from "~/resources/views/demo-personal/hesper-vane/view";

import {
	Frame,
	inkLink,
	PageTitle,
	pageColumn,
	ROOMS,
	siteHref,
} from "~/resources/views/demo-personal/hesper-vane/frame";

namespace NotFoundPage {
	export interface Props {
		view: View;
	}
}

/** The missing page, with a search and every room's door. */
export function NotFoundPage(handle: Handle<NotFoundPage.Props>) {
	return () => {
		let { view } = handle.props;
		return (
			<Frame prefs={view.prefs}>
				<div
					mix={[
						pageColumn("40rem"),
						vstack({ gap: 5, align: "center" }),
						raw({ textAlign: "center" }),
					]}
				>
					<PageTitle
						eyebrow="Not on any shelf"
						title="This page has been misfiled"
						dek="Or it was never written. Either way, it is not where the address says it should be."
					/>
					<form method="get" action={siteHref("search")} role="search">
						<label
							htmlFor="hv-missing"
							mix={[
								raw({
									display: "block",
									fontStyle: "italic",
									color: "var(--hv-soft)",
									marginBlockEnd: "0.5rem",
								}),
							]}
						>
							Search the house instead
						</label>
						<input
							id="hv-missing"
							type="search"
							name="q"
							mix={[
								raw({
									font: "inherit",
									fontSize: "1.125rem",
									padding: "0.5rem 0.75rem",
									border: "1px solid var(--hv-rule)",
									backgroundColor: "transparent",
									color: "var(--hv-ink)",
									inlineSize: "min(22rem, 80vw)",
								}),
							]}
						/>
					</form>
					<p mix={[raw({ margin: "1rem 0 0", lineHeight: "2" })]}>
						Or try a room:{" "}
						{ROOMS.map((room, index) => (
							<>
								<a href={siteHref(room.path)} mix={[inkLink()]}>
									{room.label}
								</a>
								{index < ROOMS.length - 1 ? " · " : null}
							</>
						))}
					</p>
				</div>
			</Frame>
		);
	};
}
