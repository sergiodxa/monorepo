/**
 * How confetti flies: where each piece starts, and where it is a moment later. It is plain
 * arithmetic over pixels and seconds with every random draw taken from the caller's stream, so
 * a seeded burst always flies the same way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Shape } from "./shapes.js";

/** Downward pull, in pixels per second squared. */
const GRAVITY = 900;

/** How fast the air slows a piece; with {@link GRAVITY} it settles a fall at 300px a second. */
const DRAG = 3;

/** How fast a falling piece drifts from side to side as it flips, in pixels per second. */
const SWAY = 40;

/** The last part of a piece's life, which it spends fading out. */
const FADE = 0.3;

/** A CSS color for each side of a piece. */
export interface Paint {
	front: string;
	back: string;
}

/** A place pieces are thrown from, in viewport pixels, and how hard. */
export interface Cannon {
	x: number;
	y: number;
	/** How wide a strip centered on `x` the pieces leave from. */
	width: number;
	/** Where it points, in radians clockwise from straight up. */
	aim: number;
	/** The slowest and fastest throw, in pixels per second. */
	speed: readonly [number, number];
	/** The shortest and longest life of a piece, in seconds. */
	life: readonly [number, number];
}

/** What a burst flies through: multiples of the usual pull and drag, and a wind in pixels a second. */
export interface Air {
	gravity: number;
	drag: number;
	drift: number;
}

/** Everything one burst throws. */
export interface Launch<T = Shape> {
	count: number;
	/** Each piece leaves from the next cannon in turn. */
	cannons: readonly Cannon[];
	/** The full angle pieces fan out over, in degrees. */
	spread: number;
	/** Where the first cannon points, in degrees, mirrored by the next; each keeps its aim without it. */
	angle?: number;
	/** Multiples of the usual throw, size and life. */
	speed: number;
	size: number;
	life: number;
	paints: readonly Paint[];
	shapes: readonly T[];
	/** The source of every draw, answering from 0 up to 1. */
	next: () => number;
}

/** One piece in flight. */
export interface Piece<T = Shape> {
	x: number;
	y: number;
	velocityX: number;
	velocityY: number;
	size: number;
	/** Its turn on the screen's plane, in radians. */
	rotation: number;
	spin: number;
	/** Its turn around its own upright axis, which shows one side and then the other. */
	flip: number;
	flipSpeed: number;
	/** How much of a side shows: 1 for all of the front, -1 for all of the back. */
	facing: number;
	age: number;
	life: number;
	paint: Paint;
	shape: T;
}

/** Radians in a degree. */
const DEGREE = Math.PI / 180;

/** The pieces of one burst as they leave their cannons, those of one paint side by side. */
export function launch<T>(burst: Launch<T>): Array<Piece<T>> {
	let { count, cannons, spread, angle, paints, shapes, next } = burst;
	let between = (min: number, max: number) => min + next() * (max - min);
	let pick = <Item>(items: readonly Item[]) => items[Math.floor(next() * items.length)]!;
	let pieces = Array.from({ length: count }, (_, index) => {
		let side = index % cannons.length;
		let cannon = cannons[side]!;
		let aim = angle === undefined ? cannon.aim : angle * DEGREE * (side === 0 ? 1 : -1);
		let heading = aim + between(-spread / 2, spread / 2) * DEGREE;
		let speed = between(...cannon.speed) * burst.speed;
		return {
			x: cannon.x + between(-cannon.width / 2, cannon.width / 2),
			y: cannon.y,
			velocityX: Math.sin(heading) * speed,
			velocityY: -Math.cos(heading) * speed,
			size: between(9, 16) * burst.size,
			rotation: between(-0.6, 0.6),
			spin: between(-4, 4),
			flip: between(0, Math.PI * 2),
			flipSpeed: between(4, 10),
			facing: 1,
			age: 0,
			life: between(...cannon.life) * burst.life,
			paint: pick(paints),
			shape: pick(shapes),
		};
	});
	return pieces.sort((one, other) => paints.indexOf(one.paint) - paints.indexOf(other.paint));
}

/** Moves every piece `seconds` further along its flight through `air`. */
export function step(pieces: readonly Piece[], seconds: number, air: Air): void {
	let slowed = Math.exp(-DRAG * air.drag * seconds);
	let pull = GRAVITY * air.gravity * seconds;
	for (let piece of pieces) {
		piece.velocityX *= slowed;
		piece.velocityY = piece.velocityY * slowed + pull;
		piece.x += (piece.velocityX + piece.facing * SWAY + air.drift) * seconds;
		piece.y += piece.velocityY * seconds;
		piece.rotation += piece.spin * seconds;
		piece.flip += piece.flipSpeed * seconds;
		piece.facing = Math.cos(piece.flip);
		piece.age += seconds;
	}
}

/** Whether a piece still has something to show in a viewport `height` pixels tall. */
export function isAlive(piece: Piece, height: number): boolean {
	return piece.age < piece.life && (piece.y < height + piece.size || piece.velocityY < 0);
}

/** How solid a piece is, from 1 down to 0 as its life ends. */
export function opacity(piece: Piece): number {
	return Math.max(0, Math.min(1, (piece.life - piece.age) / (piece.life * FADE)));
}
