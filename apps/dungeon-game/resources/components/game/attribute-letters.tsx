/**
 * What a prayer did to an attribute, in letters: an arrow up beside the one that keeps growing, or the
 * old letter and the new one with an arrow between them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Written } from "~/app/services/game/growth/layers";
import type { Grid, Palette } from "~/resources/art/sprite";

import { INK } from "./panel";
import { PixelIcon, px } from "./pixel-icon";

/** The arrow of an attribute that grew, or that will at the next prayer. */
export const RISE: Grid = [
	"...o...",
	"..owo..",
	".owgdo.",
	"owggddo",
	"ooggdoo",
	".oggdo.",
	".ooooo.",
];

/** The same arrow, from one letter to the next. */
const NEXT: Grid = [
	"....oo...",
	"ooooowo..",
	"owwwwwgo.",
	"ogggggggo",
	"odddddgo.",
	"ooooogo..",
	"....oo...",
];

/** The colors of both arrows. */
export const RISE_PAINT: Palette = { o: "#0a0818", w: "#f0ffd8", g: "#a0f070", d: "#48a848" };

namespace AttributeLetters {
	export interface Props {
		t: I18n["t"];
		of: Written;
	}
}

/** Shows the letters. */
export function AttributeLetters(handle: Handle<AttributeLetters.Props>) {
	return () => {
		let {
			of: { after, before, isNewLetter },
			t,
		} = handle.props;
		return (
			<>
				<span
					aria-hidden="true"
					mix={css({ display: "flex", alignItems: "center", gap: px(5), color: INK.text })}
				>
					<span mix={css({ inlineSize: px(7) })}>{before}</span>
					<PixelIcon grid={isNewLetter ? NEXT : RISE} palette={RISE_PAINT} />
					{isNewLetter ? <span mix={css({ color: INK.gold })}>{after}</span> : null}
				</span>
				<span
					mix={css({
						position: "absolute",
						inlineSize: "1px",
						blockSize: "1px",
						overflow: "hidden",
						clipPath: "inset(50%)",
					})}
				>
					{isNewLetter
						? t("growth.statue.rose", { before, after })
						: t("growth.statue.same", { letter: after })}
				</span>
			</>
		);
	};
}
