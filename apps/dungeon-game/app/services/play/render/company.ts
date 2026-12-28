/**
 * What is drawn over the map for the companions: the words of whoever speaks, and the call for help over
 * somebody on one knee, which waits at the edge of the window while they are out of sight.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe, Vector } from "~/app/services/game/types";
import type { Grid, Palette } from "~/resources/art/sprite";

import { DETAIL, snap } from "~/resources/art/sprite";

import type { Area } from "../bubbles";
import type { Fellow } from "../company-view";

import { headOf } from "../bubbles";
import { barOf } from "../company-hud";
import { fellowsOf, isGone, spotOf } from "../company-view";
import { paint } from "../hud";
import { write } from "../lettering";
import { boxOf, linesOf, placeWords, WORDS } from "../speech";

import type { Brush, Scene } from "./scene";

import { foeNameAreas, shotsOf } from "./foes";
import { signAreas } from "./requests";

/** The colors of the words: their edge, their paper, its shade, the letters, and the name over them. */
const PAPER = {
	edge: "#1a1624",
	paper: "#fff4dc",
	shade: "#d8c4a0",
	ink: "#2a2036",
	name: "#8a4a1c",
} as const;

/** The seconds words take to come up and to go. */
const FADES = { in: 0.12, out: 0.3 } as const;

/** The room a foe takes with the sign over its head, to each side of its feet, in units. */
const FOE = { half: 12, sign: 14 } as const;

/** How far a shot is announced, and how often along it, in units. */
const AIM = { reach: 130, every: 12, half: 4 } as const;

/** The room of the character and of each one beside them that words leave in sight, in units. */
const HERO = { half: 10, tall: 28 } as const;

/** The CSS pixels the buttons on a screen wider than tall take at each side of the window. */
const BUTTONS = { left: 72, right: 190 } as const;

/** The CSS pixels at the foot of the window where the notices and what a button would do are written. */
const FOOT = 132;

/** The strip along the foot of the window that words leave to the notices when they can. */
export function footOf({ size }: Pick<Brush, "size">): Area {
	let { height, pixel, visible } = size;
	return { left: 0, top: height - FOOT / (pixel * DETAIL), right: visible, bottom: height };
}

/** The part of the window no button of the screen is over. */
export function clearOf({ size }: Pick<Brush, "size">, { isTouch }: Pick<Scene, "isTouch">): Area {
	let { height, pixel, visible } = size;
	let hasButtons = isTouch && visible > height;
	let unit = pixel * DETAIL;
	return {
		left: hasButtons ? BUTTONS.left / unit : 0,
		top: 0,
		right: visible - (hasButtons ? BUTTONS.right / unit : 0),
		bottom: height,
	};
}

/** The areas an attack is about to land on, or comes from, where the room is on the screen. */
export function dangersOf({ game }: Pick<Scene, "game">, origin: Vector): Area[] {
	let { bursts = [], foes } = game.room;
	let marks = [...foes.flatMap(({ mind }) => mind?.marks ?? []), ...bursts];
	let around = ({ x, y }: Vector, half: number): Area => ({
		left: origin.x + x - half,
		top: origin.y + y - half,
		right: origin.x + x + half,
		bottom: origin.y + y + half,
	});
	let aimed = (foe: Foe): Area[] => [
		{
			left: origin.x + foe.x - FOE.half,
			top: origin.y + foe.y - headOf(foe.species) - FOE.sign,
			right: origin.x + foe.x + FOE.half,
			bottom: origin.y + foe.y + 2,
		},
		...shotsOf(game, foe).flatMap((way) =>
			Array.from({ length: AIM.reach / AIM.every }, (_, step) => {
				let far = step * AIM.every;
				return around({ x: foe.x + way.x * far, y: foe.y - 8 + way.y * far }, AIM.half);
			}),
		),
	];
	return [
		...marks.map((mark) => around(mark, mark.radius)),
		...foes.filter(({ action }) => action.kind === "windup").flatMap(aimed),
	];
}

/** The names over foes and the signs over people, where the room is on the screen. */
export function labelsOf(
	scene: Pick<Scene, "game" | "time" | "titles">,
	origin: Vector,
	brush: Pick<Brush, "isGiant" | "size">,
): Area[] {
	return [...foeNameAreas(scene, brush), ...signAreas(scene)].map((area) => ({
		left: origin.x + area.left,
		top: origin.y + area.top,
		right: origin.x + area.right,
		bottom: origin.y + area.bottom,
	}));
}

