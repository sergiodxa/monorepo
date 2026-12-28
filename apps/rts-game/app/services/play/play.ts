/**
 * A match on the page. It advances the rules at their own pace, draws every frame in between, turns what
 * the player presses into commands and tells the panels when to look again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { TypedEventTarget } from "remix/component";

import type { Spot } from "~/app/services/engine/extensions/build";
import type { Pack } from "~/app/services/engine/pack";
import type { Command, Entity, Happening, PlayerSetup, Text } from "~/app/services/engine/types";
import type { World } from "~/app/services/engine/world";
import type { Words } from "~/resources/locales/en";

import { configFor, lineOf, tilesFor } from "~/app/services/engine/extensions/build";
import { MOVE } from "~/app/services/engine/extensions/move";
import { PRODUCE } from "~/app/services/engine/extensions/produce";
import { isLaid, STRUCTURE } from "~/app/services/engine/extensions/structure";
import { WONDER } from "~/app/services/engine/extensions/wonder";
import { ringOf } from "~/app/services/engine/grid";
import { Match } from "~/app/services/engine/match";
import { ONE, TICKS } from "~/app/services/engine/math";

import type { Place } from "./camera";
import type { Hud } from "./hud";
import type { Hand } from "./scene";

import { Camera } from "./camera";
import { Fog } from "./fog";
import { Ground } from "./ground";
import { hudOf } from "./hud";
import { Minimap, toEngine } from "./minimap";
import { Scene, SIDES } from "./scene";
import { Selection } from "./selection";
import { Sprites } from "./sprites";

/** The side of the person at this page. */
const PLAYER = 1;

/** The milliseconds of a tick. */
const STEP = 1000 / TICKS;

/** The most ticks a frame catches up with; a page that was away goes on from where it was. */
const MOST_STEPS = 12;

/** Milliseconds between two looks of the panels. */
const HUD_EVERY = 100;

/** Milliseconds a notice stays, and between two warnings of an attack. */
const NOTICE_LIFE = 3500;
const WARN_EVERY = 12_000;

/** The paces of a match. */
export const SPEEDS = [1, 2, 4] as const;

/** What a match on the page is made of. */
export interface PlayOptions {
	pack: Pack;
	seed: string;
	/** The side of the map, in tiles. */
	size: number;
	/** The map and the way to play, by their ids in the pack. */
	map: string;
	mode: string;
	/** The person's side first. */
	players: PlayerSetup[];
	isWatching: boolean;
	words: Words;
	say: (text: Text) => string;
}

/** A match being played on the page. It dispatches `change` when the panels have news and
 * `menu` when its menu is asked for. */
export class Play extends TypedEventTarget<{ change: Event; menu: Event }> {
	readonly camera: Camera;
	readonly selection: Selection;
	readonly words: Words;
	readonly pack: Pack;
	hud: Hud;
	notice: string | null = null;
	isPaused = false;
	/** Whether the menu keeps it still, whatever the pause says. */
	isHeld = false;
	speed: (typeof SPEEDS)[number] = 1;
	/** The button waiting for a place on the map: `march`, `unload` or `build:…`. */
	pending: string | null = null;
	/** The page of the panel: the first one, or one of buildings by its place. */
	page: number | "main" = "main";
	box: Hand["box"] = null;
	/** Where the pointer is, or null when it is off the map. */
	pointer: Place | null = null;
	/** Where a line of walls started, while the button is held. */
	#lineFrom: Spot | null = null;
	/** Whether the building in hand is turned, or null while its neighbours decide. */
	#isTurned: boolean | null = null;
	#match: Match;
	#options: PlayOptions;
	#sprites: Sprites;
	#scene: Scene;
	#fog: Fog;
	#minimap: Minimap;
	#owed = 0;
	#last = 0;
	#hudAt = 0;
	#noticeAt = 0;
	#warnedAt = -WARN_EVERY;
	#frame = 0;

