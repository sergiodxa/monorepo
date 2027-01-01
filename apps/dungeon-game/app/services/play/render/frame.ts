/**
 * One frame of the game over the whole window: the size of the canvas, where the room goes in it, and the
 * order of its parts from back to front.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "~/app/services/game/engine";
import type { Room, Vector } from "~/app/services/game/types";

import { placesOf } from "~/app/services/game/belt";
import { TRAVEL_TIME } from "~/app/services/game/engine";
import {
	cornerOf,
	isDen,
	isLair,
	SCREEN,
	sizeOf as extentOf,
	STEPS,
	TILE,
} from "~/app/services/game/floor";
import { lookOf } from "~/app/services/game/neighborhood/town";
import { tiamatIn } from "~/app/services/game/tiamat/tiamat";
import { KEEPER } from "~/resources/art/keeper";
import { DETAIL, snap } from "~/resources/art/sprite";

import type { Fit } from "../fit";
import type { Area, HudLayout } from "../hud-layout";

import { drawBossBar, hasBarNow, queenRoom } from "../boss-bar";
import { companyArea, drawFellows } from "../company-hud";
import { partyOf } from "../company-view";
import { Lean, leanFor } from "../den-view";
import { drawHud } from "../hud";
import { layHud, mapArea, panelsOf } from "../hud-layout";
import { drawCompany, drawMagic } from "../magic-hud";
import { hasSpells, sendsOf } from "../magic-view";
import { middleWithQueen } from "../queen-view";
import { churchMiddleOf, follow, middleOf } from "../view";

import type { Brush, Scene } from "./scene";

import { drawAimed, drawOrders } from "./aim";
import { alliesOf, drawAllySigns, drawDarts } from "./allies/index";
import { drawCalls, SpeechBubble } from "./company";
import { Errands } from "./errands";
import {
	drawField,
	drawInscribed,
	drawPrimed,
	drawPrizeGlint,
	drawRooted,
	drawSights,
	drawWard,
	drawWoven,
	prizeOf,
} from "./favors";
import { drawFinds } from "./finds";
import { drawFoeSigns, drawNotices, foesOf } from "./foes";
import { drawGlow, glowOf } from "./glow";
import { curveOf, Greens, HUD_CURVE } from "./greens";
import { drawBoards, drawGuide } from "./guide";
import { drawHero, drawHeroSigns } from "./hero";
import { drawDark, drawDaylight, drawNight, drawStatueFires } from "./light";
import { drawLightHeads } from "./light-heads";
import { drawCrystals } from "./loot";
import { drawMythicShields } from "./mythic-shields";
import {
	drawFloor,
	drawSmoke,
	drawStreets,
	fixturesOf,
	flamesOf,
	furnitureOf,
	peopleOf,
	standsInView,
} from "./places";
import { drawGathered, drawRequestSigns } from "./requests";
import { drawRetorts } from "./retorts";
import { isApart, isWide, MARGIN } from "./scene";
import { drawFury, drawGuard, drawLost, drawRavens } from "./set-signs";
import { drawArrows, drawEffects } from "./spells";
import { spellsOf } from "./spells";
import { prepareCast } from "./studio";
import { drawTrail, drawTrailGlint } from "./trail";
import { drawVerdicts } from "./verdicts";
import { drawNotes, drawReady, drawWards } from "./workings";
import { isShown, paintAhead } from "./world";

/** How high over the feet the middle of a body is, which a view closer than a room follows. */
const BODY_MIDDLE = 12;

/**
 * The room for the status down the window, which the map of a tall floor needs. While the life of a boss shows at the
 * foot, it takes the whole window.
 */
const HUD_HEIGHT = 120;