/** The words on the map, which remember their place so they stay still while they can be read. */
export class SpeechBubble {
	/** Whose words are shown, and how far from their first place they went. */
	#last: { key: string; step: Vector } | null = null;

	/** Draws the words of whoever speaks, over everything but the status. */
	draw(brush: Brush, scene: Scene, origin: Vector, panels: ReadonlyArray<Area>): void {
		let { context, size } = brush;
		let { game, spoken } = scene;
		let { now } = game.voices;
		let at = spoken === null || now === null ? null : spotOf(game, spoken.who);
		if (spoken === null || now === null || at === null || game.travel !== null) return;
		let feet = { x: origin.x + at.x, y: origin.y + at.y };
		let screen = clearOf({ size }, scene);
		let isAway =
			isGone(game, spoken.who) ||
			feet.x < screen.left ||
			feet.x > screen.right ||
			feet.y < 0 ||
			feet.y - HERO.tall > screen.bottom;
		let lines = linesOf(spoken.text, Math.min(WORDS.width, size.visible - 24));
		let all = isAway ? [spoken.name, ...lines] : lines;
		let box = boxOf(all);
		let key = `${spoken.who} ${now.turn}`;
		let spot = placeWords(feet, box, {
			screen,
			never: [
				...panels,
				...callsOf({ size }, scene, origin),
				...dangersOf(scene, origin),
				...labelsOf(scene, origin, brush),
			],
			better: [
				footOf({ size }),
				...[game.hero, ...fellowsOf(game)].map(({ x, y }) => ({
					left: origin.x + x - HERO.half,
					top: origin.y + y - HERO.tall,
					right: origin.x + x + HERO.half,
					bottom: origin.y + y + 2,
				})),
			],
			last: this.#last?.key === key ? this.#last.step : null,
		});
		this.#last = spot === null ? null : { key, step: spot.step };
		if (spot === null) return;
		context.save();
		context.globalAlpha = Math.max(
			0,
			Math.min(1, now.time / FADES.in, (now.lasts - now.time) / FADES.out),
		);
		drawPaper(context, spot, box, isAway ? null : feet);
		for (let [index, line] of all.entries()) {
			context.fillStyle = isAway && index === 0 ? PAPER.name : PAPER.ink;
			write(context, line, spot.x + WORDS.pad, spot.y + WORDS.pad + index * WORDS.line + 7);
		}
		context.restore();
	}
}

/** Draws the paper behind some words, with a tail towards whoever is right under it. */
function drawPaper(
	context: CanvasRenderingContext2D,
	{ x, y }: Vector,
	{ height, width }: { width: number; height: number },
	feet: Vector | null,
): void {
	context.fillStyle = PAPER.edge;
	context.fillRect(x + 1, y, width - 2, height);
	context.fillRect(x, y + 1, width, height - 2);
	context.fillStyle = PAPER.paper;
	context.fillRect(x + 1, y + 1, width - 2, height - 2);
	context.fillStyle = PAPER.shade;
	context.fillRect(x + 1, y + height - 2, width - 2, 1);
	if (feet === null || feet.y < y + height) return;
	let middle = snap(Math.min(x + width - 7, Math.max(x + 7, feet.x)));
	for (let row = 0; row < WORDS.tail; row++) {
		let half = WORDS.tail - row;
		context.fillStyle = PAPER.edge;
		context.fillRect(middle - half, y + height - 1 + row, half * 2, 1);
		if (half < 2) continue;
		context.fillStyle = PAPER.paper;
		context.fillRect(middle - half + 1, y + height - 1 + row, half * 2 - 2, 1);
	}
}

/** The sign of a call for help: an open hand. */
const HAND: Grid = [
	"......oooo......",
	"...ooowowoo.....",
	"...owowowowo....",
	"...owowowowo....",
	"...owowowowooo..",
	"...owowowowowo..",
	"...owwwwwwwowo..",
	"...owwwwwwwwwo..",
	"...owwwwwwwwo...",
	"....owwwwwwwo...",
	"....owwwwwwo....",
	".....owwwwwo....",
	".....oooooo.....",
];

