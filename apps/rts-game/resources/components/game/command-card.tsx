/**
 * The buttons of what is picked, laid out as the keys that press them. The one under the pointer or the
 * focus says its name, its price and what it is for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css, on } from "remix/component";

import type { Choice } from "~/app/services/play/hud";
import type { Play } from "~/app/services/play/play";

import { KEYS } from "~/app/services/play/hud";

import { Glyph, isSign } from "./glyph";
import { Picture } from "./picture";
import { ResourceIcon } from "./resource-icon";

namespace CommandCard {
	export interface Props {
		play: Play;
	}
}

/** Renders the panel, or nothing when what is picked takes no orders. */
export function CommandCard(handle: Handle<CommandCard.Props>) {
	let pointed: string | null = null;

	/** Says which button is explained. */
	function point(intent: string | null): void {
		pointed = intent;
		void handle.update();
	}

	return () => {
		let { play } = handle.props;
		let { choices } = play.hud;
		let told = choices.find((choice) => choice?.intent === pointed) ?? null;
		return (
			<div mix={css({ position: "relative", flex: "none" })}>
				{told === null ? null : <Explanation choice={told} />}
				<div
					mix={css({
						display: "grid",
						gridTemplateColumns: "repeat(5, var(--slot))",
						gridAutoRows: "var(--slot)",
						gap: "4px",
					})}
				>
					{KEYS.map((_, index) => choices[index] ?? null).map((choice, index) =>
						choice === null ? (
							<span
								key={index}
								mix={css({
									borderRadius: "4px",
									background: "rgb(0 0 0 / 0.2)",
									boxShadow: "inset 0 1px 3px rgb(0 0 0 / 0.4)",
								})}
							/>
						) : (
							<button
								key={index}
								type="button"
								aria-pressed={choice.isOn}
								aria-label={choice.name}
								aria-keyshortcuts={KEYS[index]}
								style={{
									opacity: choice.needs === null ? "1" : "0.4",
									borderColor: choice.isOn ? "var(--accent)" : "rgb(0 0 0 / 0.45)",
								}}
								mix={[
									css({
										position: "relative",
										padding: "0",
										border: "1px solid",
										borderRadius: "4px",
										overflow: "hidden",
										boxShadow:
											"inset 0 1px rgb(255 255 255 / 0.16), inset 0 -2px rgb(0 0 0 / 0.28)",
										background: "color-mix(in srgb, var(--ink) 14%, var(--panel))",
										cursor: "pointer",
										"&:hover": { background: "color-mix(in srgb, var(--ink) 26%, var(--panel))" },
									}),
									on("click", () => play.choose(choice.intent)),
									on("pointerenter", () => point(choice.intent)),
									on("pointerleave", () => point(null)),
									on("focus", () => point(choice.intent)),
									on("blur", () => point(null)),
								]}
							>
								{isSign(choice.intent) ? (
									<span
										style={{ color: choice.intent === "remove" ? "#ff9c8a" : "inherit" }}
										mix={css({ display: "grid", placeItems: "center", blockSize: "100%" })}
									>
										<Glyph sign={choice.intent} size={26} />
									</span>
								) : (
									<Picture icon={choice.icon} name={choice.name} />
								)}
								<kbd
									aria-hidden="true"
									mix={css({
										position: "absolute",
										insetBlockStart: "1px",
										insetInlineStart: "3px",
										fontFamily: "inherit",
										fontSize: "10px",
										fontWeight: "700",
										textShadow: "0 0 3px #000, 0 0 3px #000",
									})}
								>
									{KEYS[index]}
								</kbd>
								{choice.badge === undefined ? null : (
									<span
										aria-hidden="true"
										mix={css({
											position: "absolute",
											insetBlockEnd: "1px",
											insetInlineEnd: "4px",
											fontSize: "15px",
											fontWeight: "700",
											lineHeight: "1.1",
											color: "var(--accent)",
											textShadow: "0 0 3px #000, 0 0 3px #000",
										})}
									>
										{choice.badge}
									</span>
								)}
							</button>
						),
					)}
				</div>
			</div>
		);
	};
}

namespace Explanation {
	export interface Props {
		choice: Choice;
	}
}

/** Renders what a button is for, over the panel. */
function Explanation(handle: Handle<Explanation.Props>) {
	return () => {
		let { about, name, needs, price } = handle.props.choice;
		return (
			<div
				role="tooltip"
				mix={css({
					position: "absolute",
					insetBlockEnd: "calc(100% + 18px)",
					insetInlineStart: "0",
					inlineSize: "290px",
					display: "grid",
					gap: "4px",
					padding: "10px 12px",
					border: "1px solid color-mix(in srgb, var(--accent) 45%, var(--panel))",
					borderRadius: "6px",
					background: "var(--panel)",
					pointerEvents: "none",
					boxShadow: "0 2px 12px rgb(0 0 0 / 0.5)",
				})}
			>
				<strong>{name}</strong>
				{price.length === 0 ? null : (
					<span mix={css({ display: "flex", flexWrap: "wrap", gap: "4px 12px" })}>
						{price.map(({ amount, color, icon, id, isShort, name: resource }) => (
							<span
								key={id}
								style={{ color: isShort ? "#ff8a75" : "inherit" }}
								mix={css({ display: "flex", alignItems: "center", gap: "4px" })}
							>
								<ResourceIcon color={color} icon={icon} size={20} />
								{amount} {resource}
							</span>
						))}
					</span>
				)}
				{about === "" ? null : <span mix={css({ opacity: "0.85" })}>{about}</span>}
				{needs === null ? null : <span mix={css({ color: "#ff8a75" })}>{needs}</span>}
			</div>
		);
	};
}
