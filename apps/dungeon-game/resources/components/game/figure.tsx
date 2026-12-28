/**
 * The character standing in a window, drawn from the same pictures the game walks around with and
 * several times larger. It can turn, so the player sees its back and its sides.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css, ref } from "remix/component";

import type { Facing } from "~/app/services/game/types";
import type { Portrait } from "~/app/services/play/render/arms";
import type { StandPictures } from "~/resources/art/artwork";

import { drawPortrait } from "~/app/services/play/render/arms";
import { KEEPER } from "~/resources/art/keeper";
import { DETAIL } from "~/resources/art/sprite";

import { px } from "./pixel-icon";

/** The place it stands in, in pixels of the drawings, with its feet where the tallest hair still fits. */
const STAND = { width: 40, height: 56, feet: 50 } as const;

/** What it shows as it turns, with the seconds each view lasts. The front is the one to look at. */
const TURNS = [
	{ facing: "down", time: 3 },
	{ facing: "right", time: 0.9 },
	{ facing: "up", time: 1.2 },
	{ facing: "left", time: 0.9 },
] as const;

/** The colors of the stone it stands on, from the edge in. */
const STONE = ["#0a0818", "#2c3270", "#3c4690"] as const;

namespace Figure {
	export interface Props {
		pictures: StandPictures;
		/** What it holds, with the drawings of it. Without them its hands are empty. */
		held?: Portrait["held"];
		/**
		 * How many pixels of the letters each of the drawing's takes. A page with less room draws it
		 * smaller with `--figure-scale`.
		 */
		scale: number;
		turns?: boolean;
		/** The side it keeps showing, which stops it from turning. */
		facing?: Facing;
	}
}

/** Draws the round stone, one row at a time so its edge stays made of pixels. */
function drawStone(context: CanvasRenderingContext2D): void {
	for (let [index, color] of STONE.entries()) {
		let [wide, tall] = [17 - index * 1.5, 4.5 - index];
		context.fillStyle = color;
		for (let y = Math.ceil(-tall); y <= tall; y++) {
			let half = Math.round(wide * Math.sqrt(1 - (y / tall) ** 2));
			if (half > 0) context.fillRect(STAND.width / 2 - half, STAND.feet - 2 + y, half * 2, 1);
		}
	}
}

/** Shows the character. */
export function Figure(handle: Handle<Figure.Props>) {
	let canvas: HTMLCanvasElement | null = null;
	let turn = 0;
	let timer: ReturnType<typeof setTimeout> | undefined;

	/** Draws the view of this moment. */
	function paint(): void {
		let context = canvas?.getContext("2d");
		if (context === undefined || context === null) return;
		let { facing = TURNS[turn]!.facing, held, pictures } = handle.props;
		context.setTransform(1, 0, 0, 1, 0, 0);
		context.clearRect(0, 0, STAND.width, STAND.height);
		drawStone(context);
		context.imageSmoothingEnabled = false;
		context.setTransform(DETAIL, 0, 0, DETAIL, 0, 0);
		let feet = { x: STAND.width / 2 / DETAIL, y: STAND.feet / DETAIL };
		drawPortrait(context, { pictures, held, facing }, feet);
	}

	/** Waits for this view's time and shows the next one, while the character is on the page. */
	function spin(): void {
		clearTimeout(timer);
		let { facing, turns } = handle.props;
		if (turns !== true || facing !== undefined || handle.signal.aborted) return;
		timer = setTimeout(() => {
			turn = (turn + 1) % TURNS.length;
			paint();
			spin();
		}, TURNS[turn]!.time * 1000);
	}

	handle.signal.addEventListener("abort", () => clearTimeout(timer));

	let shown: StandPictures | null = null;
	return () => {
		let { pictures, scale } = handle.props;
		handle.queueTask(() => {
			if (shown !== pictures) {
				turn = 0;
				spin();
			}
			shown = pictures;
			paint();
		});
		return (
			<canvas
				width={STAND.width}
				height={STAND.height}
				aria-hidden="true"
				style={{ "--scale": scale }}
				mix={[
					css({
						display: "block",
						flex: "none",
						inlineSize: `calc(${px(STAND.width)} * var(--figure-scale, var(--scale)))`,
						blockSize: `calc(${px(STAND.height)} * var(--figure-scale, var(--scale)))`,
						imageRendering: "pixelated",
					}),
					ref((node: HTMLCanvasElement) => {
						canvas = node;
						KEEPER.view(node, paint);
						paint();
					}),
				]}
			/>
		);
	};
}
