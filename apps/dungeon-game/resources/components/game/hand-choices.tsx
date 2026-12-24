/**
 * The two hands side by side, to choose the one a weapon or a shield goes in. Each says its button,
 * what it holds now, what changes there and what else comes off, all before the player confirms.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { HandChoice } from "~/app/services/play/hand-choice";
import type { Device } from "~/app/services/play/input";

import { NARROW } from "~/app/services/play/page";

import { Button, HAND_ACTIONS } from "./hint";
import { Pointer } from "./menu";
import { INK } from "./panel";
import { px } from "./pixel-icon";

namespace HandChoices {
	export interface Props {
		t: I18n["t"];
		device: Device;
		/** The hands to choose from, one or both. */
		choices: ReadonlyArray<HandChoice>;
	}
}

/** Shows the hands. Pressing one answers with the `intent` of that hand, and so does its own button. */
export function HandChoices(handle: Handle<HandChoices.Props>) {
	return () => {
		let { choices, device, t } = handle.props;
		return (
			<div
				role="group"
				aria-label={t("belongings.hands.which")}
				style={{ gridTemplateColumns: `repeat(${choices.length}, minmax(0, 1fr))` }}
				mix={css({ display: "grid", gap: px(2) })}
			>
				{choices.map(({ also, better, hand, holds, isBoth, reason, text, worse }, index) => (
					<button
						key={hand}
						type="button"
						name="intent"
						value={`hold-${hand}`}
						data-hand={hand}
						autofocus={index === 0}
						aria-disabled={reason === null ? undefined : "true"}
						mix={css({
							display: "flex",
							alignItems: "start",
							minBlockSize: "var(--finger, 0px)",
							margin: "0",
							padding: `${px(2)} ${px(4)} ${px(3)}`,
							border: "0",
							background: INK.well,
							color: INK.quiet,
							textAlign: "start",
							cursor: "pointer",
							[NARROW]: { paddingInline: `${px(2)} ${px(3)}` },
							"&:focus": { outline: "none", color: "#ffffff", background: INK.row },
							"&:focus > [data-pointer]": { visibility: "visible" },
							"& > [data-pointer]": { paddingBlockStart: px(3) },
						})}
					>
						<Pointer />
						<span mix={css({ display: "grid", flex: "1", minInlineSize: "0" })}>
							<span mix={css({ display: "flex", justifyContent: "space-between", gap: px(4) })}>
								<span mix={css({ color: "#ffffff" })}>{text}</span>
								{device === "touch" ? null : (
									<Button action={HAND_ACTIONS[hand]} device={device} stick="" />
								)}
							</span>
							<span>
								{holds === null
									? t("belongings.hands.holdsNone")
									: t(isBoth ? "belongings.hands.holdsBoth" : "belongings.hands.holds", {
											item: holds,
										})}
							</span>
							<span mix={css({ color: INK.rise })}>{better}</span>
							<span mix={css({ color: "#ffa878" })}>{worse}</span>
							<span mix={css({ color: INK.gold })}>{also}</span>
							<span mix={css({ color: "#ffa878" })}>{reason}</span>
						</span>
					</button>
				))}
			</div>
		);
	};
}