	constructor(options: PlayOptions) {
		super();
		let { isWatching, map, mode, pack, players, seed, size, words } = options;
		this.#options = options;
		this.words = words;
		this.pack = pack;
		this.#match = Match.create(pack, { seed, size, players, map, mode });
		let { world } = this.#match;
		this.camera = new Camera(size);
		this.#sprites = new Sprites(pack.data.looks);
		this.#fog = new Fog(world, PLAYER, isWatching);
		this.#scene = new Scene({
			world,
			player: PLAYER,
			camera: this.camera,
			sprites: this.#sprites,
			ground: new Ground(world),
			fog: this.#fog,
			isOpen: isWatching,
		});
		this.selection = new Selection(world, PLAYER, this.camera, this.#scene);
		this.#minimap = new Minimap(world, this.camera, this.#fog, this.#scene);
		this.goHome();
		this.hud = this.#read();
	}

	/** The state of the match. */
	get world(): World {
		return this.#match.world;
	}

	/** Runs on a canvas until the signal is aborted. */
	run(canvas: HTMLCanvasElement, minimap: HTMLCanvasElement, signal: AbortSignal): void {
		let context = canvas.getContext("2d")!;
		let small = minimap.getContext("2d")!;
		let frame = (now: number) => {
			this.#frame = requestAnimationFrame(frame);
			this.#fit(canvas);
			this.#advance(now);
			let density = window.devicePixelRatio;
			context.setTransform(density, 0, 0, density, 0, 0);
			this.#scene.draw(context, this.#hand(), this.#owed / STEP, now);
			void this.#sprites.work(now);
			if (now - this.#hudAt < HUD_EVERY) return;
			this.#hudAt = now;
			this.#foresee();
			this.#minimap.draw(small);
			this.refresh();
		};
		this.#frame = requestAnimationFrame(frame);
		signal.addEventListener("abort", () => cancelAnimationFrame(this.#frame));
	}

	/** Has the panels look again now. */
	refresh(): void {
		this.selection.refresh();
		if (this.selection.ids.size === 0) this.cancel();
		if (performance.now() - this.#noticeAt > NOTICE_LIFE) this.notice = null;
		this.hud = this.#read();
		this.dispatchEvent(new Event("change"));
	}

	/** Gives a command of the person at the page. */
	give(command: Command): void {
		if (!this.#options.isWatching) this.#match.give(PLAYER, command);
	}

	/** Answers a button of the panel. */
	choose(intent: string): void {
		let choice = this.hud.choices.find((one) => one?.intent === intent);
		if (choice === undefined || choice === null) return;
		if (choice.needs !== null) return this.tell(choice.needs);
		let units = [...this.selection.ids];
		let [kind, id] = intent.split(":");
		switch (kind) {
			case "page":
				this.page = Number(id);
				break;
			case "back":
				this.cancel();
				break;
			case "march":
			case "unload":
			case "build":
				this.pending = intent;
				this.#isTurned = null;
				break;
			case "buy":
			case "sell":
				this.#exchange(id!, kind === "buy");
				break;
			case "stop":
			case "remove":
				this.give({ kind, units });
				break;
			case "produce":
				this.#produce(id!);
		}
		this.refresh();
	}

	/** Takes back something that waits in the queue of the building that is picked. */
	cancelAt(index: number): void {
		let [building] = this.selection.ids;
		if (building !== undefined) this.give({ kind: "cancel", building, index });
	}

	/** Goes back one step: the place being chosen, the page of the panel, what is picked, then the menu. */
	back(): void {
		if (this.pending !== null || this.page !== "main") this.cancel();
		else if (this.selection.ids.size > 0) this.selection.ids.clear();
		else this.dispatchEvent(new Event("menu"));
		this.refresh();
	}

	/** Lets go of what waits for a place. */
	cancel(): void {
		this.pending = null;
		this.page = "main";
		this.#lineFrom = null;
		this.#isTurned = null;
	}

	/** Turns the building in hand. */
	turn(): void {
		let spot = this.#hand().placing?.spots[0];
		if (spot !== undefined) this.#isTurned = !(spot.isTurned ?? false);
	}

	/** Lets go of the button: lays the line of walls that was started, if there is one. */
	finishLine(isQueued: boolean): boolean {
		if (this.#lineFrom === null) return false;
		let { spots, type } = this.#hand().placing ?? { spots: [], type: "" };
		let [from, to] = [spots[0], spots.at(-1)];
		this.#lineFrom = null;
		if (from !== undefined && to !== undefined) {
			let { left, top } = from;
			let units = [...this.selection.ids];
			let end = { toLeft: to.left, toTop: to.top };
			this.give({ kind: "build", units, type, left, top, ...end, isQueued });
		}
		if (!isQueued) this.cancel();
		return true;
	}

	/** The left button on the map; on walls it starts a line. It answers whether it was for something that waited for a place. */
	place(isQueued: boolean): boolean {
		if (this.pending === null || this.pointer === null) return false;
		let units = [...this.selection.ids];
		if (this.pending === "march" || this.pending === "unload") {
			this.#send(this.pending, units, this.pointer, isQueued);
		} else {
			let { spots, type } = this.#hand().placing!;
			let config = configFor(this.world, PLAYER, type);
			if (config !== undefined && isLaid(config)) {
				this.#lineFrom = spots[0]!;
				return true;
			}
			this.give({ kind: "build", units, type, isTurned: false, ...spots[0]!, isQueued });
		}
		if (!isQueued) this.cancel();
		return true;
	}

	/** The right button on the map: what each one picked does about that place, or what is there. */
	act(at: Place, isQueued: boolean): void {
		if (this.pending !== null) return this.cancel();
		let entities = this.selection.entities.filter(({ owner }) => owner === PLAYER);
		if (entities.length === 0) return;
		let target = this.selection.under(at.x, at.y);
		let units = entities.filter((entity) => MOVE.id in entity.parts).map(({ id }) => id);
		let place = toEngine(this.camera.toMap(at.x, at.y));
		for (let entity of entities) {
			if (!(PRODUCE.id in entity.parts)) continue;
			let to = target === null ? place : { x: target.x, y: target.y };
			this.give({ kind: "rally", building: entity.id, target: target?.id ?? 0, ...to });
			this.#scene.leave("mark", to);
		}
		if (units.length === 0) return;
		if (target === null || units.includes(target.id)) this.#send("move", units, at, isQueued);
		else {
			this.give({ kind: "target", units, target: target.id, isQueued });
			this.#scene.leave("mark", target);
		}
	}

	/** Looks at a point of the small map, given from 0 to 1. */
	lookAt(point: Place): void {
		let { x, y } = this.#minimap.placeAt(point);
		this.camera.look(x, y);
	}

	/** Sends what is picked to a point of the small map. */
	sendTo(point: Place): void {
		let units = this.selection.entities.filter((one) => MOVE.id in one.parts).map(({ id }) => id);
		let place = toEngine(this.#minimap.placeAt(point));
		let isWaiting = this.pending === "march" || this.pending === "unload";
		this.give({ kind: isWaiting ? this.pending! : "move", units, ...place });
		this.cancel();
	}

	/** Goes to the first building of the player. */
	goHome(): void {
		let own = [...this.world.entities.values()].filter(({ owner }) => owner === PLAYER);
		let home = own.find((entity) => STRUCTURE.id in entity.parts) ?? own[0];
		if (home !== undefined) this.camera.look(home.x / ONE, home.y / ONE);
	}

	/** Picks the next idle worker and looks at it. */
	nextIdle(): void {
		let entity = this.selection.nextIdle();
		if (entity !== null) this.goTo(entity);
		this.refresh();
	}

	/** Looks at something. */
	goTo({ x, y }: Pick<Entity, "x" | "y">): void {
		this.camera.look(x / ONE, y / ONE);
	}

	/** Stops the match, or goes on. */
	togglePause(): void {
		this.isPaused = !this.isPaused;
		this.refresh();
	}

	/** Stops the match, with the map and the panels still at hand. */
	pause(): void {
		this.isPaused = true;
		this.refresh();
	}

	/** Keeps the match still while something is open over it, or lets it go on. */
	hold(isHeld: boolean): void {
		this.isHeld = isHeld;
		this.refresh();
	}

	/** Changes to the next pace. */
	setSpeed(speed: (typeof SPEEDS)[number]): void {
		this.speed = speed;
		this.refresh();
	}

	/** Shows a line over the map for a while. */
	tell(notice: string): void {
		this.notice = notice;
		this.#noticeAt = performance.now();
	}

	/** Makes something in the picked building of its type with the shortest queue. */
	#produce(id: string): void {
		let makers = this.selection.entities
			.filter((entity) => PRODUCE.configOf(this.world, entity)?.includes(id))
			.toSorted((one, two) => {
				return PRODUCE.stateOf(one)!.queue.length - PRODUCE.stateOf(two)!.queue.length;
			});
		if (makers[0] !== undefined) this.give({ kind: "produce", building: makers[0].id, id });
	}

	/** Trades in the market that is picked. */
	#exchange(resource: string, isBuying: boolean): void {
		let [building] = this.selection.ids;
		if (building !== undefined) this.give({ kind: "exchange", building, resource, isBuying });
	}

	#send(kind: "march" | "move" | "unload", units: number[], at: Place, isQueued: boolean): void {
		let place = toEngine(this.camera.toMap(at.x, at.y));
		this.give({ kind, units, ...place, isQueued });
		this.#scene.leave("mark", place);
	}

	#read(): Hud {
		let { isWatching, say, words } = this.#options;
		return hudOf({
			world: this.world,
			player: PLAYER,
			selection: this.selection,
			sprites: this.#sprites,
			page: this.page,
			pending: this.pending,
			isWatching,
			words,
			say,
		});
	}

	/** What the scene shows of the player. */
	#hand(): Hand {
		let { box, pending, pointer, selection } = this;
		let hovered = pointer === null || box !== null ? null : selection.under(pointer.x, pointer.y);
		let placing: Hand["placing"] = null;
		if (pending?.startsWith("build:") && pointer !== null) {
			let type = pending.slice("build:".length);
			placing = { type, spots: this.#spotsAt(type, this.camera.toMap(pointer.x, pointer.y)) };
		}
		return { selected: selection.ids, hovered: hovered?.id ?? 0, placing, box };
	}

	/** Where the building in hand would go with the pointer on a place of the map. */
	#spotsAt(type: string, place: Place): Spot[] {
		if (this.#lineFrom !== null) {
			let end = { left: Math.floor(place.x), top: Math.floor(place.y) };
			return lineOf(this.world, this.#lineFrom, end);
		}
		let inWall = this.#spotInWall(type, place);
		if (inWall !== null) return [inWall];
		let isTurned = this.#isTurned ?? false;
		let { height, width } = tilesFor(this.world, PLAYER, type, { left: 0, top: 0, isTurned });
		let [left, top] = [Math.round(place.x - width / 2), Math.round(place.y - height / 2)];
		return [{ left, top, isTurned }];
	}

	/** The stretch of wall near a place that a gate fits over, whichever way it runs; null for the rest. */
	#spotInWall(type: string, { x, y }: Place): Spot | null {
		let { entities, grid } = this.world;
		let config = configFor(this.world, PLAYER, type);
		if (config === undefined || !config.isGate) return null;
		let isPiece = (tile: number) => {
			let below = entities.get(grid.occupant[tile]!);
			return below?.owner === PLAYER && config.replaces.includes(below.type);
		};
		let turns = this.#isTurned === null ? [false, true] : [this.#isTurned];
		/** The pointer is over the face of a wall, whose foot is a little further down the page. */
		let foot = { x: x + 0.3, y: y + 0.3 };
		let near = [...ringOf(Math.floor(foot.x), Math.floor(foot.y), 1)].toSorted((one, two) => {
			return awayFrom(foot, one) - awayFrom(foot, two);
		});
		for (let [column, row] of [[Math.floor(foot.x), Math.floor(foot.y)] as const, ...near]) {
			for (let isTurned of turns) {
				let size = tilesFor(this.world, PLAYER, type, { left: 0, top: 0, isTurned });
				let left = column - Math.floor(size.width / 2);
				let top = row - Math.floor(size.height / 2);
				let tiles = grid.tilesOf({ ...size, left, top });
				if (tiles.every((tile) => isPiece(tile))) return { left, top, isTurned };
			}
		}
		return null;
	}

	/** Gives the canvas the pixels of the screen. */
	#fit(canvas: HTMLCanvasElement): void {
		let { clientHeight, clientWidth } = canvas;
		let density = window.devicePixelRatio;
		let [width, height] = [Math.round(clientWidth * density), Math.round(clientHeight * density)];
		if (canvas.width !== width || canvas.height !== height)
			Object.assign(canvas, { width, height });
		Object.assign(this.camera, { width: clientWidth, height: clientHeight });
	}

	/** Runs the ticks the time since the last frame asks for. */
	#advance(now: number): void {
		let passed = this.#last === 0 ? 0 : now - this.#last;
		this.#last = now;
		if (!this.isPaused && !this.isHeld) {
			this.#owed = Math.min(this.#owed + passed * this.speed, STEP * MOST_STEPS);
			while (this.#owed >= STEP) {
				this.#owed -= STEP;
				this.#scene.remember();
				this.#match.step();
				for (let happening of this.world.takeHappenings()) this.#show(happening, now);
			}
		}
		this.#fog.update();
	}

	/**
	 * Has the looks of whatever is in a queue painted before it comes out, on every side, since what has
	 * no sheet yet cannot be seen. An improvement asks for what it turns others into.
	 */
	#foresee(): void {
		let { pack, world } = this;
		for (let entity of world.entities.values()) {
			for (let { id } of PRODUCE.stateOf(entity)?.queue ?? []) {
				let next = Object.values(pack.data.technologies[id]?.upgrades ?? { id });
				for (let look of next.flatMap((type) => looksOf(world, entity.owner, type))) {
					this.#sprites.get(look, SIDES[entity.owner]!);
				}
			}
		}
	}

	/** Shows something that happened. */
	#show(happening: Happening, now: number): void {
		let { player, subject, x, y } = happening;
		let { words } = this;
		let isMine = player === PLAYER;
		switch (happening.kind) {
			case "died":
				if (player !== 0) this.#scene.leave("corpse", { x, y }, player, subject);
				break;
			case "blast":
				this.#scene.leave("blast", { x, y });
				break;
			case "struck":
				if (!isMine || this.#options.isWatching || now - this.#warnedAt < WARN_EVERY) break;
				this.#warnedAt = now;
				this.tell(words.attacked);
				break;
			case "completed":
			case "researched":
			case "converted":
				if (isMine) this.tell(`${words[happening.kind]}: ${this.#nameOf(subject)}`);
				else if (this.#isWonder(subject))
					this.tell(`${words.rivalWonder}: ${this.#nameOf(subject)}`);
				break;
			case "refused":
				if (isMine && !this.#options.isWatching) this.tell(this.#refusalOf(happening));
				break;
			case "created":
			case "over":
				break;
		}
	}

	/** Whether a building would win the match for its side by standing. */
	#isWonder(type: string): boolean {
		return WONDER.id in (this.world.players[PLAYER]!.types.get(type)?.capabilities ?? {});
	}

	#refusalOf({ detail, subject }: Happening): string {
		let { refusals } = this.words;
		let words = refusals[subject as keyof Words["refusals"]] ?? subject;
		return detail === undefined ? words : `${words}: ${this.#nameOf(detail)}`;
	}

	/** The name of anything of the pack, by its id. */
	#nameOf(id: string): string {
		let { entities, resources, technologies } = this.pack.data;
		let found = entities[id] ?? technologies[id] ?? resources[id];
		return found === undefined ? id : this.#options.say(found.name);
	}
}

/** How far the middle of a tile is from a place, squared. */
function awayFrom({ x, y }: Place, [column, row]: readonly [number, number]): number {
	return (column + 0.5 - x) ** 2 + (row + 0.5 - y) ** 2;
}

/** Every look a type may take for a side; none when it is no entity, as most technologies. */
function looksOf(world: World, player: number, id: string): string[] {
	let type = world.players[player]!.types.get(id);
	if (type === undefined) return [];
	for (let { id: capability, rules } of world.extensions) {
		if (rules.looks === undefined || !(capability in type.capabilities)) continue;
		return rules.looks(type.capabilities[capability], type.look);
	}
	return [type.look];
}
