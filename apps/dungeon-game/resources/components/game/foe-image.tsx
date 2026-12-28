/**
 * A foe among the texts of a menu: as large as its place lets it be, breathing where it is looked at, or
 * only its shape while nobody knows it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css, ref } from "remix/component";

import type { FoeSpecies } from "~/app/services/game/types";
import type { FoePicture } from "~/resources/art/foe-pictures";

import { WAITING } from "~/resources/art/creatures/likeness";
import { whenPainted } from "~/resources/art/foe-pictures";
import { KEEPER } from "~/resources/art/keeper";

import { px } from "./pixel-icon";

/** The color of a shape nobody knows yet. */
const SHADOW = "#3a4488";

/** The scale under which a drawing is smoothed, since whole lines of it would be lost. */
const SMALL = 0.6;

namespace FoeImage {
	export interface Props {
		species: FoeSpecies;
		/** The place it goes in, in pixels of the menus. */
		width: number;
		height: number;
		/**
		 * The most pixels of the menus each of the drawing's takes.
		 * @default 1
		 */
		most?: number;
		/** Whether only its shape shows. */
		isShadow?: boolean;
		/** Whether it breathes, for whoever did not ask for less movement. */
		isAlive?: boolean;
	}
}

/** Shows the foe in the middle of its place, on its lower edge. Texts beside it say its name. */
export function FoeImage(handle: Handle<FoeImage.Props>) {
	let canvas: HTMLCanvasElement | null = null;
	let picture: FoePicture | null = null;
	let shown: FoeSpecies | null = null;
	let frame = 0;
	let timer: ReturnType<typeof setInterval> | undefined;

	/** Copies the frame of this moment. */
	function paint(): void {
		if (canvas === null || picture === null) return;
		let { height, width } = picture;
		if (canvas.width !== width || canvas.height !== height)
			Object.assign(canvas, { width, height });
		let context = canvas.getContext("2d")!;
		context.clearRect(0, 0, width, height);
		context.globalCompositeOperation = "source-over";
		context.drawImage(picture.frames[frame]!, 0, 0);
		if (handle.props.isShadow !== true) return;
		context.globalCompositeOperation = "source-in";
		context.fillStyle = SHADOW;
		context.fillRect(0, 0, width, height);
	}

	/** Has the foe breathe, or keeps it still. */
	function breathe(): void {
		clearInterval(timer);
		frame = 0;
		if (handle.props.isAlive !== true) return;
		if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
		timer = setInterval(() => {
			frame = (frame + 1) % WAITING.frames;
			paint();
		}, 1000 / WAITING.rate);
	}

	/** Makes it as large as its place lets it be, with every pixel of the same size. */
	function fit(): void {
		if (canvas === null || picture === null) return;
		let { height, most = 1, width } = handle.props;
		let scale = Math.min(most, width / picture.width, height / picture.height);
		let dot = `var(--pixel) * ${scale}`;
		canvas.style.setProperty("--dot", `max(round(down, ${dot}, 0.5px), min(${dot}, 1px))`);
		canvas.style.imageRendering = scale < SMALL ? "auto" : "pixelated";
		canvas.style.inlineSize = `calc(var(--dot) * ${picture.width})`;
		canvas.style.blockSize = `calc(var(--dot) * ${picture.height})`;
	}

	handle.signal.addEventListener("abort", () => clearInterval(timer));

	return () => {
		let { height, species, width } = handle.props;
		handle.queueTask(() => {
			if (shown === species) {
				paint();
				return;
			}
			shown = species;
			whenPainted(species, (painted) => {
				if (handle.signal.aborted || shown !== species) return;
				picture = painted;
				breathe();
				fit();
				paint();
			});
		});
		return (
			<span
				aria-hidden="true"
				style={{ inlineSize: px(width), blockSize: px(height) }}
				mix={css({ display: "grid", flex: "none", placeItems: "end center" })}
			>
				<canvas
					width={1}
					height={1}
					mix={[
						css({ display: "block" }),
						ref((node: HTMLCanvasElement) => {
							canvas = node;
							KEEPER.view(node, paint);
						}),
					]}
				/>
			</span>
		);
	};
}
