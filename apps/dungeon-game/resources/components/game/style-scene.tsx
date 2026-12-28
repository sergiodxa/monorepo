/**
 * What the choice of a way to fight looks like: the great statue of the god who gives it, lit by the color of
 * their magic, and the player's own character before it with the gift already in their hands.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css, ref } from "remix/component";

import type { GodId } from "~/app/services/game/types";
import type { Artwork, HeroPictures } from "~/resources/art/artwork";

import { startingGear } from "~/app/services/game/gear";
import { GIFTS, GOD_BRANCHES } from "~/app/services/game/gifts";
import { drawPortrait } from "~/app/services/play/render/arms";
import { KEEPER } from "~/resources/art/keeper";
import { GREAT } from "~/resources/art/nave/figure";
import { paintHall } from "~/resources/art/nave/hall";
import { BRANCH_LOOKS } from "~/resources/art/spells/looks/index";
import { DETAIL } from "~/resources/art/sprite";

/** How many pixels of the page each one of the drawings takes. */
const SCALE = 2;

/** The least room over the statue, under the feet of the character, and from them to the side of the scene. */
const ROOM = { above: 5, below: 12, aside: 46 } as const;

/** How far to the right of the statue's middle the character stands, where there is room for it. */
const BESIDE = 72;

namespace StyleScene {
	export interface Props {
		god: GodId;
		/** The drawings of the playthrough, or null while they are on their way. */
		artwork: Artwork | null;
		/** The character, or null until they are drawn. */
		pictures: HeroPictures | null;
	}
}

/** Shows the scene behind the whole page, with the statue in the middle of the `data-scene` beside it. */
export function StyleScene(handle: Handle<StyleScene.Props>) {
	let canvas: HTMLCanvasElement | null = null;
	let watched: Artwork | null = null;

	/** Where the scene is on the page, in pixels of the canvas, which takes the size of the page. */
	function measure(node: HTMLCanvasElement): DOMRect {
		let page = node.getBoundingClientRect();
		let pixel = Number.parseFloat(getComputedStyle(node).getPropertyValue("--pixel")) || 1;
		let size = { width: Math.ceil(page.width / pixel), height: Math.ceil(page.height / pixel) };
		if (node.width !== size.width || node.height !== size.height) Object.assign(node, size);
		let box = node.parentElement!.querySelector("[data-scene]")!.getBoundingClientRect();
		return new DOMRect(
			(box.x - page.x) / pixel,
			(box.y - page.y) / pixel,
			box.width / pixel,
			box.height / pixel,
		);
	}

	/** Draws the hall, the statue if it is carved, and the character. */
	function paint(): void {
		let context = canvas?.getContext("2d");
		if (canvas === null || context === null || context === undefined) return;
		let { artwork, god, pictures } = handle.props;
		let box = measure(canvas);
		if (canvas.width === 0 || canvas.height === 0) return;
		let middle = Math.round(box.x + box.width / 2);
		let foot = Math.round(box.bottom);
		let tall = GREAT.height * SCALE;
		let top = Math.round(Math.max(box.y + ROOM.above, foot - ROOM.below - tall));
		let light = BRANCH_LOOKS[GOD_BRANCHES[god]].chant;
		context.setTransform(1, 0, 0, 1, 0, 0);
		context.imageSmoothingEnabled = false;
		let hall = { width: canvas.width, height: canvas.height, x: middle, y: top + 84 };
		paintHall(context, { ...hall, floor: foot - 44, light });
		let statue = artwork?.greatStatue(god) ?? null;
		if (statue !== null) {
			context.drawImage(statue, middle - GREAT.width, top, GREAT.width * SCALE, tall);
		}
		if (pictures === null) return;
		let x = Math.round(Math.min(middle + BESIDE, box.right - ROOM.aside));
		let y = foot - ROOM.below;
		context.fillStyle = "rgba(8, 6, 24, 0.6)";
		for (let [half, row] of [
			[14, -4],
			[20, -2],
			[22, 0],
			[20, 2],
			[14, 4],
		] as const) {
			context.fillRect(x - half, y + row - 1, half * 2, 2);
		}
		let { left, right } = GIFTS[god];
		let held =
			artwork === null
				? undefined
				: { arms: artwork.arms, gear: { ...startingGear(), left, right } };
		let zoom = SCALE * DETAIL;
		context.setTransform(zoom, 0, 0, zoom, 0, 0);
		drawPortrait(context, { pictures, held, facing: "down" }, { x: x / zoom, y: y / zoom });
	}

	return () => {
		let { artwork } = handle.props;
		handle.queueTask(() => {
			if (artwork !== watched) artwork?.watchStatues(paint, handle.signal);
			watched = artwork;
			paint();
		});
		return (
			<canvas
				aria-hidden="true"
				mix={[
					css({
						position: "absolute",
						insetBlockStart: "0",
						insetInlineStart: "0",
						inlineSize: "100%",
						blockSize: "100%",
						imageRendering: "pixelated",
					}),
					ref((node: HTMLCanvasElement, signal) => {
						canvas = node;
						KEEPER.view(node, paint);
						let observer = new ResizeObserver(paint);
						observer.observe(node);
						signal.addEventListener("abort", () => observer.disconnect());
					}),
				]}
			/>
		);
	};
}
