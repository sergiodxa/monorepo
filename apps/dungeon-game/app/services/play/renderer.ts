/**
 * Draws one frame of the game over the whole window: the room in the middle with the floor going on
 * around it, everything in it from back to front, the dark outside the lights, and the panel.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { iife } from "@sdxc/iife";

import type { Game } from "~/app/services/game/engine";
import type {
	Fixture,
	Foe,
	GodId,
	Hero,
	HeroAction,
	Person,
	Room,
	Vector,
} from "~/app/services/game/types";
import type { Artwork, FoePictures, HeroPictures, Wardrobe } from "~/resources/art/artwork";
import type { View } from "~/resources/art/hero";
import type { Interior } from "~/resources/art/interior/layout";
import type { PersonId } from "~/resources/art/people";
import type { RoomPicture } from "~/resources/art/room";
import type { Picture } from "~/resources/art/sprite";
import type { TownLightKind } from "~/resources/art/town/lights";
import type { StandPicture, TownPicture } from "~/resources/art/town/pictures";

import { DODGE, FOES, NOTICE_TIME, POTION, SPIN, STONE, SWINGS } from "~/app/services/game/balance";
import { FACINGS } from "~/app/services/game/combat";
import { TRAVEL_TIME } from "~/app/services/game/engine";
import { SCREEN, sizeOf as extentOf, STEPS, TILE } from "~/app/services/game/floor";
import { isGuarding, isTired } from "~/app/services/game/foes";
import { darknessAt } from "~/app/services/game/time";
import { lampAt, tintAt, WINDOWS } from "~/resources/art/daylight";
import { coatOf } from "~/resources/art/foe";
import { CANDLE_FRAMES } from "~/resources/art/interior/church";
import { DETAIL, place, sizeOf, snap } from "~/resources/art/sprite";
import { FLAMES } from "~/resources/art/town/rock";

import type { Effects } from "./effects";

import { BUBBLE, placeBubbles } from "./bubbles";
import { RING_TIME } from "./effects";
import { drawHud, drawNumber } from "./hud";
import { follow, middleOf } from "./view";

/** What a frame is drawn from. */
export interface Scene {
	game: Game;
	artwork: Artwork;
	wardrobe: Wardrobe;
	effects: Effects;
	/** Seconds since the page opened, which pace what moves on its own. */
	time: number;
}

/** Where a picture is held: the point of it that stays in place as it turns. */
interface Grip {
	x: number;
	y: number;
	turn?: number;
	/** The point of the picture, by default the bottom of its middle. */
	from?: readonly [x: number, y: number];
}

/** The angle of an attack in progress, for the arc its blade leaves. */
interface Sweep {
	/** From 0 to 1 through the action. */
	share: number;
	/** The whole angle covered, in radians. */
	angle: number;
	/** Which way it turns. */
	side: 1 | -1;
}

/** The way a hit of the chain sweeps: one side, the other, and wide for the last. */
function sweepOf(action: HeroAction): Sweep | null {
	if (action.kind === "swing") {
		let { arc, time } = SWINGS[action.step]!;
		let side: Sweep["side"] = action.step === 1 ? -1 : 1;
		return { share: Math.min(1, action.time / time), angle: arc * 2.2, side };
	}
	if (action.kind === "spin") {
		return { share: Math.min(1, action.time / SPIN.time), angle: Math.PI * 2.4, side: 1 };
	}
	return null;
}

/** The frame of a walk for a distance covered. */
function stride(walked: number): number {
	return Math.floor(walked / 8.5) % 4;
}

/** The angle a skeleton lets its blade hang at, by where it faces. */
const REST: Readonly<Record<Foe["facing"], number>> = {
	down: 0.9,
	right: 0.7,
	up: -0.9,
	left: Math.PI - 0.7,
};

/** Where a guard's shield is, from its feet: its middle, its lower edge, and how far it leans. */
interface ShieldPose {
	/** Toward the side of the screen of the arm that holds it. */
	across: number;
	lift: number;
	lean: number;
}

/** A guard's shield, always raised before it. Seen from behind, the body hides most of it. */
const SHIELD_UP: Readonly<Record<Foe["facing"], ShieldPose>> = {
	down: { across: 3, lift: 2, lean: 0 },
	right: { across: 7, lift: 1, lean: 0 },
	up: { across: 3, lift: 5, lean: 0 },
	left: { across: 7, lift: 1, lean: 0 },
};

/** A guard's shield thrown outwards in its hand while it is off balance. */
const SHIELD_OUT: ShieldPose = { across: 8, lift: 8, lean: 0.9 };

/** How worn a guard's shield looks for its condition, so the player sees how close it is to breaking. */
function wearOf(condition: number): "" | "_CRACKED" | "_SPLIT" {
	if (condition > 0.85) return "";
	return condition > 0.45 ? "_CRACKED" : "_SPLIT";
}

/** The side of the screen a guard's shield arm is on, the same one in everything it does. */
const SHIELD_ARM: Readonly<Record<Foe["facing"], "left" | "right">> = {
	down: "right",
	right: "right",
	up: "left",
	left: "left",
};

/** The angle a guard keeps its blade at in its other hand: raised, and clear of the shield. */
const GUARD_BLADE: Readonly<Record<Foe["facing"], number>> = {
	...REST,
	right: -Math.PI / 2 - 0.35,
	left: -Math.PI / 2 + 0.35,
};

/** The dark outside every light. */
const NIGHT = { color: "#06050f", strength: 0.95 } as const;

/**
 * The distances to the character between which a light of the dungeon grows from nothing to its whole
 * size, so it is found by walking up to it and then widens what the character sees.
 */
const KINDLING = { crystal: { full: 64, none: 104 }, fire: { full: 72, none: 116 } } as const;

/** How much of a light shows, from 0 to 1, by its distance to the character. */
export function kindle(kind: keyof typeof KINDLING, distance: number): number {
	let { full, none } = KINDLING[kind];
	let share = Math.min(1, Math.max(0, (none - distance) / (none - full)));
	return share * share * (3 - 2 * share);
}

/** Pixels drawn past every edge of the window, so a shake never shows where the drawing ends. */
const MARGIN = 8;

/**
 * How see-through something gets while the character is behind it, how fast it changes, and how much
 * of the character it covers first, so the gate stays solid for whoever stands in front of it.
 */
const VEIL = { alpha: 0.55, pace: 0.12, covers: 17 } as const;

/** When the lanterns inside of a building come on at dusk, from 0 to 1. */
const LANTERN_TURN = 0.2;

