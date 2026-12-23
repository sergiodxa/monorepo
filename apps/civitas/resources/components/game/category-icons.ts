/**
 * Small map icons for building categories: a house, a shop front, a factory and so on, drawn
 * as canvas paths in a unit box, so the zoning view and the plain map mark what each building is
 * with a picture that reads at any zoom.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BuildingCategory } from "~/app/services/simulation/catalog";

/** A drawing in a unit box centred on 0,0, from -0.5 to 0.5 on each axis. */
type Glyph = (context: CanvasRenderingContext2D) => void;

/** A house: a pitched roof over a square body with a door cut out. */
function house(context: CanvasRenderingContext2D) {
	context.beginPath();
	context.moveTo(-0.45, -0.02);
	context.lineTo(0, -0.42);
	context.lineTo(0.45, -0.02);
	context.lineTo(0.32, -0.02);
	context.lineTo(0.32, 0.4);
	context.lineTo(0.08, 0.4);
	context.lineTo(0.08, 0.14);
	context.lineTo(-0.08, 0.14);
	context.lineTo(-0.08, 0.4);
	context.lineTo(-0.32, 0.4);
	context.lineTo(-0.32, -0.02);
	context.closePath();
	context.fill();
}

/** A shop front: a scalloped awning over a counter. */
function shop(context: CanvasRenderingContext2D) {
	context.beginPath();
	context.moveTo(-0.42, -0.36);
	context.lineTo(0.42, -0.36);
	context.lineTo(0.46, -0.08);
	for (let step = 3; step >= 0; step--) {
		let x = -0.46 + step * 0.23;
		context.arc(x + 0.115, -0.08, 0.115, 0, Math.PI, false);
	}
	context.closePath();
	context.fill();
	context.fillRect(-0.36, 0.08, 0.72, 0.32);
}

/** A factory: a sawtooth roof and a chimney. */
function factory(context: CanvasRenderingContext2D) {
	context.beginPath();
	context.moveTo(-0.45, 0.4);
	context.lineTo(-0.45, -0.06);
	context.lineTo(-0.2, -0.24);
	context.lineTo(-0.2, -0.06);
	context.lineTo(0.05, -0.24);
	context.lineTo(0.05, -0.06);
	context.lineTo(0.2, -0.16);
	context.lineTo(0.2, -0.42);
	context.lineTo(0.36, -0.42);
	context.lineTo(0.36, -0.06);
	context.lineTo(0.45, -0.06);
	context.lineTo(0.45, 0.4);
	context.closePath();
	context.fill();
}

/** Homes over a shop: a house roof above an awning stripe. */
function mixed(context: CanvasRenderingContext2D) {
	context.beginPath();
	context.moveTo(-0.42, -0.1);
	context.lineTo(0, -0.44);
	context.lineTo(0.42, -0.1);
	context.closePath();
	context.fill();
	context.fillRect(-0.32, -0.1, 0.64, 0.2);
	context.fillRect(-0.4, 0.16, 0.8, 0.08);
	context.fillRect(-0.32, 0.28, 0.64, 0.14);
}

/** A school: a mortarboard. */
function school(context: CanvasRenderingContext2D) {
	context.beginPath();
	context.moveTo(-0.48, -0.1);
	context.lineTo(0, -0.34);
	context.lineTo(0.48, -0.1);
	context.lineTo(0, 0.14);
	context.closePath();
	context.fill();
	context.beginPath();
	context.moveTo(-0.26, 0.04);
	context.lineTo(-0.26, 0.26);
	context.quadraticCurveTo(0, 0.42, 0.26, 0.26);
	context.lineTo(0.26, 0.04);
	context.lineTo(0, 0.18);
	context.closePath();
	context.fill();
}

/** A clinic: a cross. */
function cross(context: CanvasRenderingContext2D) {
	context.fillRect(-0.13, -0.42, 0.26, 0.84);
	context.fillRect(-0.42, -0.13, 0.84, 0.26);
}

/** Power: a lightning bolt. */
function bolt(context: CanvasRenderingContext2D) {
	context.beginPath();
	context.moveTo(0.08, -0.46);
	context.lineTo(-0.3, 0.06);
	context.lineTo(-0.04, 0.06);
	context.lineTo(-0.12, 0.46);
	context.lineTo(0.3, -0.08);
	context.lineTo(0.04, -0.08);
	context.closePath();
	context.fill();
}

/** Water: a drop. */
function drop(context: CanvasRenderingContext2D) {
	context.beginPath();
	context.moveTo(0, -0.46);
	context.bezierCurveTo(0.12, -0.2, 0.34, 0, 0.34, 0.14);
	context.arc(0, 0.14, 0.34, 0, Math.PI, false);
	context.bezierCurveTo(-0.34, 0, -0.12, -0.2, 0, -0.46);
	context.fill();
}

/** A park: a round tree on its trunk. */
function tree(context: CanvasRenderingContext2D) {
	context.beginPath();
	context.arc(0, -0.1, 0.32, 0, Math.PI * 2);
	context.fill();
	context.fillRect(-0.06, 0.1, 0.12, 0.34);
}

/** A port: an anchor. */
function anchor(context: CanvasRenderingContext2D) {
	context.lineWidth = 0.1;
	context.lineCap = "round";
	context.beginPath();
	context.arc(0, -0.32, 0.09, 0, Math.PI * 2);
	context.moveTo(0, -0.23);
	context.lineTo(0, 0.4);
	context.moveTo(-0.2, -0.08);
	context.lineTo(0.2, -0.08);
	context.moveTo(-0.34, 0.12);
	context.quadraticCurveTo(-0.3, 0.4, 0, 0.4);
	context.quadraticCurveTo(0.3, 0.4, 0.34, 0.12);
	context.stroke();
}

/** Waste: a bin with its lid. */
function bin(context: CanvasRenderingContext2D) {
	context.fillRect(-0.36, -0.3, 0.72, 0.1);
	context.fillRect(-0.1, -0.42, 0.2, 0.1);
	context.beginPath();
	context.moveTo(-0.3, -0.14);
	context.lineTo(0.3, -0.14);
	context.lineTo(0.24, 0.42);
	context.lineTo(-0.24, 0.42);
	context.closePath();
	context.fill();
}

/** Transport: a bus seen from the front. */
function bus(context: CanvasRenderingContext2D) {
	context.beginPath();
	context.roundRect(-0.34, -0.42, 0.68, 0.72, 0.1);
	context.fill();
	context.fillRect(-0.3, 0.3, 0.14, 0.14);
	context.fillRect(0.16, 0.3, 0.14, 0.14);
	context.fillStyle = "rgba(20, 28, 34, 0.7)";
	context.fillRect(-0.24, -0.3, 0.48, 0.24);
}

/** Each category's icon. */
const GLYPHS: Readonly<Record<BuildingCategory, Glyph>> = {
	residential: house,
	commercial: shop,
	industrial: factory,
	mixed,
	education: school,
	health: cross,
	power: bolt,
	water: drop,
	park: tree,
	port: anchor,
	waste: bin,
	transport: bus,
};

/** Draws `category`'s icon `size` pixels across, centred on `x`,`y`, in `color`. */
export function drawCategoryIcon(
	context: CanvasRenderingContext2D,
	category: BuildingCategory,
	x: number,
	y: number,
	size: number,
	color: string,
) {
	context.save();
	context.translate(x, y);
	context.scale(size, size);
	context.fillStyle = color;
	context.strokeStyle = color;
	GLYPHS[category](context);
	context.restore();
}
