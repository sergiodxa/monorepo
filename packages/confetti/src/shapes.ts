/**
 * What a piece of confetti looks like. A shape draws itself around the origin and the stage
 * moves, turns, scales and colors the canvas first, so one function serves every piece. The
 * built-in shapes go by name, which lets a server choose one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * Draws one piece centered on `0, 0`, about `size` pixels across. The context arrives with
 * `fillStyle` and `strokeStyle` set to the piece's color, and its state is restored after.
 */
export type Shape = (context: CanvasRenderingContext2D, size: number) => void;

/** The shapes that ship with the package. */
export type ShapeName = "circle" | "heart" | "rectangle" | "star";

/** The points of the built-in star. */
const STAR_POINTS = 5;

/** How far in the star's notches reach, against its points. */
const STAR_NOTCH = 0.45;

/**
 * Types a custom shape where it is declared, inferring its parameters.
 *
 * @param draw - Draws one piece around `0, 0`.
 * @returns The same function.
 * @example defineShape((context, size) => context.fillText("🎉", -size / 2, size / 2))
 */
export function defineShape(draw: Shape): Shape {
	return draw;
}

/**
 * A shape filled from one path, traced once around `0, 0` with a radius of 1. The browser keeps
 * what it worked out about a path it has seen, so thousands of pieces share that work.
 */
function traced(trace: (path: Path2D) => void): Shape {
	let path: Path2D | undefined;
	return (context, size) => {
		if (path === undefined) trace((path = new Path2D()));
		context.scale(size / 2, size / 2);
		context.fill(path);
	};
}

/** The built-in shapes by name. */
const SHAPES: Record<ShapeName, Shape> = {
	circle: traced((path) => path.arc(0, 0, 1, 0, Math.PI * 2)),
	heart: traced((path) => {
		path.moveTo(0, 0.9);
		path.bezierCurveTo(-1.7, -0.2, -0.8, -1.4, 0, -0.45);
		path.bezierCurveTo(0.8, -1.4, 1.7, -0.2, 0, 0.9);
	}),
	rectangle: (context, size) => context.fillRect(-size / 2, -size / 4, size, size / 2),
	star: traced((path) => {
		for (let corner = 0; corner < STAR_POINTS * 2; corner++) {
			let reach = corner % 2 === 0 ? 1 : STAR_NOTCH;
			let angle = (corner * Math.PI) / STAR_POINTS;
			path.lineTo(Math.sin(angle) * reach, -Math.cos(angle) * reach);
		}
	}),
};

/**
 * The drawing function of a shape. A caller's own is kept from leaking canvas state into the
 * next piece; the built-in ones only fill, so they skip that cost.
 */
export function drawing(shape: Shape | ShapeName): Shape {
	if (typeof shape === "string") return SHAPES[shape];
	return (context, size) => {
		context.save();
		context.strokeStyle = context.fillStyle;
		shape(context, size);
		context.restore();
	};
}