/** How high the bubble of a foe jumps as it comes up, in units, and for how many seconds. */
const POP = { height: 5, time: 0.18 } as const;

/** How large the light of a foe on fire is, as a share of a campfire's, and the seconds it fades in. */
const BURN = { light: 0.5, fades: 0.6 } as const;

/** The puffs of smoke over each chimney, and how high they climb. */
const SMOKE = { puffs: 5, rise: 34, seconds: 4.5 } as const;

/** The fixtures that lie on the floor; the rest stand, and hide what is behind them. */
const FLAT: ReadonlySet<Fixture["kind"]> = new Set<Fixture["kind"]>([
	"passage",
	"stairs-down",
	"stairs-up",
]);

/** A room in sight, and where its upper left corner is on the canvas. */
interface Sight extends Vector {
	room: Room;
	picture: RoomPicture;
}

/** Draws the game. */
export class Renderer {
	#context: CanvasRenderingContext2D;
	#night = document.createElement("canvas").getContext("2d")!;
	/** How solid each thing of the town is now, while it changes. */
	#veils = new WeakMap<StandPicture, number>();
	/** The size the canvas takes on the next frame, in units, and how wide a drawn pixel is. */
	#size = { width: SCREEN.width, height: SCREEN.height, visible: SCREEN.width, pixel: 1 };

	/** Draws on a canvas. */
	constructor(context: CanvasRenderingContext2D) {
		this.#context = context;
	}

