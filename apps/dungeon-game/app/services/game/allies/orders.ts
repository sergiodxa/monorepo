/**
 * The orders of the character to their allies. While an ally stands and there is a foe to send it at, the
 * button of its spell sends it: a tap at the foe ahead or the nearest one, and holding it aims. An order
 * costs nothing and leaves the character free, so it goes along with walking, fighting or casting.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { PointerInput } from "../magic/aim";
import type { Foe, Vector } from "../types";

import { directionTo, facingOf } from "../combat";
import { isAwake, isBeaten, isUnseen } from "../foes/state";
import { isLeftToHero } from "../growth/missions";
import { aimAt, Pointer, pointAhead } from "../magic/aim";
import { isInSight } from "../world/geometry";

import type { AllyKind } from "./kinds/index";
import type { Ally } from "./state";

import { ORDERS } from "./balance";
import { calledBy } from "./kinds/index";

/** What the player does in a step, as the orders read it. */
export interface OrdersInput extends PointerInput {
	/** Whether each spell's button is held, in the order of the slots. */
	spells: ReadonlyArray<boolean>;
	/** Where the character looks. */
	front: Vector;
}

/** Where an ally would be sent if the button were let go now, for the page to draw. */
export interface AimedOrder {
	ally: AllyKind;
	direction: Vector;
	/** The foe it would go for, or null when it would go to the spot. */
	foe: Foe | null;
	spot: Vector;
}

/** An order from the press of its button until it is let go. */
interface OrderInHand {
	ally: AllyKind;
	pointer: Pointer;
}

/**
 * Whether an ally can be sent at a foe: one in the open that fights, or that the character or the ally has
 * in sight. The foes a mission leaves to the character stay theirs.
 */
function canGoFor(game: Game, ally: Ally, foe: Foe): boolean {
	if (isBeaten(foe) || isUnseen(foe) || foe.isDummy === true || isLeftToHero(game, foe))
		return false;
	if (isAwake(foe)) return true;
	if (foe.action.kind !== "idle") return false;
	return isInSight(game.room, game.hero, foe) || isInSight(game.room, ally, foe);
}

/**
 * The ally the button of a slot would send now, or null while it casts. One about to fall is called again
 * instead when its spell is ready, so a hurt ally can be renewed in the middle of a fight, and one that only
 * stands where it rose always is.
 */
export function allyToSend(game: Game, slot: number): Ally | null {
	if (game.allies.length === 0) return null;
	let status = game.magic.status(slot);
	let kind = status === null ? null : calledBy(status.known.spell);
	let ally = game.allies.find((one): one is Ally => one.kind === kind);
	if (status === null || ally === undefined || ally.form.isStill === true) return null;
	if (ally.life < ORDERS.renews && status.affordable && status.cooling === 0) return null;
	return game.room.foes.some((foe) => canGoFor(game, ally, foe)) ? ally : null;
}

/** The nearest foe to the character an ally can go for, with the ones in sight before the rest. */
function nearestFor(game: Game, ally: Ally): Foe | null {
	let { hero, room } = game;
	let far = (foe: Foe) =>
		Math.hypot(foe.x - hero.x, foe.y - hero.y) + (isInSight(room, hero, foe) ? 0 : ORDERS.unseen);
	let foes = room.foes.filter((foe) => canGoFor(game, ally, foe));
	return foes.sort((one, other) => far(one) - far(other))[0] ?? null;
}

/** Where an ally would go as the button is now: a tap always finds a foe, and a chosen way may be a spot. */
function pointAt(game: Game, ally: Ally, pointer: Pointer, front: Vector): AimedOrder {
	let { hero, room } = game;
	let pointing = pointer.pointing(front);
	let foes = room.foes.filter((foe) => canGoFor(game, ally, foe));
	let ahead = aimAt({ room, from: hero, foes }, { ...pointing, range: Infinity });
	let foe = ahead.foe ?? (pointing.by === "front" ? nearestFor(game, ally) : null);
	let direction = foe === null ? ahead.direction : directionTo(hero, foe);
	let spot = foe ?? pointAhead(room, hero, direction, ORDERS.far);
	return { ally: ally.kind, direction, foe, spot: { x: spot.x, y: spot.y } };
}

/** Sends an ally, which answers at once and goes as soon as what it is doing ends. */
function send(game: Game, ally: Ally, { foe, spot }: AimedOrder): void {
	ally.order = { foe, spot, idle: 0 };
	ally.sinceSent = 0;
	if (ally.action.kind === "free") ally.facing = facingOf(directionTo(ally, spot));
	game.emit("ally-sent", ally, { ally: ally.kind });
}

/** The buttons of the spells while they give orders. */
export class Orders {
	/** Where the ally whose button is held would go, while the player aims it. */
	aimed: AimedOrder | null = null;
	#inHand = new Map<number, OrderInHand>();
	/** The buttons that do nothing until they are let go. */
	#spent = new Set<number>();
	#held: ReadonlyArray<boolean> = [];

	/** Forgets the orders about to be given; their buttons rest until the next press. */
	drop(): void {
		for (let slot of this.#inHand.keys()) this.#spent.add(slot);
		this.#inHand.clear();
		this.aimed = null;
	}

	/**
	 * Reads the buttons for a step, gives the orders let go in it, and answers the buttons left for casting.
	 * One whose ally falls while it is held goes on to call it again.
	 */
	step(game: Game, input: OrdersInput, seconds: number): boolean[] {
		this.aimed = null;
		let left = game.magic.progress.slots.map((_, slot) => {
			let isDown = input.spells[slot] === true;
			if (isDown && this.#held[slot] !== true) this.#take(game, slot);
			if (this.#spent.has(slot)) {
				if (!isDown) this.#spent.delete(slot);
				return false;
			}
			let inHand = this.#inHand.get(slot);
			if (inHand === undefined) return isDown;
			let ally = game.allies.find((one): one is Ally => one.kind === inHand.ally);
			if (ally !== undefined) this.#hold(game, ally, { ...inHand, slot, isDown }, input, seconds);
			else this.#inHand.delete(slot);
			return ally === undefined && isDown;
		});
		this.#held = [...input.spells];
		return left;
	}

	/** Takes an order in hand when the button that went down gives one. */
	#take(game: Game, slot: number): void {
		let ally = allyToSend(game, slot);
		if (ally !== null) this.#inHand.set(slot, { ally: ally.kind, pointer: new Pointer() });
	}

	/** Aims an order while its button is down, and gives it once it is up unless it was called off. */
	#hold(
		game: Game,
		ally: Ally,
		{ isDown, pointer, slot }: OrderInHand & { slot: number; isDown: boolean },
		input: OrdersInput,
		seconds: number,
	): void {
		if (isDown) pointer.step(input, seconds);
		let aimed = pointAt(game, ally, pointer, input.front);
		if (isDown) {
			if (pointer.isAiming) this.aimed = aimed;
			return;
		}
		this.#inHand.delete(slot);
		if (pointer.isDropped || input.cancel === true) return;
		if (aimed.foe !== null || pointer.isAiming) send(game, ally, aimed);
		game.aim.spend();
	}
}
