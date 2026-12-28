/**
 * The character on a stone that turns, as large as the screen lets it be. It turns on its own until the
 * player does it: left and right turn it by a quarter from any button of the screen, and so does pressing
 * either half of it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Facing } from "~/app/services/game/types";
import type { StandPictures } from "~/resources/art/artwork";

import { NARROW, SIDEWAYS } from "~/app/services/play/page";

import { Figure } from "./figure";
import { INK } from "./panel";
import { PixelIcon, px } from "./pixel-icon";

/** The sides in the order they come up when it turns to the right. */
export const SIDES = ["down", "right", "up", "left"] as const satisfies ReadonlyArray<Facing>;

/** The arrow at each side, by where it leads. */
const ARROWS = {
	last: ["...oo", "..owo", ".owwo", "owwwo", ".owwo", "..owo", "...oo"],
	next: ["oo...", "owo..", "owwo.", "owwwo", "owwo.", "owo..", "oo..."],
} as const;

/** The empty rows under the stone, which the window leaves out. */
const UNDER = 5;

namespace Turntable {
	export interface Props {
		pictures: StandPictures;
		/** The side it stays on, or null while it turns on its own. */
		facing: Facing | null;
		t: I18n["t"];
	}
}

/** Shows it. Its change event bubbles with the side, in a field called `facing`. */
export function Turntable(handle: Handle<Turntable.Props>) {
	return () => {
		let { facing, pictures, t } = handle.props;
		let at = SIDES.indexOf(facing ?? "down");
		return (
			<fieldset
				data-tabs
				aria-label={t("create.turn")}
				mix={css({
					position: "relative",
					display: "grid",
					alignContent: "end",
					justifyContent: "center",
					minInlineSize: "0",
					margin: "0",
					padding: "0",
					border: "0",
					overflow: "hidden",
					background: INK.well,
					color: INK.faint,
					boxShadow: `inset ${px(1)} ${px(1)} 0 ${INK.seam}, inset ${px(-1)} ${px(-1)} 0 ${INK.row}`,
					"&:focus-within": { background: INK.row, color: "#ffffff" },
					"& > canvas": { marginBlockEnd: px(-UNDER * 3) },
					[NARROW]: { "--figure-scale": "2.5", "& > canvas": { marginBlockEnd: px(-UNDER * 2) } },
					[SIDEWAYS]: { "--figure-scale": "2.5", "& > canvas": { marginBlockEnd: px(-UNDER * 2) } },
				})}
			>
				<Figure pictures={pictures} scale={3} turns facing={facing ?? undefined} />
				{SIDES.map((side, index) => {
					let isNext = index === (at + 1) % SIDES.length;
					let isLast = index === (at + SIDES.length - 1) % SIDES.length;
					return (
						<label
							key={side}
							style={{
								insetInline: isNext ? "50% 0" : "0 50%",
								pointerEvents: isNext || isLast ? "auto" : "none",
								justifyContent: isNext ? "end" : "start",
							}}
							mix={css({
								position: "absolute",
								insetBlock: "0",
								display: "flex",
								alignItems: "end",
								padding: px(4),
								cursor: "pointer",
							})}
						>
							<input
								type="radio"
								name="facing"
								value={side}
								checked={index === at}
								aria-label={t(`create.sides.${side}`)}
								mix={css({ position: "absolute", opacity: "0", pointerEvents: "none" })}
							/>
							{isNext || isLast ? (
								<PixelIcon
									grid={ARROWS[isNext ? "next" : "last"]}
									palette={{ w: INK.gold, o: INK.seam }}
								/>
							) : null}
						</label>
					);
				})}
			</fieldset>
		);
	};
}
