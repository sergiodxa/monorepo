/**
 * What the choice of a god looks like: their statue, lit by the color of their magic, and the player's own
 * character beside it with the gift already in their hands, both in pixels of one size.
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
import { SIZE } from "~/resources/art/carving";
import { paintHall } from "~/resources/art/hall";
import { KEEPER } from "~/resources/art/keeper";
import { BRANCH_LOOKS } from "~/resources/art/spells/looks/index";

/**
 * Where both stand, in pixels of the drawings from the middle of the pair: the statue, the character to its
 * right and a little closer, and the room the two take with what the character holds.
 */
const PAIR = { width: 74, height: 72, statue: -14, hero: 23, foot: 3, nearer: 1 } as const;

/** How much of the spare height goes over the pair, which stands close to the words under it on a tall page. */
const SPARE = 0.75;

/** The shadow under the character: the half of each of its rows, from the one behind, in the same pixels. */
const SHADOW = [5, 7, 5] as const;

namespace StyleScene {
	export interface Props {
		god: GodId;
		/** The drawings of the playthrough, or null while they are on their way. */
		artwork: Artwork | null;
		/** The character, or null until they are drawn. */
		pictures: HeroPictures | null;
	}
}

/** Shows the scene behind the whole page, with the pair as large as it fits in the `data-scene` beside it. */
export function StyleScene(handle: Handle<StyleScene.Props>) {
	let canvas: HTMLCanvasElement | null = null;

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

	/** Draws the hall, the statue once it is ready, and the character. */
	function paint(): void {
		let context = canvas?.getContext("2d");
		if (canvas === null || context === null || context === undefined) return;
		let { artwork, god, pictures } = handle.props;
		let box = measure(canvas);
		if (canvas.width === 0 || canvas.height === 0) return;
		let zoom = Math.floor(Math.min(box.width / PAIR.width, box.height / PAIR.height));
		zoom = Math.max(1, zoom);
		let middle = Math.round(box.x + box.width / 2);
		let spare = Math.max(0, box.height - PAIR.height * zoom);
		let foot = Math.round(box.y + spare * SPARE + (PAIR.height - PAIR.foot) * zoom);
		let light = BRANCH_LOOKS[GOD_BRANCHES[god]].chant;
		context.setTransform(1, 0, 0, 1, 0, 0);
		context.imageSmoothingEnabled = false;
		let tall = SIZE.height * zoom;
		let hall = { width: canvas.width, height: canvas.height, x: middle, y: foot - tall / 2 };
		paintHall(context, { ...hall, floor: foot - 9 * zoom, light });
		let statue = artwork?.statues[god];
		if (statue !== undefined) {
			let x = middle + (PAIR.statue - SIZE.width / 2) * zoom;
			context.drawImage(statue, x, foot - tall, SIZE.width * zoom, tall);
		}
		if (pictures === null) return;
		context.setTransform(zoom, 0, 0, zoom, middle + PAIR.hero * zoom, foot + PAIR.nearer * zoom);
		context.fillStyle = "rgba(8, 6, 24, 0.6)";
		for (let [row, half] of SHADOW.entries()) context.fillRect(-half, row - 2, half * 2, 1);
		let { left, right } = GIFTS[god];
		let held =
			artwork === null
				? undefined
				: { arms: artwork.arms, gear: { ...startingGear(), left, right } };
		drawPortrait(context, { pictures, held, facing: "down" }, { x: 0, y: 0 });
	}

	return () => {
		handle.queueTask(paint);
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
