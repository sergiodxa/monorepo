/**
 * The bar of what can be done at a counter, one option under the other, with the way out at its foot. The
 * one in sight stays lit while the pointer is inside it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Offer } from "~/app/services/play/trade-offers";

import { OFFER_INTENT } from "~/app/services/play/focus";

import { Choice, Pointer } from "./menu";
import { INK } from "./panel";
import { px } from "./pixel-icon";

namespace CounterBar {
	export interface Props {
		label: string;
		/** What each option answers the page with. */
		intent: string;
		/** The options. One with an offer does it when it is pressed, and the others open what they have. */
		parts: ReadonlyArray<{ id: string; name: string; direct: Offer | undefined }>;
		/** The part in sight. */
		value: string;
		/** Whether the pointer is inside that part, so the arrows only come back to it. */
		isInside: boolean;
		/** What the way out says. */
		leave: string;
	}
}

/** Shows the options. The page answers their bubbling `click` and `focusin` events. */
export function CounterBar(handle: Handle<CounterBar.Props>) {
	return () => {
		let { intent, isInside, label, leave, parts, value } = handle.props;
		return (
			<nav
				aria-label={label}
				data-grid="apart"
				mix={css({ display: "flex", flexDirection: "column" })}
			>
				{parts.map(({ direct, id, name }) => {
					let isOpen = id === value;
					return (
						<div key={id} data-resting={isInside && !isOpen ? "" : undefined}>
							<button
								type="button"
								name="intent"
								value={direct === undefined ? intent : `${OFFER_INTENT}${direct.id}`}
								aria-disabled={direct == null || direct.reason === null ? undefined : "true"}
								data-part={id}
								aria-current={isOpen ? "true" : undefined}
								autofocus={isOpen}
								mix={css({
									display: "flex",
									alignItems: "center",
									boxSizing: "border-box",
									inlineSize: "100%",
									minBlockSize: "var(--finger, 0px)",
									margin: "0",
									padding: `${px(1)} ${px(6)} ${px(1)} ${px(3)}`,
									border: "0",
									background: "none",
									color: INK.quiet,
									whiteSpace: "nowrap",
									textAlign: "start",
									cursor: "pointer",
									"&[aria-current]": {
										color: INK.gold,
										background: INK.well,
										boxShadow: `inset ${px(1)} 0 0 ${INK.gold}`,
									},
									"&:focus": { outline: "none", color: "#ffffff", background: INK.row },
									"&:focus > [data-pointer]": { visibility: "visible" },
								})}
							>
								<Pointer />
								{name}
							</button>
						</div>
					);
				})}
				<div
					data-resting={isInside ? "" : undefined}
					mix={css({ display: "grid", marginBlockStart: px(4), marginInlineStart: px(-1) })}
				>
					<Choice intent="back">{leave}</Choice>
				</div>
			</nav>
		);
	};
}
