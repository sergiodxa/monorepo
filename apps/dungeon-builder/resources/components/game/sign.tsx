/**
 * A sign of the game inside a panel, enlarged by a whole number so its pixels stay square. It is decoration:
 * whoever shows it says in words what it stands for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css, ref } from "remix/component";

import type { Art, IconId } from "~/resources/art/types";

namespace Sign {
	export interface Props {
		art: Art;
		id: IconId;
		/** Pixels of the page for each pixel of the drawing. */
		scale?: 1 | 2 | 3;
	}
}

/** Renders the sign. */
export function Sign(handle: Handle<Sign.Props>) {
	let canvas: HTMLCanvasElement | null = null;
	let shown: IconId | null = null;

	/** Paints the sign, unless it is the one already there. */
	function paint(): void {
		let { art, id } = handle.props;
		let context = canvas?.getContext("2d");
		if (!context || shown === id) return;
		shown = id;
		let { height, image, width, x, y } = art.icon(id);
		context.clearRect(0, 0, width, height);
		context.drawImage(image, x, y, width, height, 0, 0, width, height);
	}

	return () => {
		let { art, id, scale = 2 } = handle.props;
		let { height, width } = art.icon(id);
		handle.queueTask(paint);
		return (
			<canvas
				aria-hidden="true"
				width={width}
				height={height}
				style={{ inlineSize: `${width * scale}px`, blockSize: `${height * scale}px` }}
				mix={[
					css({ display: "block", flex: "none", imageRendering: "pixelated" }),
					ref((node: HTMLCanvasElement) => {
						canvas = node;
						shown = null;
						paint();
					}),
				]}
			/>
		);
	};
}
