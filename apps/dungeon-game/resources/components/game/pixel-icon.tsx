/**
 * A small drawing among the texts of a menu, from the same grids of palette keys the game's art is
 * drawn with. One of its pixels is as large as one of the letters', through the `--pixel` length.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Plate } from "~/resources/art/bitmap";

import { bitmapPaths } from "~/resources/art/paths";

/** A length in pixels of the game, as large as the menus draw them. */
export function px(count: number): string {
	return `calc(var(--pixel) * ${count})`;
}

namespace PixelIcon {
	export interface Props extends Plate {
		/** What it says to a screen reader, for a drawing that is not repeated by a text beside it. */
		label?: string;
		/** Shows all of it in the color of the text around it, in place of its own. */
		isInked?: boolean;
	}
}

/** The size of a drawing, and the path and the paint of each of its colors. */
function readArt(art: Plate) {
	let { colors, height, width } = art.bitmap;
	return { width, height, colors, paths: bitmapPaths(art.bitmap) };
}

/** Shows the drawing. */
export function PixelIcon(handle: Handle<PixelIcon.Props>) {
	return () => {
		let { isInked = false, label } = handle.props;
		let { colors, height, paths: traced, width } = readArt(handle.props);
		let paths = [...traced].map(([key, path]) => (
			<path key={key} d={path} fill={isInked ? "currentColor" : colors[key]} />
		));
		let style = { inlineSize: px(width), blockSize: px(height) };
		let look = css({ display: "block", flex: "none", shapeRendering: "crispEdges" });
		let viewBox = `0 0 ${width} ${height}`;
		if (label === undefined) {
			return (
				<svg aria-hidden="true" viewBox={viewBox} style={style} mix={look}>
					{paths}
				</svg>
			);
		}
		return (
			<svg role="img" aria-label={label} viewBox={viewBox} style={style} mix={look}>
				{paths}
			</svg>
		);
	};
}
