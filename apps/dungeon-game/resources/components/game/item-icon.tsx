/**
 * The drawing of what is traded, for the menus: the icon of each thing beside its name, and a smaller
 * coin and crystal that stand beside a number.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Dye } from "~/app/services/game/look";
import type { Item } from "~/resources/art/icons";

import { drawingOf, TOKENS } from "~/resources/art/icons";

import { PixelIcon } from "./pixel-icon";

namespace ItemIcon {
	export interface Props {
		item: Item;
		/** The dye of the armor, for the icon of one. The colors of its material without it. */
		paint?: Dye | null;
	}
}

/** Shows the icon of something whose name is beside it. */
export function ItemIcon(handle: Handle<ItemIcon.Props>) {
	return () => {
		let { item, paint = null } = handle.props;
		let { grid, palette } = drawingOf(item, paint);
		return <PixelIcon grid={grid} palette={palette} />;
	};
}

namespace Token {
	export interface Props {
		of: keyof typeof TOKENS;
		/** What is counted, for a screen reader. */
		label: string;
	}
}

/** Shows what a number beside it counts. */
export function Token(handle: Handle<Token.Props>) {
	return () => {
		let { label, of } = handle.props;
		let { grid, palette } = TOKENS[of];
		return <PixelIcon grid={grid} palette={palette} label={label} />;
	};
}