/** The colors of the hand. */
const HAND_PAINT: Palette = { o: "#1a1624", w: "#fff6e0" };

/** The sign: its size, how high over the feet it goes, and how far inside the window it waits. */
const SIGN = { width: 14, height: 16, over: 40, edge: 14, top: 46, bottom: 34, bar: 2 } as const;

/** The colors of the sign: its edge, and its two faces while it calls. */
const CALL = { edge: "#1a1624", calm: "#982838", loud: "#e04838", empty: "#332c42" } as const;

/** Where the sign of somebody goes in the window, and which way they are when they are out of it. */
export function signOf({ x, y }: Vector, screen: Area): Vector & { away: Vector | null } {
	let at = { x: x - SIGN.width / 2, y: y - SIGN.over };
	let isIn =
		x >= screen.left && x <= screen.right && y >= SIGN.height && y - SIGN.over / 2 <= screen.bottom;
	let most = {
		x: screen.right - SIGN.edge - SIGN.width,
		y: screen.bottom - (isIn ? SIGN.edge : SIGN.bottom) - SIGN.height,
	};
	let held = {
		x: Math.max(screen.left + SIGN.edge, Math.min(most.x, at.x)),
		y: Math.max(isIn ? 2 : SIGN.top, Math.min(most.y, at.y)),
	};
	if (isIn) return { ...held, away: null };
	let [across, down] = [x - held.x - SIGN.width / 2, y - held.y - SIGN.height / 2];
	let far = Math.max(1, Math.hypot(across, down));
	return { ...held, away: { x: across / far, y: down / far } };
}

/** The room the calls for help take in the window, which words leave in sight. */
export function callsOf(
	{ size }: Pick<Brush, "size">,
	{ game, isTouch }: Pick<Scene, "game" | "isTouch">,
	origin: Vector,
): Area[] {
	let screen = clearOf({ size }, { isTouch });
	return fellowsOf(game).flatMap(({ kneel, x, y }) => {
		if (kneel === null) return [];
		let at = signOf({ x: origin.x + x, y: origin.y + y }, screen);
		return [
			{
				left: at.x - 1,
				top: at.y - 2,
				right: at.x + SIGN.width + 1,
				bottom: at.y + SIGN.height + 2,
			},
		];
	});
}

/** Draws the call for help over everybody on one knee, over the dark. */
export function drawCalls(
	{ context, size }: Brush,
	{ game, isTouch, time }: Scene,
	origin: Vector,
): void {
	let screen = clearOf({ size }, { isTouch });
	for (let fellow of fellowsOf(game)) {
		if (fellow.kneel === null) continue;
		drawCall(context, fellow, {
			at: signOf({ x: origin.x + fellow.x, y: origin.y + fellow.y }, screen),
			time,
		});
	}
}

/** Draws one call: the hand, the bar under it, and a tip towards somebody out of sight. */
function drawCall(
	context: CanvasRenderingContext2D,
	fellow: Fellow,
	{ at, time }: { at: Vector & { away: Vector | null }; time: number },
): void {
	let [x, y] = [snap(at.x), snap(at.y)];
	let { height, width } = SIGN;
	context.fillStyle = CALL.edge;
	context.fillRect(x + 1, y - 1, width - 2, height + 2);
	context.fillRect(x, y, width, height);
	context.fillStyle = Math.sin(time * 7) > 0 ? CALL.loud : CALL.calm;
	context.fillRect(x + 1, y, width - 2, height - 4);
	paint(context, HAND, HAND_PAINT, x + 3, y + 2.5);
	let bar = barOf(fellow);
	context.fillStyle = CALL.empty;
	context.fillRect(x + 1, y + height - 3, width - 2, SIGN.bar);
	context.fillStyle = bar.paint;
	let filled = Math.max(0.5, snap((width - 2) * Math.min(1, bar.share)));
	context.fillRect(x + 1, y + height - 3, filled, SIGN.bar);
	if (at.away === null) return;
	let middle = { x: x + width / 2, y: y + height / 2 };
	context.fillStyle = CALL.loud;
	for (let step = 0; step < 4; step++) {
		let far = 13 + step * 1.5;
		let half = 4 - step;
		let [tipX, tipY] = [middle.x + at.away.x * far, middle.y + at.away.y * far];
		context.fillRect(snap(tipX - half), snap(tipY - half), half * 2, half * 2);
	}
}
