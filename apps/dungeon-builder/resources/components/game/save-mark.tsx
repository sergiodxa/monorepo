/**
 * What the automatic save says: a word that goes away when it went well, and why, for as long as it lasts,
 * when it did not.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Session } from "~/app/services/play/session";

namespace SaveMark {
	export interface Props {
		session: Session;
	}
}

/** Renders the mark, or nothing before the first automatic save. */
export function SaveMark(handle: Handle<SaveMark.Props>) {
	return () => {
		let { automatic, words } = handle.props.session;
		if (automatic === null) return null;
		let { count, error } = automatic;
		if (error !== null) {
			return (
				<p
					key="failed"
					role="alert"
					mix={css({
						maxInlineSize: "260px",
						margin: "0",
						padding: "6px 12px",
						borderRadius: "4px 8px 8px 4px",
						borderInlineStart: "3px solid var(--warn)",
						background: "var(--panel)",
					})}
				>
					{words.menu.notSaved} {words.menu.errors[error.reason]}
				</p>
			);
		}
		return (
			<p
				key={count}
				mix={css({
					margin: "0",
					padding: "1px 10px",
					borderRadius: "8px",
					background: "var(--panel)",
					fontSize: "12px",
					color: "var(--faint)",
					"@keyframes fade": { from: { opacity: "1" }, to: { opacity: "0", visibility: "hidden" } },
					animation: "fade 400ms 2200ms both",
				})}
			>
				{words.menu.saved}
			</p>
		);
	};
}