	/**
	 * Covers a box of the page, with as many device pixels for each drawn one as let a whole room fit;
	 * a window smaller than a room shrinks it. It takes effect with the next frame, so the canvas is
	 * never seen empty.
	 */
	resize(box: { width: number; height: number }, density: number): void {
		let [width, height] = [box.width * density, box.height * density];
		let fits = Math.min(width / SCREEN.width, height / SCREEN.height) / DETAIL;
		let scale = fits < 1 ? Math.max(0.1, fits) : Math.floor(fits);
		this.#size = {
			width: Math.ceil(width / scale / DETAIL),
			height: Math.ceil(height / scale / DETAIL),
			visible: Math.floor(width / scale / DETAIL),
			pixel: scale / density,
		};
	}

	/**
	 * How far down the window the character's feet are, from 0 at its top to 1 at its bottom, so a
	 * window over the game can keep out of their way.
	 */
	depthOf(game: Game): number {
		return (this.#originOf(game).y + game.hero.y) / this.#size.height;
	}

	/** Gives the canvas its size, which also clears it, and keeps every pixel sharp. */
	#fit(): void {
		let { canvas } = this.#context;
		let { pixel } = this.#size;
		let [width, height] = [this.#size.width * DETAIL, this.#size.height * DETAIL];
		if (canvas.width !== width || canvas.height !== height) {
			canvas.width = width;
			canvas.height = height;
			this.#night.canvas.width = width + MARGIN * DETAIL * 2;
			this.#night.canvas.height = height + MARGIN * DETAIL * 2;
		}
		canvas.style.inlineSize = `${width * pixel}px`;
		canvas.style.blockSize = `${height * pixel}px`;
		canvas.style.imageRendering = pixel * window.devicePixelRatio < 1 ? "auto" : "pixelated";
		this.#context.imageSmoothingEnabled = false;
	}

	/** Draws a whole frame. */
	draw(scene: Scene): void {
		this.#fit();
		let { artwork, effects, game, time } = scene;
		let context = this.#context;
		let origin = this.#originOf(game);
		context.save();
		context.scale(DETAIL, DETAIL);
		context.save();
		context.translate(
			snap(Math.sin(time * 90) * effects.shake),
			snap(Math.cos(time * 77) * effects.shake),
		);
		let inTown = game.place === "town";
		let sights = inTown ? [] : this.#drawFloor(scene, origin);
		if (inTown) this.#drawStreets(scene, origin);
		context.save();
		context.translate(origin.x, origin.y);
		this.#drawInside(scene, origin);
		context.restore();
		if (game.place === "floor") this.#drawDark(scene, origin, sights);
		else this.#drawDaylight(scene, origin);
		context.translate(origin.x, origin.y);
		this.#drawSigns(scene);
		context.translate(-origin.x, -origin.y);
		this.#drawNotices(scene, origin);
		context.restore();
		drawHud(context, game, effects, {
			crystal: artwork.crystals[0]!,
			time: scene.time,
			width: this.#size.visible,
		});
		context.restore();
	}

	/**
	 * Where the current room goes: the middle of the window, or on its way there between two rooms.
	 * The town moves under the character, who stays in the middle until the view reaches its edge.
	 */
	#originOf({ hero, place: where, room, travel }: Game): Vector {
		let { height, visible, width } = this.#size;
		if (where === "town") {
			let { columns, rows } = extentOf(room);
			return {
				x: follow(hero.x, visible, columns * TILE),
				y: follow(middleOf(hero.y, rows * TILE), height, rows * TILE),
			};
		}
		let middle = {
			x: Math.floor((width - SCREEN.width) / 2),
			y: Math.floor((height - SCREEN.height) / 2),
		};
		if (travel === null) return middle;
		let share = travel.time / TRAVEL_TIME;
		let left = 1 - share * share * (3 - 2 * share);
		let { x, y } = STEPS[travel.side];
		return {
			x: middle.x + snap(x * SCREEN.width * left),
			y: middle.y + snap(y * SCREEN.height * left),
		};
	}

	/** Fills the window with the rooms of the floor in their places and stone between them. */
	#drawFloor({ artwork, game }: Scene, origin: Vector): Sight[] {
		let { height, width } = this.#size;
		let context = this.#context;
		let sights: Sight[] = [];
		let stone = artwork.surroundingsOf(game);
		let from = {
			x: Math.floor((-MARGIN - origin.x) / SCREEN.width),
			y: Math.floor((-MARGIN - origin.y) / SCREEN.height),
		};
		for (let row = from.y; origin.y + row * SCREEN.height < height + MARGIN; row++) {
			for (let column = from.x; origin.x + column * SCREEN.width < width + MARGIN; column++) {
				let x = origin.x + column * SCREEN.width;
				let y = origin.y + row * SCREEN.height;
				let at = { x: game.room.at.x + column, y: game.room.at.y + row };
				let room = game.rooms.find((one) => one.at.x === at.x && one.at.y === at.y);
				if (room === undefined) {
					place(context, stone, x, y);
					continue;
				}
				let sight = { room, picture: artwork.roomOf(room, game), x, y };
				sights.push(sight);
				place(context, sight.picture.ground, x, y);
				if (room !== game.room) this.#drawNeighbor(artwork, sight);
			}
		}
		return sights;
	}

	/** Draws the ground of the town and the light on its water, with bare rock past its wall. */
	#drawStreets({ artwork, game, time }: Scene, origin: Vector): void {
		let { height, width } = this.#size;
		let context = this.#context;
		let town = artwork.town();
		let { x: left, y: top } = origin;
		let ground = sizeOf(town.ground);
		let isWhole =
			left <= -MARGIN &&
			top <= -MARGIN &&
			left + ground.width >= width + MARGIN &&
			top + ground.height >= height + MARGIN;
		if (!isWhole) {
			let stone = artwork.surroundingsOf(game);
			let patch = sizeOf(stone);
			let from = { x: left % patch.width, y: top % patch.height };
			for (let y = from.y - patch.height; y < height + MARGIN; y += patch.height) {
				for (let x = from.x - patch.width; x < width + MARGIN; x += patch.width) {
					place(context, stone, x, y);
				}
			}
		}
		place(context, town.ground, left, top);
		for (let { x, y } of town.water) {
			let at = { x: origin.x + x, y: origin.y + y };
			if (at.x < -TILE || at.y < -TILE || at.x > width || at.y > height) continue;
			let frame = Math.floor(time * 3 + x * 0.37 + y * 0.71) % 9;
			if (frame < 3) town.sheet.draw(context, { tile: `glint-${frame}`, ...at });
		}
	}

	/**
	 * Leaves the light of the hour on the town or on the home: its color over everything, and the lights
	 * that are on, each adding its own. By day there is nothing to add, so nothing is drawn.
	 */
	#drawDaylight({ artwork, game, time }: Scene, origin: Vector): void {
		let hour = game.progress.time;
		let darkness = darknessAt(hour);
		if (darkness === 0) return;
		let night = this.#night;
		let { height, width } = this.#size;
		let lights = artwork.lights.town;
		let inTown = game.place === "town";
		night.setTransform(DETAIL, 0, 0, DETAIL, 0, 0);
		night.imageSmoothingEnabled = false;
		night.globalCompositeOperation = "copy";
		night.globalAlpha = 1;
		night.fillStyle = `rgb(${tintAt(hour, !inTown).join(" ")})`;
		night.fillRect(0, 0, night.canvas.width, night.canvas.height);
		night.translate(MARGIN, MARGIN);
		night.globalCompositeOperation = "screen";
		let shine = (kind: TownLightKind, { x, y }: Vector, strength: number, size = 1) => {
			let radius = (sizeOf(lights[kind]).width / 2) * size;
			let at = { x: origin.x + x, y: origin.y + y };
			if (at.x < -radius || at.y < -radius) return;
			if (at.x > width + radius || at.y > height + radius) return;
			night.globalAlpha = strength;
			this.#shine(night, lights[kind], at, size);
		};
		if (inTown) {
			shine("hero", { x: game.hero.x, y: game.hero.y - 8 }, darkness);
			for (let { kind, turn, x, y } of artwork.town().lights) {
				let isFire = kind === "brazier" || kind === "forge";
				let flicker = isFire ? 0.06 * Math.sin(time * 9 + x) + 0.04 * Math.sin(time * 23 + y) : 0;
				let strength =
					turn === null ? (0.9 + flicker) * Math.min(1, darkness * 1.8) : lampAt(darkness, turn);
				if (strength > 0) shine(kind, { x, y }, strength, 1 + flicker);
			}
		} else {
			let inside = game.building === null ? null : artwork.interiors.rooms[game.building];
			let center = { x: SCREEN.width / 2, y: SCREEN.height / 2 };
			shine("brazier", center, darkness * 0.8, 1.15);
			for (let { x, y } of inside?.lanterns ?? []) {
				shine("lamp", { x: x + 8, y: y + 8 }, lampAt(darkness, LANTERN_TURN));
			}
			for (let { x, y } of inside?.candles ?? []) {
				let flicker = 0.05 * Math.sin(time * 7 + x) + 0.03 * Math.sin(time * 19 + y);
				shine("window", { x, y: y - 2 }, (0.85 + flicker) * Math.min(1, darkness * 1.8), 1.3);
			}
			for (let { x, y } of this.#burningStatues(game)) {
				let flicker = 0.06 * Math.sin(time * 8) + 0.04 * Math.sin(time * 21);
				shine("torch", { x, y }, (0.9 + flicker) * Math.min(1, darkness * 1.8), 1.1 + flicker);
			}
			if (inside?.fire) {
				let flicker = 0.06 * Math.sin(time * 9) + 0.04 * Math.sin(time * 23);
				shine("forge", inside.fire, (0.9 + flicker) * Math.min(1, darkness * 1.8), 1 + flicker);
			}
			this.#tintWindows(hour, origin, inside);
		}
		let context = this.#context;
		context.globalCompositeOperation = "multiply";
		place(context, night.canvas, -MARGIN, -MARGIN);
		context.globalCompositeOperation = "source-over";
	}

	/** Where the fire of each statue of Kagutsuchi is in this room; it burns by day too. */
	#burningStatues({ progress, room }: Game): Vector[] {
		return room.fixtures
			.filter(({ god, kind }) => {
				if (kind === "altar") return god === "kagutsuchi";
				return kind === "statue" && progress.god === "kagutsuchi";
			})
			.map(({ x, y }) => ({ x, y: y - 26 }));
	}

	/** Leaves the glass of a room's windows with the color of the sky outside, bare of the inner light. */
	#tintWindows(hour: number, origin: Vector, inside: Interior | null): void {
		let night = this.#night;
		night.globalCompositeOperation = "source-over";
		night.globalAlpha = 1;
		night.fillStyle = `rgb(${tintAt(hour).join(" ")})`;
		let edge = inside === null ? 2 : 8;
		for (let { x, y } of inside?.windows ?? WINDOWS) {
			for (let pane of [edge, edge + 8.5]) {
				night.fillRect(origin.x + x + pane, origin.y + y + 2, 7.5, inside === null ? 11 : 10);
			}
		}
		for (let { height, width, x, y } of inside?.glass ?? []) {
			night.fillRect(origin.x + x, origin.y + y, width, height);
		}
	}

	/** The furniture of a building, each piece to be drawn at its turn, with its candles burning. */
	#furnitureOf({ artwork, game, time }: Scene): { y: number; draw: () => void }[] {
		if (game.building === null) return [];
		let context = this.#context;
		let { rooms, sheet } = artwork.interiors;
		let { candles, flat, lanterns, standing, sunbeams } = rooms[game.building];
		let darkness = darknessAt(game.progress.time);
		for (let tile of flat) sheet.draw(context, tile);
		context.globalAlpha = Math.max(0, 1 - darkness * 3);
		for (let tile of sunbeams) sheet.draw(context, tile);
		context.globalAlpha = lampAt(darkness, LANTERN_TURN);
		for (let at of lanterns) sheet.draw(context, { tile: "lantern-lit", ...at });
		context.globalAlpha = 1;
		let flames = candles.map(({ foot, x, y }) => ({
			y: foot,
			draw: () => {
				let tile = `candle-${Math.floor(time * 7 + x * 0.7) % CANDLE_FRAMES}`;
				sheet.draw(context, { tile, x: snap(x - 1.25), y: snap(y - 3) });
			},
		}));
		let pieces = standing.map(({ foot, tiles }) => ({
			y: foot,
			draw: () => {
				for (let tile of tiles) sheet.draw(context, tile);
			},
		}));
		return [...pieces, ...flames];
	}

	/** Everything that stands in the town and is in view, each to be drawn at its turn. */
	#standsInView({ artwork, game }: Scene, origin: Vector): { y: number; draw: () => void }[] {
		let { height, width } = this.#size;
		let { hero } = game;
		let context = this.#context;
		let { sheet, stands } = artwork.town();
		let darkness = darknessAt(game.progress.time);
		return stands
			.filter(
				({ from, to }) =>
					origin.x + to.x > -MARGIN &&
					origin.y + to.y > -MARGIN &&
					origin.x + from.x < width + MARGIN &&
					origin.y + from.y < height + MARGIN,
			)
			.map((stand) => {
				let { foot, from, lit, picture, to } = stand;
				let hides =
					hero.y < foot &&
					hero.y - VEIL.covers > from.y &&
					hero.x > from.x + 6 &&
					hero.x < to.x - 6;
				let solid = this.#veils.get(stand) ?? 1;
				solid += ((hides ? VEIL.alpha : 1) - solid) * VEIL.pace;
				this.#veils.set(stand, solid);
				return {
					y: foot,
					draw: () => {
						context.globalAlpha = solid;
						place(context, picture, from.x, from.y);
						for (let tile of lit) {
							context.globalAlpha = solid * lampAt(darkness, tile.turn);
							if (context.globalAlpha > 0) sheet.draw(context, tile);
						}
						context.globalAlpha = 1;
					},
				};
			});
	}

	/** Draws someone of the town by their feet. */
	#drawPerson(
		{ people }: Artwork,
		person: Pick<Person, "facing" | "moving" | "walked" | "x" | "y"> & { id: PersonId },
	): void {
		let context = this.#context;
		let isSide = person.facing === "left" || person.facing === "right";
		let view: View = person.facing === "up" ? "up" : "down";
		if (isSide) view = "side";
		let picture = people[person.id][view][person.moving ? stride(person.walked) : 0]!;
		let { height, width } = sizeOf(picture);
		this.#shadow(person.x, person.y);
		context.save();
		context.translate(snap(person.x), snap(person.y));
		if (person.facing === "left") context.scale(-1, 1);
		place(context, picture, -width / 2, -height);
		context.restore();
	}

	/** Draws the smoke of the chimneys: puffs that grow and fade as they climb. */
	#drawSmoke({ chimneys }: TownPicture, time: number): void {
		let context = this.#context;
		context.fillStyle = "#e8e4f0";
		for (let { x, y } of chimneys) {
			for (let puff = 0; puff < SMOKE.puffs; puff++) {
				let share = (time / SMOKE.seconds + puff / SMOKE.puffs + x * 0.13) % 1;
				let size = 3 + Math.floor(share * 5);
				let sway = Math.sin(share * 5 + x) * 3 * share + share * 6;
				context.globalAlpha = 0.75 * (1 - share);
				let [left, top] = [snap(x + sway - size / 2), snap(y - share * SMOKE.rise - size / 2)];
				context.fillRect(left, top + 1, size, size - 2);
				context.fillRect(left + 1, top, size - 2, size);
			}
		}
		context.globalAlpha = 1;
	}

	/** Draws what stands in a room the character is not in. */
	#drawNeighbor(artwork: Artwork, { picture, room, x, y }: Sight): void {
		let context = this.#context;
		context.save();
		context.translate(x, y);
		for (let pillar of picture.pillars) picture.sheet.draw(context, pillar);
		for (let fixture of room.fixtures) this.#drawFixture(artwork, fixture, 0);
		context.restore();
	}

	/**
	 * Covers everything with the dark, open where there is light. Every light stays inside the walls
	 * of the room, and the ones of crystals and fires grow as the character comes close.
	 */
	#drawDark({ artwork, game, time }: Scene, origin: Vector, sights: Sight[]): void {
		let { lights } = artwork;
		let { hero, room } = game;
		let context = this.#context;
		let night = this.#night;
		let glows: { glow: Picture; at: Vector; size: number; strength: number }[] = [];
		let kindled = (kind: keyof typeof KINDLING, [light, glow]: [Picture, Picture], at: Vector) => {
			let size = kindle(kind, Math.hypot(at.x - hero.x, at.y - hero.y + 8));
			if (size === 0) return;
			let place = { x: origin.x + at.x, y: origin.y + at.y };
			this.#shine(night, light, place, size);
			let pace = kind === "fire" ? 9 : 1.1;
			let strength = 0.85 + 0.15 * Math.sin(time * pace + at.x);
			glows.push({ glow, at: place, size, strength });
		};

		night.setTransform(DETAIL, 0, 0, DETAIL, 0, 0);
		night.imageSmoothingEnabled = false;
		night.globalCompositeOperation = "copy";
		night.globalAlpha = NIGHT.strength;
		night.fillStyle = NIGHT.color;
		night.fillRect(0, 0, night.canvas.width, night.canvas.height);
		night.translate(MARGIN, MARGIN);
		night.globalAlpha = 1;
		night.globalCompositeOperation = "destination-out";
		this.#shine(night, lights.hero, { x: origin.x + hero.x, y: origin.y + hero.y - 8 });
		for (let vein of artwork.roomOf(room, game).veins) {
			kindled("crystal", [lights.crystal, lights.crystalGlow], vein);
		}
		for (let { x, y } of room.crystals) {
			kindled("crystal", [lights.crystal, lights.crystalGlow], { x, y: y - 5 });
		}
		for (let { kind, x, y } of room.fixtures) {
			if (kind === "campfire") {
				kindled("fire", [lights.fire, lights.fireGlow], { x, y: y - 8 });
			}
			if (kind === "embers") {
				kindled("crystal", [lights.embers, lights.embersGlow], { x, y: y - 4 });
			}
		}
		for (let { burning, x, y } of room.foes) {
			if (burning <= 0) continue;
			let size = BURN.light * Math.min(1, burning / BURN.fades);
			let at = { x: origin.x + x, y: origin.y + y - 10 };
			this.#shine(night, lights.fire, at, size);
			glows.push({
				glow: lights.fireGlow,
				at,
				size,
				strength: 0.85 + 0.15 * Math.sin(time * 11 + x),
			});
		}
		this.#darkenBeyond(game, sights);
		place(context, night.canvas, -MARGIN, -MARGIN);

		context.save();
		context.beginPath();
		context.rect(origin.x, origin.y, SCREEN.width, SCREEN.height);
		context.clip();
		context.globalCompositeOperation = "lighter";
		for (let { at, glow, size, strength } of glows) {
			context.globalAlpha = strength;
			this.#shine(context, glow, at, size);
		}
		context.restore();
	}

	/** Darkens again what the character's light reached past the walls; the room left behind fades. */
	#darkenBeyond(game: Game, sights: Sight[]): void {
		let night = this.#night;
		let share = game.travel === null ? 1 : game.travel.time / TRAVEL_TIME;
		night.globalCompositeOperation = "source-over";
		night.fillStyle = NIGHT.color;
		let walls = new Path2D();
		walls.rect(-MARGIN, -MARGIN, night.canvas.width, night.canvas.height);
		for (let { room, x, y } of sights) {
			let isLeft = game.travel?.from === room.id;
			if (room !== game.room && !isLeft) continue;
			walls.rect(x, y, SCREEN.width, SCREEN.height);
			if (!isLeft) continue;
			night.globalAlpha = NIGHT.strength * share;
			night.fillRect(x, y, SCREEN.width, SCREEN.height);
		}
		night.save();
		night.clip(walls, "evenodd");
		night.globalCompositeOperation = "copy";
		night.globalAlpha = NIGHT.strength;
		night.fillRect(-MARGIN, -MARGIN, night.canvas.width, night.canvas.height);
		night.restore();
		night.globalAlpha = 1;
	}

	/** Draws a light by its center, at a share of its size and always of whole pixels. */
	#shine(context: CanvasRenderingContext2D, light: Picture, { x, y }: Vector, size = 1): void {
		let radius = snap((sizeOf(light).width / 2) * size);
		context.drawImage(light, snap(x) - radius, snap(y) - radius, radius * 2, radius * 2);
	}

	/** Draws a picture held by a point, turned around it. */
	#hold(picture: Picture | null, { from, turn = 0, x, y }: Grip): void {
		if (picture === null) return;
		let context = this.#context;
		let { height, width } = sizeOf(picture);
		let [gripX, gripY] = from ?? [width / 2, height - 2];
		context.save();
		context.translate(snap(x), snap(y));
		context.rotate(turn);
		place(context, picture, -snap(gripX), -snap(gripY));
		context.restore();
	}

	/** The shadow under anything that stands. */
	#shadow(x: number, y: number, size = 1): void {
		let context = this.#context;
		context.fillStyle = "#12101c88";
		let half = snap(6 * size);
		context.fillRect(snap(x) - half, snap(y) - 2, half * 2, 3);
		context.fillRect(snap(x) - half + 2, snap(y) - 3, half * 2 - 4, 5);
	}

	/** Draws what is in the room, the furthest up first so nearer things cover it. */
	#drawInside(scene: Scene, origin: Vector): void {
		let { artwork, effects, game, time } = scene;
		let context = this.#context;
		let inTown = game.place === "town";
		let standing = inTown ? this.#standsInView(scene, origin) : this.#furnitureOf(scene);
		for (let [index, { x, y }] of (inTown ? artwork.town().flames : []).entries()) {
			let tile = `flame-${Math.floor(time * 9 + index * 1.7) % FLAMES}`;
			let draw = () => artwork.town().sheet.draw(context, { tile, x, y });
			standing.push({ y: y + TILE * 2.42, draw });
		}
		for (let person of game.people) {
			standing.push({ y: person.y, draw: () => this.#drawPerson(artwork, person) });
		}
		let { keeper } = game;
		if (keeper !== null) {
			let still = { ...keeper, facing: "down", moving: false, walked: 0 } as const;
			standing.push({ y: keeper.y, draw: () => this.#drawPerson(artwork, still) });
		}
		for (let fixture of game.room.fixtures) {
			let draw = () => this.#drawFixture(artwork, fixture, time, game.progress.god);
			if (fixture.kind === "door" && !inTown) {
				let exit = artwork.items.HOME_EXIT;
				place(context, exit, fixture.x - sizeOf(exit).width / 2, fixture.y - 9);
			} else if (FLAT.has(fixture.kind)) draw();
			else standing.push({ y: fixture.y, draw });
		}
		let picture = inTown ? null : artwork.roomOf(game.room, game);
		for (let pillar of picture?.pillars ?? []) {
			let foot = pillar.y + (pillar.tile.endsWith("upper") ? TILE * 2 : TILE);
			standing.push({ y: foot, draw: () => picture?.sheet.draw(context, pillar) });
		}
		for (let crystal of game.room.crystals) {
			let picture = artwork.crystals[crystal.size]!;
			let jump = crystal.time < 0.35 ? Math.sin((crystal.time / 0.35) * Math.PI) * 12 : 0;
			let { height, width } = sizeOf(picture);
			let y = crystal.y - height + Math.sin(time * 4) * 1.5 - jump;
			this.#shadow(crystal.x, crystal.y + 2);
			place(context, picture, snap(crystal.x - width / 2), snap(y));
		}
		for (let foe of game.room.foes) {
			standing.push({ y: foe.y, draw: () => this.#drawBurning(artwork, foe, time) });
		}
		standing.push({ y: game.hero.y, draw: () => this.#drawHero(scene) });
		for (let { draw } of standing.sort((a, b) => a.y - b.y)) draw();
		if (inTown) this.#drawSmoke(artwork.town(), time);
		for (let { x, y } of this.#burningStatues(game)) {
			context.globalCompositeOperation = "lighter";
			context.globalAlpha = 0.5 + 0.08 * Math.sin(time * 8);
			this.#shine(context, artwork.lights.fireGlow, { x, y }, 0.28);
			context.globalAlpha = 1;
			context.globalCompositeOperation = "source-over";
		}

		for (let arrow of game.arrows) {
			let turn = Math.atan2(arrow.velocity.y, arrow.velocity.x);
			this.#shadow(arrow.x, arrow.y + 6, 0.5);
			this.#hold(artwork.items.ARROW, { x: arrow.x, y: arrow.y - 4, turn, from: [9, 1] });
		}
		for (let bit of effects.bits) {
			context.fillStyle = bit.paint;
			context.fillRect(snap(bit.x), snap(bit.y), 2, 2);
		}
		for (let ring of effects.rings) {
			let share = ring.time / RING_TIME;
			context.globalAlpha = 1 - share;
			context.fillStyle = ring.paint;
			for (let dot = 0; dot < 24; dot++) {
				let angle = (dot / 24) * Math.PI * 2;
				let radius = 6 + share * 18;
				let x = ring.x + Math.cos(angle) * radius;
				context.fillRect(snap(x), snap(ring.y + Math.sin(angle) * radius), 2, 2);
			}
			context.globalAlpha = 1;
		}
	}

	/**
	 * Draws furniture, stairs, fires, a dropped bag, and the statue of the god of an altar or, at home,
	 * of the one the character chose. The doors of the town and the way to the dungeon are part of their
	 * buildings.
	 */
	#drawFixture(
		{ items, statues }: Artwork,
		fixture: Fixture,
		time: number,
		god: GodId | null = null,
	): void {
		let { kind } = fixture;
		if (kind === "door" || kind === "dungeon" || kind === "counter") return;
		let flames = [items.CAMPFIRE_1, items.CAMPFIRE_2, items.CAMPFIRE_3];
		let picture = {
			bed: items.BED,
			statue: statues[god ?? "none"],
			altar: statues[fixture.god ?? "none"],
			"stairs-down": items.STAIRS_DOWN,
			"stairs-up": items.STAIRS_UP,
			bag: items.BAG,
			passage: items.PASSAGE,
			campfire: flames[Math.floor(time * 8) % flames.length]!,
			embers: items.EMBERS,
		}[kind];
		if (fixture.kind === "bag" || fixture.kind === "statue") this.#shadow(fixture.x, fixture.y);
		let { height, width } = sizeOf(picture);
		let lift = FLAT.has(fixture.kind) ? snap(height / 2) : height;
		place(this.#context, picture, snap(fixture.x - width / 2), fixture.y - lift);
	}

	/** Draws a foe, and the flames that wrap it while it is on fire, which shrink as they go out. */
	#drawBurning(artwork: Artwork, foe: Foe, time: number): void {
		let heat = Math.min(1, foe.burning / BURN.fades);
		let wrap = (moments: Picture[]) => {
			if (heat <= 0) return;
			let isBat = foe.species === "bat";
			let size = (foe.strong ? 1.25 : 1) * (isBat ? 0.7 : 1) * (0.4 + 0.6 * heat);
			let picture = moments[Math.floor(time * 9 + foe.id) % moments.length]!;
			this.#drawBody(picture, snap(foe.x), snap(foe.y) + (isBat ? -4 : 2), size);
		};
		wrap(artwork.flames.behind);
		this.#drawFoe(artwork, foe, time);
		wrap(artwork.flames.before);
	}

	/** Draws a foe with what it carries, trembling while it prepares an attack. */
	#drawFoe(artwork: Artwork, foe: Foe, time: number): void {
		let { action } = foe;
		let struck = action.kind === "stagger" && action.time < 0.09;
		let coat: keyof FoePictures = struck ? "flash" : coatOf(foe);
		let tremble = action.kind === "windup" ? snap(Math.sin(time * 70)) : 0;
		let x = snap(foe.x) + tremble;
		let y = snap(foe.y);
		let size = foe.strong ? 1.25 : 1;
		if (foe.species === "bat") {
			let beat = Math.floor(time * 10 + foe.id) % 4;
			this.#shadow(foe.x, foe.y, size * 0.6);
			this.#drawBody(artwork.bats[coat][beat]!, x, y - 7, size);
			return;
		}
		let aim = iife(() => {
			if (action.kind === "windup" || action.kind === "charge") return action.aim;
			return FACINGS[foe.facing];
		});
		let attacks = action.kind === "windup" || action.kind === "charge";
		let mirror = foe.facing === "left" ? -1 : 1;
		let shielded = foe.shield !== null && foe.shield > 0;
		let hand = iife(() => {
			if (!shielded) return mirror;
			return SHIELD_ARM[foe.facing] === "right" ? -1 : 1;
		});
		let back = iife(() => {
			if (foe.species === "archer") return 6;
			if (action.kind === "windup") return -4;
			return shielded && aim.y ** 2 < aim.x ** 2 ? 10 : 6;
		});
		let grip = attacks
			? { x: x + aim.x * back, y: y - 7 + aim.y * back, turn: Math.atan2(aim.y, aim.x) }
			: {
					x: x + 6 * hand,
					y: y - 7,
					turn: foe.species === "archer" ? 0 : (shielded ? GUARD_BLADE : REST)[foe.facing],
				};
		let arm = () => {
			if (foe.species === "archer") this.#hold(artwork.items.BOW, { ...grip, from: [0, 5] });
			else this.#hold(artwork.items.RUSTY_BLADE, { ...grip, from: [2, 2] });
		};

		this.#shadow(foe.x, foe.y, size);
		let isOut = shielded && !isGuarding(foe);
		let isBehind = isOut || foe.facing === "up";
		if (aim.y < 0) arm();
		if (shielded && isBehind) this.#drawBoneShield(artwork, foe, { x, y }, size);
		let frame = action.kind === "idle" ? 0 : stride(foe.walked);
		let bodies = isOut ? artwork.guards[SHIELD_ARM[foe.facing]] : artwork.skeletons;
		this.#drawBody(bodies[coat][frame]!, x, y, size);
		if (aim.y >= 0) arm();
		if (shielded && !isBehind) this.#drawBoneShield(artwork, foe, { x, y }, size);
	}

	/** Draws a figure by its feet, larger when it is a strong one. */
	#drawBody(picture: Picture, x: number, y: number, size: number): void {
		let whole = sizeOf(picture);
		let width = snap(whole.width * size);
		let height = snap(whole.height * size);
		this.#context.drawImage(picture, x - snap(width / 2), y - height, width, height);
	}

	/**
	 * Draws a guard's shield, the sign of which way it faces: raised before the side it covers, or
	 * thrown outwards in its hand while it is off balance.
	 */
	#drawBoneShield({ items }: Artwork, foe: Foe, { x, y }: Vector, size: number): void {
		let { facing } = foe;
		let isOut = !isGuarding(foe);
		let { across, lean, lift } = isOut ? SHIELD_OUT : SHIELD_UP[facing];
		let side = SHIELD_ARM[facing] === "right" ? 1 : -1;
		let isTurned = isOut || facing === "left" || facing === "right";
		let context = this.#context;
		context.save();
		context.translate(x + snap(across * size) * side, y - snap(lift * size));
		context.scale(side, 1);
		context.rotate(lean);
		let wear = wearOf(foe.shield ?? 1);
		let picture = isTurned ? items[`BONE_SHIELD_SIDE${wear}`] : items[`BONE_SHIELD${wear}`];
		this.#drawBody(picture, 0, 0, size);
		context.restore();
	}

	/** The picture of the character for what it is doing. */
	#heroPicture(pictures: HeroPictures, hero: Hero, view: View, hasSword: boolean): Picture {
		let { action } = hero;
		let hits = hasSword ? pictures.strike : pictures.punch;
		switch (action.kind) {
			case "swing":
				return hits[view][action.step === 1 ? 1 : 0]!;
			case "spin":
				return hits[view][0]!;
			case "dodge":
				return pictures.roll[view][0]!;
			case "charge":
			case "drink":
			case "recall":
				return pictures.guard[view][0]!;
			default:
				if (hero.guard !== null && !hero.moving) return pictures.guard[view][0]!;
				return pictures.walk[view][hero.moving ? stride(hero.walked) : 0]!;
		}
	}

	/** Draws the character between the gear behind it and the gear in front. */
	#drawHero(scene: Scene): void {
		let { hero } = scene.game;
		let { action } = hero;
		let context = this.#context;
		this.#shadow(hero.x, hero.y);
		let blinks =
			hero.safe > 0 && action.kind !== "stagger" && Math.floor(scene.time * 18) % 2 === 0;
		context.globalAlpha = blinks ? 0.35 : 1;
		let struck = action.kind === "stagger" && action.time < 0.09;
		let dressed = hero.armor.condition > 0 ? scene.wardrobe.armored : scene.wardrobe.bare;
		let facing = action.kind === "spin" ? this.#spinFacing(action.time, hero) : hero.facing;
		let view: View = facing === "left" || facing === "right" ? "side" : facing;
		let hasSword = scene.game.progress.gear.sword !== null;
		let picture = this.#heroPicture(struck ? scene.wardrobe.flash : dressed, hero, view, hasSword);

		let isArmed = !scene.game.weaponsAway && action.kind !== "dodge" && action.kind !== "fallen";
		if (isArmed) this.#drawGear(scene, false);
		context.save();
		context.translate(snap(hero.x), snap(hero.y));
		if (facing === "left") context.scale(-1, 1);
		if (action.kind === "dodge") {
			let turn = Math.min(3, Math.floor((action.time / DODGE.time) * 4));
			context.translate(0, -9);
			if (view === "side") context.rotate((turn * Math.PI) / 2);
			else if (turn === 1 || turn === 2) context.scale(1, -1);
			place(context, picture, -8, -15);
		} else if (action.kind === "fallen") {
			context.translate(0, -6);
			context.rotate(-Math.PI / 2);
			place(context, picture, -8, -12);
		} else {
			place(context, picture, -8, -24);
		}
		context.restore();
		if (isArmed) this.#drawGear(scene, true);
		context.globalAlpha = 1;
	}

	/** The way the character looks at each moment of a full turn. */
	#spinFacing(time: number, hero: Hero): Hero["facing"] {
		let turns = ["down", "left", "up", "right"] as const;
		let start = turns.indexOf(hero.facing);
		return turns[(start + Math.floor((time / SPIN.time) * 4)) % 4]!;
	}

	/**
	 * Draws the sword, in the right hand, and the shield, in the left one. Each belongs to the layer
	 * its hand is on: the body covers both from behind, and only the far one from either side.
	 */
	#drawGear({ artwork, game, time }: Scene, front: boolean): void {
		let { hero } = game;
		let { gear } = game.progress;
		let sword = gear.sword === null ? null : artwork.swords[gear.sword.material];
		let shield = gear.shield === null ? null : artwork.shields[gear.shield.material];
		let direction = FACINGS[hero.facing];
		let bob = hero.moving && stride(hero.walked) % 2 === 1 ? 1 : 0;
		let x = hero.x;
		let y = hero.y - 6 + bob;
		let mirror = hero.facing === "left" ? -1 : 1;
		let sideways = direction.x !== 0;
		let isMain = front === (hero.facing !== "up");
		let isSwordLayer = front === (hero.facing === "down" || hero.facing === "right");
		let isShieldLayer = front === (hero.facing === "down" || hero.facing === "left");

		let sweep = sweepOf(hero.action);
		if (sweep !== null) {
			if (isMain) this.#drawSweep(sword, hero, sweep);
			return;
		}
		if (hero.guard !== null) {
			if (!isShieldLayer) return;
			let push = (hero.guard < 0.08 ? 9 : 7) + (hero.facing === "right" ? 2 : 0);
			this.#hold(shield, {
				x: x + direction.x * push,
				y: y + 3 + direction.y * (push - 5),
				from: [5, 9],
			});
			return;
		}
		if (hero.action.kind === "charge") {
			if (!isSwordLayer) return;
			let ready = hero.action.time >= SPIN.hold;
			let shake = ready ? Math.sin(time * 60) * 0.06 : 0;
			let turn = Math.atan2(direction.y, direction.x) - Math.PI * 0.75 + shake;
			this.#hold(sword, { x: x - direction.x * 4 + direction.y * 5, y, turn });
			if (sword !== null && ready && Math.floor(time * 12) % 2 === 0) {
				this.#context.fillStyle = "#ffffff";
				let tip = sizeOf(sword).height - 3;
				let tipX = x - direction.x * 4 + direction.y * 5 + Math.sin(turn) * tip;
				this.#context.fillRect(snap(tipX) - 1, snap(y - Math.cos(turn) * tip) - 1, 3, 3);
			}
			return;
		}
		if (sideways) {
			if (isSwordLayer) {
				let reach = hero.facing === "right" ? 1 : 3;
				this.#hold(sword, { x: x + reach * mirror, y: y + 2, turn: 1.15 * mirror });
			}
			if (isShieldLayer) {
				this.#hold(shield, { x: hero.facing === "right" ? x - 4 : x - 1, y: y + 2, from: [5, 9] });
			}
			return;
		}
		if (!isSwordLayer) return;
		let hand = hero.facing === "down" ? -6 : 6;
		this.#hold(sword, { x: x + hand, y: y + 2, turn: hero.facing === "down" ? -0.5 : 0.5 });
		this.#hold(shield, { x: x - hand, y: y + 1, from: [5, 9] });
	}

	/** Draws the blade at its moment of a hit, and the light it leaves behind. A fist only leaves a short one. */
	#drawSweep(sword: Picture | null, hero: Hero, { angle, share, side }: Sweep): void {
		let context = this.#context;
		let direction = FACINGS[hero.facing];
		let around = angle > Math.PI * 2;
		let start = Math.atan2(direction.y, direction.x) + Math.PI / 2;
		let turn = start + (share - 0.5) * angle * side;
		let reach = around ? 9 : 4;
		let length = (sword === null ? reach : sizeOf(sword).height) + (around ? 6 : 3);
		context.save();
		context.translate(
			snap(hero.x + direction.x * (around ? 0 : 5)),
			snap(hero.y - 6 + direction.y * (around ? 0 : 2)),
		);
		let trail = sword === null ? 0.9 : 1.4;
		if (around) trail = 2.6;
		if (share > 0.12) {
			for (let step = 0; step < 26; step++) {
				let behind = turn - (step / 26) * trail * side;
				context.fillStyle = `rgba(214, 240, 255, ${(1 - step / 26) * 0.6})`;
				for (let radius = Math.max(reach - 1, length - 8); radius < length - step / 5; radius++) {
					let x = snap(Math.sin(behind) * radius);
					context.fillRect(x, snap(-Math.cos(behind) * radius), 1, 1);
				}
			}
		}
		if (sword !== null) {
			context.rotate(turn);
			place(context, sword, -snap(sizeOf(sword).width / 2), -length);
		}
		context.restore();
	}

	/**
	 * Draws the bubble of each foe that has just noticed the character, over the dark and with a light of
	 * its own, so it tells of a foe nobody sees yet. It jumps as it comes up.
	 */
	#drawNotices({ artwork, game }: Scene, origin: Vector): void {
		let context = this.#context;
		let { height, visible } = this.#size;
		let screen = { left: 0, top: 0, right: visible, bottom: height };
		let panels = [
			{ left: 0, top: 0, right: 154, bottom: 16 },
			{ left: visible - 34, top: 0, right: visible, bottom: 44 },
		];
		let { NOTICE: body, NOTICE_TAIL: tail } = artwork.items;
		for (let { foe, tail: middle, x, y } of placeBubbles(game.room.foes, origin, screen, panels)) {
			let share = Math.min(1, (NOTICE_TIME - foe.noticed) / POP.time);
			let top = snap(y - Math.sin(share * Math.PI) * POP.height);
			context.globalCompositeOperation = "lighter";
			context.globalAlpha = 0.7;
			this.#shine(context, artwork.lights.fireGlow, { x: x + 5.5, y: top + 5.5 }, 0.2);
			context.globalCompositeOperation = "source-over";
			context.globalAlpha = 1;
			place(context, body, x, top);
			place(context, tail, middle - 2, top + BUBBLE.height - 1);
		}
	}

	/** What has to be read at a glance, above the dark: warnings, tiredness, the combo and a drink. */
	#drawSigns({ game, time }: Scene): void {
		let context = this.#context;
		for (let foe of game.room.foes) {
			let tall = foe.species === "bat" ? 30 : 32;
			let top = snap(foe.y - tall - (foe.strong ? 6 : 0));
			let x = snap(foe.x);
			if (foe.action.kind === "windup") {
				let late = foe.action.time > FOES[foe.species].windup * 0.6;
				context.fillStyle = "#1a1624";
				context.fillRect(x - 2, top - 1, 4, 9);
				context.fillStyle = late ? "#ff5040" : "#ffd35a";
				context.fillRect(x - 1, top, 2, 4);
				context.fillRect(x - 1, top + 5, 2, 2);
				if (foe.species === "archer") this.#drawAim(foe, foe.action.aim, late);
			} else if (isTired(foe)) {
				let drop = Math.floor(time * 6) % 4;
				context.fillStyle = "#9fd8ff";
				context.fillRect(x + 7, top + 6 + drop, 1, 2);
				context.fillRect(x - 8, top + 8 + ((drop + 2) % 4), 1, 2);
			}
		}
		let { hero } = game;
		if (hero.combo.hits > 1) {
			let color = hero.combo.hits >= 5 ? "#ffd35a" : "#ffffff";
			drawNumber(context, `x${hero.combo.hits}`, snap(hero.x) + 9, snap(hero.y) - 30, color);
		}
		let { action } = hero;
		if (action.kind === "drink") this.#drawWait(hero, action.time / POTION.time, "#60d880");
		if (action.kind === "recall") {
			this.#drawWait(hero, action.time / STONE.time, "#b898f0");
			this.#drawRunes(hero, action.time);
		}
	}

	/** A bar over the character for something that takes a while and can be interrupted. */
	#drawWait(hero: Hero, share: number, color: string): void {
		let context = this.#context;
		context.fillStyle = "#1a1624";
		context.fillRect(snap(hero.x) - 8, snap(hero.y) - 31, 16, 4);
		context.fillStyle = color;
		context.fillRect(snap(hero.x) - 7, snap(hero.y) - 30, snap(14 * Math.min(1, share)), 2);
	}

	/** The light of a return stone: sparks that climb around the character, more as it is about to work. */
	#drawRunes(hero: Hero, time: number): void {
		let context = this.#context;
		let count = 5 + Math.floor((time / STONE.time) * 9);
		for (let spark = 0; spark < count; spark++) {
			let climb = (time * 0.9 + spark * 0.37) % 1;
			let turn = spark * 2.4 + time * 2;
			let x = snap(hero.x + Math.cos(turn) * 10);
			let y = snap(hero.y + Math.sin(turn) * 3 - climb * 26);
			context.globalAlpha = 1 - climb;
			context.fillStyle = spark % 3 === 0 ? "#c8fff0" : "#b898f0";
			context.fillRect(x, y, 1, 2);
		}
		context.globalAlpha = 1;
	}

	/** The line an arrow is about to follow. */
	#drawAim(foe: Foe, aim: { x: number; y: number }, late: boolean): void {
		this.#context.fillStyle = late ? "#ff5040a0" : "#ffd35a50";
		for (let distance = 16; distance < 130; distance += 6) {
			let x = snap(foe.x + aim.x * distance);
			this.#context.fillRect(x, snap(foe.y - 8 + aim.y * distance), 2, 1);
		}
	}
}