/** Draws the game. */
export class Renderer {
	#context: CanvasRenderingContext2D;
	#status: CanvasRenderingContext2D;
	#night = document.createElement("canvas").getContext("2d")!;
	/** Turns the picture into the colors of the first portable consoles, for whoever asks for them. */
	#greens = new Greens();
	/** What the canvas shows from the next frame on. */
	#size: Fit = {
		...SCREEN,
		visible: SCREEN.width,
		pixel: 1,
		hud: { shape: "wide", unit: DETAIL },
	};

	/** How much shows in most places, and in the ones seen from farther away. */
	#fits = { near: this.#size, far: this.#size };

	/** The words of whoever speaks on the map. */
	readonly #speech = new SpeechBubble();

	/** Where the name and the life of a boss were on the last frame, or null while none fights. */
	#foot: Area | null = null;

	/** What the home bar of a phone takes from the foot of the window, in CSS pixels. */
	#home = 0;

	/** How far toward the dragon of a den the view is. */
	readonly #lean = new Lean();

	/** What is made ready for the rooms the character may go to next. */
	readonly #errands = new Errands();

	/** Draws the game on a canvas, and its status on another one over it. */
	constructor(context: CanvasRenderingContext2D, status: CanvasRenderingContext2D) {
		this.#context = context;
		this.#status = status;
		KEEPER.view(context.canvas, () => {
			this.#greens = new Greens();
		});
		for (let { canvas } of [status, this.#night]) KEEPER.view(canvas);
	}

	/** Where the status is for what the belt carries, in its own units. */
	hudOf({ effects, progress: { belt } }: Pick<Game, "effects" | "progress">): HudLayout {
		return layHud(this.#size.hud.shape, this.#across, belt, placesOf(effects), {
			depth: this.#depth,
			unit: this.#size.hud.unit,
			home: this.#home,
		});
	}

	/** How many units the status has across. */
	get #across(): number {
		let { hud, pixel, visible } = this.#size;
		return Math.floor((visible * pixel * DETAIL) / hud.unit + 0.01);
	}

	/** How many units of the status the window has down. */
	get #depth(): number {
		let { height, hud, pixel } = this.#size;
		return (height * pixel * DETAIL) / hud.unit;
	}

	/** How much the name and the life of a boss take at the foot of the window, in CSS pixels. */
	footOf(game: Game): number {
		let area = this.#foot;
		return area === null ? 0 : (this.hudOf(game).foot.bottom - area.top) * this.hudUnit;
	}

	/** The CSS pixels a unit of the status takes. */
	get hudUnit(): number {
		return this.#size.hud.unit;
	}

	/**
	 * Changes how much shows, how much does in the lair of Tiamat, and what the home bar takes, in CSS pixels. It takes
	 * effect with the next frame, so the canvas is never seen empty.
	 */
	resize(fit: Fit, { far = fit, home = 0 }: { far?: Fit; home?: number } = {}): void {
		this.#home = home;
		this.#fits = { near: fit, far };
	}

	/**
	 * How far down the window the character's feet are, from 0 at its top to 1 at its bottom, so a
	 * window over the game can keep out of their way.
	 */
	depthOf(game: Game): number {
		return (this.originOf(game).y + game.hero.y) / this.#size.height;
	}

	/** Gives the canvas its size, which also clears it, and keeps every pixel sharp. */
	#fit(isWhole: boolean): void {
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
		let { style } = this.#status.canvas;
		let { hud } = this.#size;
		let across = this.#across * DETAIL;
		let most = isWhole ? Infinity : HUD_HEIGHT * DETAIL;
		let down = Math.min(most, Math.ceil(this.#depth * DETAIL));
		if (this.#status.canvas.width !== across || this.#status.canvas.height !== down) {
			this.#status.canvas.width = across;
			this.#status.canvas.height = down;
		}
		style.inlineSize = `${(across * hud.unit) / DETAIL}px`;
		style.blockSize = `${(down * hud.unit) / DETAIL}px`;
		this.#status.imageSmoothingEnabled = false;
		style.imageRendering = (hud.unit / DETAIL) * window.devicePixelRatio < 1 ? "auto" : "pixelated";
		let drawn = pixel * window.devicePixelRatio;
		let isUneven = this.#size === this.#fits.far && drawn % 1 !== 0;
		canvas.style.imageRendering = drawn < 1 || isUneven ? "auto" : "pixelated";
		this.#context.imageSmoothingEnabled = false;
	}

	/** Draws a whole frame. */
	draw(scene: Scene): void {
		this.#size = isLair(scene.game.room) ? this.#fits.far : this.#fits.near;
		this.#fit(hasBarNow(scene.game));
		let { artwork, effects, game, time, tricks, warnings } = scene;
		let context = this.#context;
		let isGiant = tricks?.heads === true;
		let brush: Brush = { context, night: this.#night, size: this.#size, isGiant, warnings };
		let { height, visible } = this.#size;
		this.#lean.follow(leanFor(game.room, game.hero, { width: visible, height }), time);
		let origin = this.originOf(game);
		context.save();
		context.scale(DETAIL, DETAIL);
		context.save();
		context.translate(
			snap(Math.sin(time * 90) * effects.shake),
			snap(Math.cos(time * 77) * effects.shake),
		);
		let isReady = isShown(scene);
		paintAhead(artwork, game);
		prepareCast(game, isGiant);
		if (isReady) this.#drawPlace(brush, scene, origin);
		else drawNight(brush);
		context.restore();
		context.restore();
		this.#errands.run(artwork, game);
		this.#drawStatus(scene);
		if (tricks?.greens !== true) return;
		this.#greens.paint(context, curveOf(game, scene.hour));
		this.#greens.paint(this.#status, HUD_CURVE);
	}

	/** Draws the status on its own canvas, whose units have a size of their own. */
	#drawStatus({ artwork, bosses, effects, game, horde, isTouch, signs, time, write }: Scene): void {
		let context = this.#status;
		let layout = this.hudOf(game);
		context.clearRect(0, 0, context.canvas.width, context.canvas.height);
		context.save();
		context.scale(DETAIL, DETAIL);
		drawHud(context, game, effects, { crystal: artwork.crystals[0]!, layout, time, write });
		if (!game.weaponsAway) {
			let full = game.magicStats.mana;
			let sends = isTouch ? [] : sendsOf(game);
			drawMagic(context, game.magic, { full, hasSlots: !isTouch, sends, signs, y: layout.mana });
		}
		let slots = isTouch ? 0 : game.magic.progress.slots.length;
		drawCompany(context, game, { slots, y: layout.mana });
		let fellows = partyOf(game);
		let area = this.#companyArea(game);
		if (area !== null) drawFellows(context, fellows, { area, people: artwork.people, time });
		this.#foot = drawBossBar(context, game, { horde, layout, names: bosses, time });
		context.restore();
	}

	/** What the bars of Tiamat take at the foot of her lair, in units of the game, so nobody stands behind them. */
	get #queenRoom(): number {
		let { hud, pixel } = this.#size;
		let layout = layHud(hud.shape, this.#across);
		return Math.ceil((queenRoom(layout) * hud.unit + this.#home) / (pixel * DETAIL));
	}

	/** Draws the place the character is in, and over its light what has to be read at a glance. */
	#drawPlace(brush: Brush, scene: Scene, origin: Vector): void {
		let { context } = brush;
		let { game } = scene;
		let inTown = game.place === "town";
		let sights = inTown ? [] : drawFloor(brush, scene, origin);
		if (inTown) drawStreets(brush, scene, origin);
		context.save();
		context.translate(origin.x, origin.y);
		this.#drawInside(brush, scene, origin);
		context.restore();
		if (game.place === "floor") drawDark(brush, scene, origin, sights);
		else drawDaylight(brush, scene, origin);
		context.translate(origin.x, origin.y);
		drawBoards(brush, scene, origin);
		drawGlow(brush, scene);
		drawFinds(brush, scene);
		drawTrailGlint(brush, scene);
		drawSights(brush, scene);
		drawPrizeGlint(brush, scene);
		drawAllySigns(brush, scene);
		drawRequestSigns(brush, scene);
		drawGathered(brush, scene);
		drawOrders(brush, scene);
		drawField(brush, scene);
		drawFoeSigns(brush, scene);
		drawInscribed(brush, scene);
		drawPrimed(brush, scene);
		drawReady(brush, scene);
		drawRetorts(brush, scene);
		drawWards(brush, scene);
		drawGuard(brush, scene);
		drawLost(brush, scene);
		drawFury(brush, scene);
		drawRavens(brush, scene);
		drawLightHeads(brush, scene);
		drawMythicShields(brush, scene);
		drawNotes(brush, scene);
		drawRooted(brush, scene);
		drawWoven(brush, scene);
		drawAimed(brush, scene);
		drawHeroSigns(brush, scene);
		context.translate(-origin.x, -origin.y);
		drawGuide(brush, scene, origin);
		drawVerdicts(brush, scene, origin);
		let panels = this.#panelsOf(scene);
		drawNotices(brush, scene, origin, panels);
		drawCalls(brush, scene, origin);
		let map = mapArea(game, this.hudOf(game));
		let covers = map === null ? panels : [...panels, this.#inGame(map)];
		this.#speech.draw(brush, scene, origin, covers);
	}

	/**
	 * Where the current room goes: the middle of the window, or on its way there between two rooms. A
	 * place larger than the window moves under the character until the view reaches its edge.
	 */
	originOf({ building, hero, place: where, room, rooms, travel }: Game): Vector {
		let { height, visible } = this.#size;
		let { columns, rows } = extentOf(room);
		let whole = { width: columns * TILE, height: rows * TILE };
		if (where === "town" || isApart(room)) {
			let middle =
				building === "church" ? churchMiddleOf(hero.y) : middleOf(hero.y, whole.height, height);
			let at = { x: hero.x, y: middle };
			let queen = tiamatIn(room);
			let free = height - (isLair(room) ? this.#queenRoom : 0);
			if (queen !== null) {
				at = middleWithQueen(queen, {
					hero,
					middle: at,
					view: { width: visible, height: free },
				});
			}
			return { x: follow(at.x, visible, whole.width), y: follow(at.y, free, whole.height) };
		}
		let middle = this.#restIn(room, hero);
		if (travel === null) return middle;
		let share = travel.time / TRAVEL_TIME;
		let left = 1 - share * share * (3 - 2 * share);
		let before = rooms[travel.from];
		if (before !== undefined && (isWide(room) || isWide(before))) {
			let [from, to] = [cornerOf(rooms, before), cornerOf(rooms, room)];
			let apart = { x: to.x - from.x, y: to.y - from.y };
			let start = this.#restIn(before, { x: hero.x + apart.x, y: hero.y + apart.y });
			return {
				x: middle.x + snap((start.x + apart.x - middle.x) * left),
				y: middle.y + snap((start.y + apart.y - middle.y) * left),
			};
		}
		let { x, y } = STEPS[travel.side];
		return {
			x: middle.x + snap(x * Math.min(visible, SCREEN.width) * left),
			y: middle.y + snap(y * Math.min(height, SCREEN.height) * left),
		};
	}

	/** Where a room of a floor goes once the view has settled on somebody in it, and on its dragon in a den. */
	#restIn(room: Room, hero: Vector): Vector {
		let lean = isDen(room) ? this.#lean.at : { x: 0, y: 0 };
		let { x, y } = { x: hero.x + lean.x, y: hero.y + lean.y };
		let { height, visible, width } = this.#size;
		let { columns, rows } = extentOf(room);
		let whole = { width: columns * TILE, height: rows * TILE };
		return {
			x:
				visible < whole.width
					? follow(x, visible, whole.width)
					: Math.floor((width - whole.width) / 2),
			y:
				height < whole.height
					? follow(y - BODY_MIDDLE, height, whole.height)
					: Math.floor((height - whole.height) / 2),
		};
	}

	/** Where the faces of whoever goes with the character are, or null while they are alone. */
	#companyArea(game: Game): Area | null {
		let hasMagic = hasSpells(game.progress.magic) && !game.weaponsAway;
		return companyArea(partyOf(game).length, this.hudOf(game), hasMagic);
	}

	/** The parts of the window the status takes, in units of the game. */
	#panelsOf({ game }: Scene): Area[] {
		let layout = this.hudOf(game);
		let extra = [this.#foot, this.#companyArea(game)].filter((area) => area !== null);
		return [...panelsOf(game, layout), ...extra].map((area) => this.#inGame(area));
	}

	/** An area of the status in units of the game. */
	#inGame({ bottom, left, right, top }: Area): Area {
		let { hud, pixel } = this.#size;
		let share = hud.unit / (pixel * DETAIL);
		return {
			left: left * share,
			top: top * share,
			right: right * share,
			bottom: bottom * share,
		};
	}

	/** Draws what is in the room, the furthest up first so nearer things cover it. */
	#drawInside(brush: Brush, scene: Scene, origin: Vector): void {
		let { artwork, game, time } = scene;
		let inTown = game.place === "town";
		let standing = furnitureOf(brush, scene);
		if (inTown || game.place === "floor") standing.push(...standsInView(brush, scene, origin));
		if (inTown) standing.push(...flamesOf(brush, scene));
		standing.push(...peopleOf(brush, scene), ...fixturesOf(brush, scene));
		drawTrail(brush, scene);
		drawWard(brush, scene);
		drawCrystals(brush, scene);
		standing.push(...foesOf(brush, scene), ...spellsOf(brush, scene), ...prizeOf(brush, scene));
		standing.push(...glowOf(brush, scene), ...alliesOf(brush, scene));
		standing.push({ y: game.hero.y, draw: () => drawHero(brush, scene) });
		for (let { draw } of standing.sort((a, b) => a.y - b.y)) draw();
		if (inTown) drawSmoke(brush, artwork.town(lookOf(game)), time);
		drawStatueFires(brush, scene);
		drawArrows(brush, scene);
		drawDarts(brush, scene);
		drawEffects(brush, scene);
	}
}
