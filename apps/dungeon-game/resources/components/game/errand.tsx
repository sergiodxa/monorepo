/**
 * What a new character has to do next, in a line under the status for as long as it is still to be done.
 * On a phone held sideways it goes to the other end, away from the button of the pause.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Errand } from "~/app/services/game/beginning";

import { SAFE, SIDEWAYS } from "~/app/services/play/page";

import { INK } from "./panel";
import { px } from "./pixel-icon";

namespace ErrandLine {
	export interface Props {
		t: I18n["t"];
		/** What is still to be done, or null to show nothing. */
		errand: Errand | null;
	}
}

/** Shows the line. A screen reader reads it out when it changes. */
export function ErrandLine(handle: Handle<ErrandLine.Props>) {
	return () => {
		let { errand, t } = handle.props;
		return (
			<div
				role="status"
				mix={css({
					position: "fixed",
					insetBlockStart: `calc(${SAFE.top} + var(--status, 0px) + ${px(2)})`,
					insetInlineStart: `calc(${SAFE.left} + ${px(2)})`,
					maxInlineSize: `calc(100vw - ${SAFE.left} - ${SAFE.right} - ${px(4)})`,
					[SIDEWAYS]: {
						insetBlockStart: `calc(${SAFE.top} + ${px(21)})`,
						insetInlineStart: "auto",
						insetInlineEnd: `calc(${SAFE.right} + ${px(2)})`,
					},
					pointerEvents: "none",
				})}
			>
				{errand === null ? null : (
					<p
						mix={css({
							margin: "0",
							padding: `${px(2)} ${px(5)} ${px(3)}`,
							background: INK.window,
							color: INK.gold,
						})}
					>
						{t(`beginning.errands.${errand}`)}
					</p>
				)}
			</div>
		);
	};
}
