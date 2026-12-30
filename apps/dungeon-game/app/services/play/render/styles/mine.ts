/**
 * The rails of the mine in a room: the cart that runs over them, the lights that go along the rail before it
 * comes, and its bell.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Rails } from "~/app/services/game/styles/mine/rails";
import type { Vector } from "~/app/services/game/types";

import { TILE } from "~/app/services/game/floor";
import { cartAt, pointOf } from "~/app/services/game/styles/mine/rails";
import { snap } from "~/resources/art/sprite";

import { nearness } from "../../event-sounds";
import { drawEffectAt } from "../studio";
import { warningPaint } from "../warning-paint";

import type { StyleStage } from "./stage";

import { cornerOf } from "./draw";

/** How many times the bell rings before the cart, and how far apart the lights of the rail are, in pixels. */
const WARNING = { rings: 3, gap: 16, paint: "#ffc050", late: "#ff6048" } as const;

/** The point of the rails closest to somebody. */
function closest(rails: Rails, { x, y }: Vector): Vector {
	let far = rails.along === "x" ? x : y;
	return pointOf(rails, Math.min((rails.to + 1) * TILE, Math.max(rails.from * TILE, far)));
}

/** Where the cart comes from, by the way it goes. */
function mouthOf(rails: Rails, way: 1 | -1): Vector {
	return pointOf(rails, way === 1 ? rails.from * TILE : (rails.to + 1) * TILE);
}

/** The detail in a room. */
export const MINE_STAGE: StyleStage<Rails> = {
	sounds: ["mine-bell", "mine-cart"],
	/** Lays the rails and the mouths at their ends. */
	ground(_brush, { laid: { along, from, line, to }, put }) {
		for (let tile = from; tile <= to; tile++)
			put(`rail-${along}`, along === "x" ? cornerOf(tile, line) : cornerOf(line, tile));
		if (along === "x") {
			put("rail-mouth-left", cornerOf(from - 1, line));
			put("rail-mouth-right", cornerOf(to + 1, line));
			return;
		}
		put("rail-mouth-up-upper", cornerOf(line, from - 2));
		put("rail-mouth-up-lower", cornerOf(line, from - 1));
	},
	/** The cart, only over the floor and as deep in its mouths as they show. */
	standing(brush, { clock, laid }) {
		let cart = cartAt(laid, clock);
		if (cart.kind !== "running") return [];
		let { at } = cart;
		let { context } = brush;
		let draw = () => {
			context.save();
			context.beginPath();
			let [start, end] = [laid.from * TILE - 12, (laid.to + 1) * TILE + 12];
			if (laid.along === "x") context.rect(start, at.y - 60, end - start, 120);
			else context.rect(at.x - 40, start - 12, 80, end - start);
			context.clip();
			drawEffectAt(brush, `mine/cart-${laid.along}`, at, { time: clock });
			context.restore();
		};
		return [{ y: at.y + 1, draw }];
	},
	/** Lights that run along the rail toward the other end, faster and redder as the cart comes. */
	signs({ context, warnings }, { clock, laid }) {
		let cart = cartAt(laid, clock);
		if (cart.kind !== "coming") return;
		let { share, way } = cart;
		let length = (laid.to + 1 - laid.from) * TILE;
		context.save();
		let isLate = share > 0.62;
		context.fillStyle = warningPaint(warnings, isLate ? WARNING.late : WARNING.paint, isLate);
		for (let light = 0; light * WARNING.gap < length; light++) {
			let run = (light * WARNING.gap + clock * 70) % length;
			let at = pointOf(laid, laid.from * TILE + (way === 1 ? run : length - run));
			let shake = Math.floor(clock * 30 + light) % 2;
			context.globalAlpha = 0.45 + share * 0.5;
			for (let side of [-4, 4]) {
				let [x, y] = laid.along === "x" ? [at.x - 4, at.y - 1 + side] : [at.x - 1 + side, at.y - 4];
				let [wide, tall] = laid.along === "x" ? [8, 2] : [2, 8];
				let lift = laid.along === "x" ? { x: 0, y: shake } : { x: shake, y: 0 };
				context.fillRect(snap(x) + lift.x, snap(y) + lift.y, wide, tall);
			}
		}
		context.restore();
	},
	/** The fire at the front of the cart, seen first in the mouth it will come out of. */
	lights({ clock, laid }) {
		let cart = cartAt(laid, clock);
		if (cart.kind === "away") return [];
		let at = cart.kind === "running" ? cart.at : mouthOf(laid, cart.way);
		let size = cart.kind === "running" ? 0.28 : 0.1 + cart.share * 0.2;
		return [{ glow: "fire", x: at.x, y: at.y - 8, size }];
	},
	/** The bell, once for each part of the warning, and the wheels as the cart comes in. */
	hear({ hero }, { from, laid, to }) {
		let volume = nearness(hero, closest(laid, hero));
		let [before, now] = [cartAt(laid, from), cartAt(laid, to)];
		if (now.kind === "running" && before.kind !== "running") return [["mine-cart", 0.7 * volume]];
		if (now.kind !== "coming") return [];
		let rung = before.kind === "coming" ? Math.floor(before.share * WARNING.rings) : -1;
		return Math.floor(now.share * WARNING.rings) > rung ? [["mine-bell", 0.5 * volume]] : [];
	},
};
