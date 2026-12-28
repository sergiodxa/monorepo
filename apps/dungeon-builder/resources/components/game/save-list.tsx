/**
 * The saves of this browser, the newest first, each to go on from or to delete.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css, on } from "remix/component";

import type { Listing } from "~/app/models/saved-dungeons";
import type { Session } from "~/app/services/play/session";

import { Tally } from "./tally";

namespace SaveList {
	export interface Props {
		session: Session;
		/** Goes to a save. */
		open: (listing: Listing) => void;
		/** Deletes one, once the player agrees. */
		remove: (listing: Listing) => void;
	}
}

/** Renders the list, or that there is nothing in it. */
export function SaveList(handle: Handle<SaveList.Props>) {
	return () => {
		let { open, remove, session } = handle.props;
		let { play, saves, words } = session;
		let { menu } = words;
		let listings = saves.list();
		if (listings.length === 0) return <p>{menu.none}</p>;
		return (
			<ul mix={css({ display: "grid", gap: "8px", margin: "0", padding: "0", listStyle: "none" })}>
				{listings.map((listing, index) => {
					let { id, kind, summary } = listing;
					let name = listing.name === "" ? menu.nameless : listing.name;
					let label = `${name}, ${menu.kinds[kind]}`;
					return (
						<li
							key={`${id} ${kind}`}
							mix={css({
								display: "grid",
								gridTemplateColumns: "minmax(0, 1fr) auto",
								gap: "4px 14px",
								alignItems: "center",
								padding: "10px 12px",
								border: "1px solid var(--line)",
								borderRadius: "10px",
							})}
						>
							<div mix={css({ display: "grid", gap: "4px" })}>
								<p mix={css({ overflowWrap: "anywhere" })}>
									<strong>{name}</strong>
								</p>
								<p mix={css({ fontSize: "13px", color: "var(--faint)" })}>
									{menu.kinds[kind]}
									{summary === null ? null : ` · ${session.dateOf(summary.savedAt)}`}
								</p>
								{summary === null || play === null ? (
									<p mix={css({ fontSize: "13px", color: "var(--warn)" })}>{menu.unreadable}</p>
								) : (
									<Tally
										art={play.art}
										words={words}
										ether={summary.ether}
										played={summary.played}
										tally={summary.tally}
									/>
								)}
							</div>
							<div mix={css({ display: "grid", gap: "6px" })}>
								{summary === null ? null : (
									<button
										data-first={index === 0 ? "" : undefined}
										type="button"
										aria-label={`${menu.open}: ${label}`}
										mix={on("click", () => open(listing))}
									>
										{menu.open}
									</button>
								)}
								<button
									type="button"
									aria-label={`${menu.delete}: ${label}`}
									mix={on("click", () => remove(listing))}
								>
									{menu.delete}
								</button>
							</div>
						</li>
					);
				})}
			</ul>
		);
	};
}
