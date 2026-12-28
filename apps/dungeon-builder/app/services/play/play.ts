/**
 * A game being played on the page. It plays the steps the clock asks for, draws every frame, turns what the
 * player does into orders and tells the panels when to look again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { TypedEventTarget } from "remix/component";

import type { FavoriteMonsters } from "~/app/models/favorite-monsters";
import type { Simulation } from "~/app/services/game/simulation";
import type { Floor, Order, Point, Refusal, World } from "~/app/services/game/types";
import type { Art } from "~/resources/art/types";
import type { Words } from "~/resources/locales/en";

import { floorAt } from "~/app/services/game/types";

import type { HintId } from "./assistant";
import type { Region, View } from "./camera";
import type { Pace } from "./clock";
import type { Hand, Refused } from "./scene";
import type { Card, Selected } from "./selection";
import type { Category, Plan, ToolId } from "./tools";

import { Assistant, hintOf, middleOf } from "./assistant";
import { Camera } from "./camera";
import { Clock } from "./clock";
import { Effects } from "./effects";
import { busiestFloor, FloorWorld } from "./floors";
import { centerOf, toFloor, toPixels } from "./iso";
import { REFUSED_FOR, Scene } from "./scene";
import { cardOf, isSame, targetAt } from "./selection";
import { DONE, isLine, lineOf, orderOf, planOf } from "./tools";

/** Milliseconds between two looks of the panels. */
const PANELS_EVERY = 120;

/** How much of the way the view goes in each sixtieth of a second when it moves by itself. */
const GLIDE = 0.09;

/** Pixels of the page an art pixel covers, at least, while the view follows a group. */
const FOLLOWED_AT = 2;

/** Art pixels the arch of the entrance and the crystal of the core take around the middle of their tiles. */
const AROUND = { left: 34, top: 66, right: 30, bottom: 18 } as const;

/** Pixels of the page the list of floors covers at the left, with its margin. */
const COVERED = 80;

/** How many floors stay drawn, since each takes a good deal of memory. */
const DRAWN = 2;

/** Share of the page at each side where a place counts as hard to see, since the panels are there. */
const EDGE = 0.15;

/** What a game on the page is made of. */
export interface PlayOptions {
	simulation: Simulation;
	art: Art;
	words: Words;
	/** The monsters the player keeps on the bar, whatever the dungeon. */
	favorites: FavoriteMonsters;
	/** Where a saved game was left; a new one begins looking at the entrance and the core. */
	left?: { floor: number; view: View; played: number; told: readonly string[] };
}

/** A game on the page. It dispatches `change` when the panels have news. */
export class Play extends TypedEventTarget<{ change: Event }> {
	readonly words: Words;
	readonly art: Art;
	readonly simulation: Simulation;
	readonly favorites: FavoriteMonsters;
	/** The floor in view, as its place in `world.floors`. */
	floor: number;
	readonly clock = new Clock();
	readonly assistant: Assistant;
	tool: ToolId | null = null;
	/** The row of options that is open over the bar. */
	row: Category | null = null;
	selected: Selected | null = null;
	/** The group the view goes after, or null. */
	followed: string | null = null;
	/** Where the pointer is, in screen pixels, or null when it is off the dungeon. */
	pointer: Point | null = null;
	/** The pointer is a finger, which hides what is under it. */
	isFinger = false;
	/** Something happened since the last save. A dungeon nobody has built in has nothing to lose. */
	hasNews = false;
	#isBuilt: boolean;
	/** What each floor was last seen like, by its place; the ones never seen begin with their way whole. */
	#cameras = new Map<number, Camera>();
	/** The drawings of the last floors seen, the newest at the end. */
	#scenes = new Map<number, Scene>();
	#canvas: HTMLCanvasElement | null = null;
	/** The tile a line began at, while it is being dragged. */
	#lineFrom: Point | null = null;
	#goal: Point | null = null;
	#effects = new Effects();
	#panelsAt = -Infinity;
	#last = 0;
	#plan: { key: string; plan: Plan } | null = null;
	/** The last thing the player asked for and could not have. */
	#refused: Refused | null = null;
	/** The count of the nest that is selected at the last step, and whether it stood still then. */
	#brood: { of: Selected; next: number; isStalled: boolean } | null = null;
	#motion = matchMedia("(prefers-reduced-motion: reduce)");

