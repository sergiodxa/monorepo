/**
 * The face of whoever speaks beside their words, in a small box. The words keep their own column where the page is
 * wide, and on a phone held upright they go on under the face, so they take as few lines as they can.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { css } from "remix/component";

import type { Plate } from "~/resources/art/bitmap";

import { NARROW } from "~/app/services/play/page";
import { FACE_SIZE } from "~/resources/art/faces";

import { INK } from "./panel";
import { PixelIcon, px } from "./pixel-icon";

/** The room between a face and the words. */
const GAP = 6;

/** The line around the box of a face. */
const EDGE = 1;

/** How many pixels wider a window is for a face, so its words keep the room they had. */
export const FACE_ROOM = FACE_SIZE * 2 + EDGE * 2 + GAP;

namespace Face {
	export interface Props {
		/** The face, as `faceOf` cuts it. */
		of: Plate;
		/**
		 * How many times larger than its drawing it is. A counter, with no room to spare, shows it as drawn, and the
		 * list of the games as large as its rows are tall.
		 */
		scale?: 1 | 2 | 3;
		/** The side of the window it is on. */
		side?: "start" | "end";
	}
}

/** Shows a face. What comes after it goes beside it. A screen reader has the name in the heading. */
export function Face(handle: Handle<Face.Props>) {
	return () => {
		let { of, scale = 2, side = "start" } = handle.props;
		return (
			<div
				aria-hidden="true"
				data-face
				style={{
					"--face": px(FACE_SIZE * scale),
					float: side === "start" ? "inline-start" : "inline-end",
					marginInline: side === "start" ? `0 ${px(GAP)}` : `${px(GAP)} 0`,
				}}
				mix={css({
					boxSizing: "content-box",
					inlineSize: "var(--face)",
					blockSize: "var(--face)",
					border: `${px(EDGE)} solid ${INK.seam}`,
					background: INK.well,
				})}
			>
				<div style={{ scale }} mix={css({ inlineSize: px(FACE_SIZE), transformOrigin: "0 0" })}>
					<PixelIcon bitmap={of.bitmap} />
				</div>
			</div>
		);
	};
}

namespace Speaking {
	export interface Props {
		/** The face of whoever speaks, or null for words nobody with a body says. */
		face: Plate | null;
		/** The side the face is on. */
		side?: "start" | "end";
		children: RemixNode;
	}
}

/** Shows somebody's words beside their face, or the words alone. */
export function Speaking(handle: Handle<Speaking.Props>) {
	return () => {
		let { children, face, side } = handle.props;
		return (
			<div mix={css({ display: "flow-root" })}>
				{face === null ? null : <Face of={face} side={side} />}
				<div mix={css({ display: "flow-root", [NARROW]: { display: "block" } })}>{children}</div>
			</div>
		);
	};
}
