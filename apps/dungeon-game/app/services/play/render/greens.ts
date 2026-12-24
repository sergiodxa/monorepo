/**
 * The colors of the first portable consoles: turns a drawn canvas into four greens, by how bright each
 * pixel is. The graphics chip does it in one pass over a picture a few hundred pixels wide, so it costs a
 * phone next to nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "~/app/services/game/engine";

import { darknessAt } from "~/app/services/game/time";
import { DETAIL } from "~/resources/art/sprite";

/** The four greens, from the darkest to the lightest, further apart than on that screen so they tell. */
export const GREENS = ["#0f300f", "#30622c", "#84a41c", "#cfe04a"] as const;

/**
 * How the light turns into greens: under 1 it lifts the dark of the dungeon, and over 1 it keeps the pale
 * stone of the town by day from taking the lightest green, which is for whoever stands on it.
 */
const CURVES = { dark: 0.72, bright: 1.45 } as const;

/** The curve of the status, whose colors are meant to be read as they are. */
export const HUD_CURVE = 1;

/** The curve of a moment of the game: the dungeon's below, and outside from the day's to it as night falls. */
export function curveOf({ place, progress }: Pick<Game, "place" | "progress">): number {
	let { bright, dark } = CURVES;
	return place === "floor" ? dark : bright + (dark - bright) * darknessAt(progress.time);
}

/** Two triangles that cover the whole canvas. */
const CORNERS = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);

/** Puts each corner of the picture on its corner of the canvas. */
const VERTEX = `
attribute vec2 corner;
varying vec2 place;
void main() {
	place = corner * 0.5 + 0.5;
	gl_Position = vec4(corner, 0.0, 1.0);
}`;

/**
 * Chooses the green of each pixel. Strong colors count as bright and reds as brighter still, so fire,
 * wounds and warnings stand out of the stone, and the dark is lifted so what moves in it can be seen. A
 * light mesh, as large as the pixels of the figures, softens the step from one green to the next.
 */
const FRAGMENT = `
precision mediump float;
varying vec2 place;
uniform sampler2D picture;
uniform vec3 greens[4];
uniform float curve;
void main() {
	vec4 pixel = texture2D(picture, place);
	if (pixel.a < 0.004) discard;
	vec3 color = pixel.rgb / pixel.a;
	float light = dot(color, vec3(0.299, 0.587, 0.114));
	float peak = max(color.r, max(color.g, color.b));
	float alarm = max(0.0, color.r - max(color.g, color.b));
	float value = pow(min(1.0, mix(light, peak, 0.4) + alarm * 0.35), curve);
	vec2 cell = mod(floor(gl_FragCoord.xy / ${DETAIL}.0), 2.0);
	float mesh = (cell.x == cell.y ? 0.25 : -0.25) + (cell.x - 0.5) * 0.25;
	float level = value * 4.0 + mesh * 0.5;
	vec3 green = greens[0];
	if (level >= 1.0) green = greens[1];
	if (level >= 2.0) green = greens[2];
	if (level >= 3.0) green = greens[3];
	gl_FragColor = vec4(green * pixel.a, pixel.a);
}`;

/** The three parts of a color, from 0 to 1. */
function partsOf(color: string): number[] {
	return [1, 3, 5].map((start) => Number.parseInt(color.slice(start, start + 2), 16) / 255);
}

/** A chip ready to paint, and where it takes the curve of the light. */
interface Chip {
	gl: WebGLRenderingContext;
	curve: WebGLUniformLocation | null;
}

/** Prepares a chip to paint the greens; null when this browser gives none. */
function prepare(): Chip | null {
	let gl = document.createElement("canvas").getContext("webgl", { depth: false, antialias: false });
	if (gl === null) return null;
	let program = gl.createProgram();
	for (let [kind, source] of [
		[gl.VERTEX_SHADER, VERTEX],
		[gl.FRAGMENT_SHADER, FRAGMENT],
	] as const) {
		let shader = gl.createShader(kind);
		if (shader === null) return null;
		gl.shaderSource(shader, source);
		gl.compileShader(shader);
		gl.attachShader(program, shader);
	}
	gl.linkProgram(program);
	if (gl.getProgramParameter(program, gl.LINK_STATUS) !== true) return null;
	gl.useProgram(program);
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(gl.ARRAY_BUFFER, CORNERS, gl.STATIC_DRAW);
	let corner = gl.getAttribLocation(program, "corner");
	gl.enableVertexAttribArray(corner);
	gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
	gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
	for (let side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
		gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
	for (let filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
		gl.texParameteri(gl.TEXTURE_2D, filter, gl.NEAREST);
	gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
	gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
	gl.uniform3fv(gl.getUniformLocation(program, "greens"), GREENS.flatMap(partsOf));
	return { gl, curve: gl.getUniformLocation(program, "curve") };
}

/** Paints canvases in greens. */
export class Greens {
	/** The chip, once it has been asked for; null where there is none, and pictures keep their colors. */
	#gl: WebGLRenderingContext | null | undefined;
	/** Where the chip takes the curve of the light. */
	#curve: WebGLUniformLocation | null = null;

	/** Turns what is on a canvas into greens, keeping how much each pixel lets through. */
	paint(context: CanvasRenderingContext2D, curve: number): void {
		if (this.#gl?.isContextLost() === true) this.#gl = undefined;
		if (this.#gl === undefined) {
			let chip = prepare();
			this.#gl = chip?.gl ?? null;
			this.#curve = chip?.curve ?? null;
		}
		let gl = this.#gl;
		let { canvas } = context;
		let { height, width } = canvas;
		if (gl === null || width === 0 || height === 0) return;
		let screen = gl.canvas;
		if (screen.width < width || screen.height < height) {
			screen.width = Math.max(screen.width, width);
			screen.height = Math.max(screen.height, height);
		}
		if (this.#curve !== null) gl.uniform1f(this.#curve, curve);
		gl.viewport(0, 0, width, height);
		gl.clear(gl.COLOR_BUFFER_BIT);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		context.save();
		context.resetTransform();
		context.globalAlpha = 1;
		context.globalCompositeOperation = "copy";
		let top = screen.height - height;
		context.drawImage(screen, 0, top, width, height, 0, 0, width, height);
		context.restore();
	}
}