	constructor({ art, favorites, left, simulation, words }: PlayOptions) {
		super();
		this.words = words;
		this.art = art;
		this.simulation = simulation;
		this.favorites = favorites;
		this.#isBuilt = left !== undefined;
		this.clock.played = left?.played ?? 0;
		let { world } = simulation;
		this.floor = this.#clamp(left?.floor ?? 0);
		if (left !== undefined) {
			let camera = new Camera(world.width, this.#here.size);
			camera.left = left.view;
			this.#cameras.set(this.floor, camera);
		}
		this.assistant = new Assistant(world, words, left?.told);
	}

	get world(): World {
		return this.simulation.world;
	}

	/** What the page shows of the floor in view. */
	get camera(): Camera {
		let camera = this.#cameras.get(this.floor);
		if (camera === undefined) {
			camera = new Camera(this.world.width, this.#here.size);
			this.#cameras.set(this.floor, camera);
		}
		return camera;
	}

	get #here(): Floor {
		return this.world.floors[this.floor]!;
	}

	/** The drawing of the floor in view. */
	get #scene(): Scene {
		let scene = this.#scenes.get(this.floor);
		if (scene === undefined) {
			let floor = new FloorWorld(this.world, this.floor);
			scene = new Scene(floor, this.art, this.camera, this.#effects);
		}
		this.#scenes.delete(this.floor);
		this.#scenes.set(this.floor, scene);
		let [oldest] = this.#scenes.keys();
		if (this.#scenes.size > DRAWN && oldest !== undefined) this.#scenes.delete(oldest);
		return scene;
	}

	/** The advice for now. */
	get hint(): HintId | null {
		return hintOf(this.world);
	}

	/** The panel of what is selected. */
	get card(): Card | null {
		let { selected, simulation, words } = this;
		if (selected === null) return null;
		let isStalled = this.#brood?.of === selected && this.#brood.isStalled;
		return cardOf(simulation, selected, words, isStalled);
	}

	/** The éter on its way to the core. */
	get arriving(): { souls: number; ether: number } {
		let { animas } = this.world;
		let ether = animas.reduce((total, anima) => total + anima.ether, 0);
		return { souls: animas.length, ether: Math.round(ether) };
	}

	/** Runs on a canvas until the signal is aborted. */
	run(canvas: HTMLCanvasElement, signal: AbortSignal): void {
		let context = canvas.getContext("2d", { alpha: false })!;
		let request = 0;
		this.#canvas = canvas;
		let frame = (now: number) => {
			request = requestAnimationFrame(frame);
			this.#fit();
			let { core } = this.world;
			this.clock.advance(now, () => {
				this.simulation.step();
				this.hasNews = this.#isBuilt;
				this.#watchBrood();
				for (let event of this.simulation.takeEvents()) {
					this.#effects.show(event, centerOf(core), now);
					this.assistant.hear(event);
				}
			});
			this.#effects.tidy(now);
			this.#moveView(now);
			this.#draw(context, now);
			if (now - this.#panelsAt < PANELS_EVERY) return;
			this.#panelsAt = now;
			this.assistant.tidy();
			this.refresh();
		};
		request = requestAnimationFrame(frame);
		signal.addEventListener("abort", () => cancelAnimationFrame(request));
	}

	/** Has the panels look again now. */
	refresh(): void {
		if (this.selected !== null && this.card === null) this.selected = null;
		this.dispatchEvent(new Event("change"));
	}

	/** Takes a tool, or drops it when it is already in the hand. */
	hold(tool: ToolId | null): void {
		this.tool = this.tool === tool ? null : tool;
		this.#lineFrom = null;
		if (this.tool !== null) this.selected = null;
		this.refresh();
	}

	/** Takes a tool chosen from a row, which stays in the hand when it was already there. */
	take(tool: ToolId): void {
		if (this.tool !== tool) this.hold(tool);
	}

	/** Notes that a row opened, or that this one closed. */
	turnRow(category: Category, isOpen: boolean): void {
		if (isOpen) this.row = category;
		else if (this.row === category) this.row = null;
		this.refresh();
	}

	/** Goes back one step: the line, the tool, then what is selected. Answers whether there was one. */
	back(): boolean {
		if (this.#lineFrom === null && this.tool === null && this.selected === null) return false;
		if (this.#lineFrom !== null) this.#lineFrom = null;
		else if (this.tool === null) this.selected = null;
		else this.tool = null;
		this.refresh();
		return true;
	}

	/** The pointer went down on the dungeon with a tool in the hand. */
	press(): void {
		if (this.tool === null || this.pointer === null) return;
		this.#lineFrom = this.#tileAt(this.pointer);
	}

	/** The pointer went up: does what the plan showed. */
	release(): void {
		let { pointer } = this;
		let plan = this.#planNow();
		this.#lineFrom = null;
		this.#refused = null;
		if (plan === null || pointer === null) return;
		for (let { isDone, refusal, x, y } of plan.tiles) {
			if (isDone) continue;
			let reason = refusal ?? this.give(orderOf(plan.tool, { x, y }));
			if (reason === null) continue;
			this.#refuse(reason, { x, y }, pointer);
			break;
		}
		this.refresh();
	}

	/** Forgets the line being dragged. */
	drop(): void {
		this.#lineFrom = null;
	}

	/** Selects what is under a place of the page, or nothing. */
	select(at: Point): void {
		this.selected = targetAt(this.#scene.targets, this.camera.toArt(at));
		this.refresh();
	}

	/** Gives an order, and answers why it could not be followed. */
	give(order: Order): Refusal | null {
		let refusal = this.simulation.order(order);
		this.#plan = null;
		if (refusal === null) this.hasNews = this.#isBuilt = true;
		return refusal;
	}

	/** Looks at another floor by hand, as it was last seen; past the first or the last, nothing changes. */
	show(floor: number): void {
		if (floor !== this.#clamp(floor) || floor === this.floor) return;
		this.followed = null;
		this.selected = null;
		this.#turnTo(floor);
		this.refresh();
	}

	/** Digs a new floor under the last one and goes there, or answers why it cannot be. */
	deepen(): Refusal | null {
		let refusal = this.give({ do: "deepen" });
		if (refusal === null) this.show(this.world.floors.length - 1);
		this.refresh();
		return refusal;
	}

	/** Takes the view to a place of the dungeon, whichever its floor. */
	goTo(at: Point): void {
		let floor = floorAt(this.world, at);
		let isAway = floor !== this.floor;
		this.show(floor);
		this.followed = null;
		let place = this.#pixelsOf(at);
		if (isAway && isWellInside(place, this.camera.region)) return;
		if (isAway || this.#motion.matches) this.camera.look(place);
		else this.#goal = place;
	}

	/** Moves the view by hand, which ends whatever it was going after. */
	pan(x: number, y: number): void {
		this.followed = null;
		this.#goal = null;
		this.camera.pan(x, y);
	}

	/** Goes after the last group that came in, close enough to see them, or stops. */
	toggleFollow(): void {
		let { followed, world } = this;
		this.followed = followed === null ? (world.adventurers.at(-1)?.group ?? null) : null;
		this.#goal = null;
		let floor = busiestFloor(world, this.#followedOnes());
		if (floor !== null) {
			this.selected = floor === this.floor ? this.selected : null;
			this.#turnTo(floor);
			this.#comeClose();
		}
		this.refresh();
	}

	/** Makes sure that whoever is followed is large enough to be told apart. */
	#comeClose(): void {
		let middle = { x: this.camera.width / 2, y: this.camera.height / 2 };
		let closer = Math.round(FOLLOWED_AT * this.camera.density) - this.camera.scale;
		if (closer > 0) this.camera.zoom(closer, middle);
	}

	#followedOnes(): Point[] {
		return this.world.adventurers.filter(({ group }) => group === this.followed);
	}

	/** Puts another floor on the page, and leaves on the one before whatever was being done there. */
	#turnTo(floor: number): void {
		if (floor === this.floor) return;
		this.floor = floor;
		this.#lineFrom = null;
		this.#goal = null;
		this.#refused = null;
		this.#plan = null;
		this.#fit();
	}

	#clamp(floor: number): number {
		return Math.max(0, Math.min(this.world.floors.length - 1, Math.floor(floor)));
	}

	/** Where a place of the dungeon is in the drawing of its floor. */
	#pixelsOf(at: Point): Point {
		return toPixels({ x: at.x, y: at.y - this.#here.top });
	}

	/** Stops the time, or lets it go on. */
	togglePause(): void {
		this.clock.isPaused = !this.clock.isPaused;
		this.refresh();
	}

	/** Goes on at a pace. */
	setPace(pace: Pace): void {
		this.clock.pace = pace;
		this.clock.isPaused = false;
		this.refresh();
	}

	/** Sees whether the nest that is selected goes on with its count, which adventurers near it stop. */
	#watchBrood(): void {
		let { selected, world } = this;
		let before = this.#brood;
		this.#brood = null;
		if (selected?.kind !== "piece") return;
		let next = world.tiles[selected.y * world.width + selected.x]?.piece?.brood?.next ?? null;
		if (next === null) return;
		this.#brood = {
			of: selected,
			next,
			isStalled: before?.of === selected && before.next === next,
		};
	}

	/** Marks a tile and says why nothing could be done there. */
	#refuse(reason: Refusal, tile: Point, at: Point): void {
		this.#refused = { text: this.words.refusals[reason], tile, at, born: this.#last };
	}

	/** Gives the canvas the pixels of the screen. */
	#fit(): void {
		let canvas = this.#canvas;
		if (canvas === null) return;
		let density = window.devicePixelRatio;
		let width = Math.max(1, Math.round(canvas.clientWidth * density));
		let height = Math.max(1, Math.round(canvas.clientHeight * density));
		if (canvas.width !== width || canvas.height !== height) {
			Object.assign(canvas, { width, height });
		}
		let { camera } = this;
		camera.resize(width, height, density);
		if (camera.isPlaced) return;
		if (camera.left !== null) return camera.restore(camera.left);
		let arrival = this.#pixelsOf(centerOf(this.#here.arrival));
		let exit = this.#pixelsOf(centerOf(this.#here.exit));
		let frame = {
			left: Math.min(arrival.x, exit.x) - AROUND.left,
			top: Math.min(arrival.y, exit.y) - AROUND.top,
			right: Math.max(arrival.x, exit.x) + AROUND.right,
			bottom: Math.max(arrival.y, exit.y) + AROUND.bottom,
		};
		camera.frame(frame, COVERED);
	}

	/** Moves the view toward its goal, or after the group it follows. */
	#moveView(now: number): void {
		let share = 1 - (1 - GLIDE) ** Math.min(6, (now - this.#last) / (1000 / 60));
		this.#last = now;
		if (this.followed !== null) {
			let members = this.#followedOnes();
			let floor = busiestFloor(this.world, members);
			if (floor === null) {
				this.followed = null;
				return;
			}
			let isAway = floor !== this.floor;
			if (isAway) {
				this.#turnTo(floor);
				this.#comeClose();
			}
			let middle = middleOf(members.filter((one) => floorAt(this.world, one) === floor))!;
			let isAtOnce = isAway || this.#motion.matches;
			this.camera.glide(this.#pixelsOf(middle), isAtOnce ? 1 : share);
			return;
		}
		if (this.#goal === null) return;
		this.camera.glide(this.#goal, share);
		let left = Math.hypot(this.#goal.x - this.camera.x, this.#goal.y - this.camera.y);
		if (left < 1) this.#goal = null;
	}

	#draw(context: CanvasRenderingContext2D, now: number): void {
		let { pointer, selected } = this;
		let plan = this.#planNow();
		let refused = this.#refused;
		if (refused !== null && now - refused.born > REFUSED_FOR) refused = this.#refused = null;
		let hovered: Selected | null = null;
		if (this.tool === null && pointer !== null) {
			hovered = targetAt(this.#scene.targets, this.camera.toArt(pointer));
			if (isSame(hovered, selected)) hovered = null;
		}
		this.#scene.draw(
			context,
			{
				selected,
				hovered,
				plan,
				label: plan === null ? null : this.#labelOf(plan),
				pointer,
				isFinger: this.isFinger,
				refused,
				isDigging: this.tool === "dig",
				isStill: this.#motion.matches,
			},
			now,
		);
	}

	/** What the pointer says of a plan, or null when the drawing already tells it. */
	#labelOf({ cost, refusal, tiles, tool }: Plan): Hand["label"] {
		let { refusals, ether } = this.words;
		if (refusal === null) {
			if (tiles.length < 2 || cost === 0) return null;
			return { text: `${cost} ${ether.toLowerCase()}`, isBad: false };
		}
		return refusal === DONE[tool] ? null : { text: refusals[refusal], isBad: true };
	}

	/** What the tool would do where the pointer is, worked out again when something changed. */
	#planNow(): Plan | null {
		let { pointer, tool, world } = this;
		if (tool === null || pointer === null) return null;
		let { size, top } = this.#here;
		let to = this.#tileAt(pointer);
		let from = this.#lineFrom ?? to;
		let isInside = to.x >= 0 && to.y >= top && to.x < world.width && to.y < top + size;
		if (!isInside && this.#lineFrom === null) return null;
		let key = [tool, from.x, from.y, to.x, to.y, Math.floor(world.ether), world.step >> 4].join();
		if (this.#plan?.key === key) return this.#plan.plan;
		let plan = planOf(this.simulation, tool, isLine(tool) ? lineOf(from, to) : [to]);
		this.#plan = { key, plan };
		return plan;
	}

	/** The tile of the dungeon the pointer means. With the walls cut to dig, the top of a block counts as its tile. */
	#tileAt(at: Point): Point {
		let { ground } = this.#scene;
		let { heights } = ground;
		let { width } = this.world;
		let { top } = this.#here;
		let art = this.camera.toArt(at);
		if (this.tool === "dig") {
			for (let height of ["low", "buried"] as const) {
				let rise = ground.riseOf(height);
				let place = toFloor({ x: art.x, y: art.y + rise });
				let tile = { x: Math.floor(place.x), y: Math.floor(place.y) };
				let isInRow = tile.x >= 0 && tile.x < width;
				if (isInRow && heights[tile.y * width + tile.x] === height) {
					return { x: tile.x, y: tile.y + top };
				}
			}
		}
		let place = toFloor(art);
		return { x: Math.floor(place.x), y: Math.floor(place.y) + top };
	}
}

/** Whether a place is on the page and away from its sides, so the view can stay as the player left it. */
function isWellInside({ x, y }: Point, { bottom, left, right, top }: Region): boolean {
	let [across, down] = [(right - left) * EDGE, (bottom - top) * EDGE];
	return x >= left + across && x <= right - across && y >= top + down && y <= bottom - down;
}
