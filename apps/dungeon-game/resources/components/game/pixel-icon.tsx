/**
 * A small drawing among the texts of a menu, from the same grids of palette keys the game's art is
 * drawn with. One of its pixels is as large as one of the letters', through the `--pixel` length.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Grid, Palette } from "~/resources/art/sprite";

/** A length in pixels of the game, as large as the menus draw them. */
export function px(count: number): string {
	return `calc(var(--pixel) * ${count})`;
}

/** One path for each color of a drawing, with a rectangle for each run of the same color. */
function pathsOf(grid: Grid): Map<string, string> {
	let paths = new Map<string, string>();
	for (let [y, row] of grid.entries()) {
		for (let { 0: run, index: x } of row.matchAll(/([^.])\1*/g)) {
			paths.set(run[0]!, `${paths.get(run[0]!) ?? ""}M${x} ${y}h${run.length}v1h-${run.length}z`);
		}
	}
	return paths;
}

namespace PixelIcon {
	export interface Props {
		grid: Grid;
		palette: Palette;
		/** What it says to a screen reader, for a drawing that is not repeated by a text beside it. */
		label?: string;
	}
}

/** Shows the drawing. */
export function PixelIcon(handle: Handle<PixelIcon.Props>) {
	return () => {
		let { grid, label, palette } = handle.props;
		let [width, height] = [grid[0]!.length, grid.length];
		let paths = [...pathsOf(grid)].map(([key, path]) => (
			<path key={key} d={path} fill={palette[key]} />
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
