/**
 * The trophies of the bosses: a piece with a name that each leaves once in a playthrough, when the last
 * blow is the one it asks for, and who gives a hint of the blow.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AdventurerId } from "./economy/state";
import type { Game } from "./engine";
import type { GuardSpecies } from "./foes/bosses";
import type { Harm, StrikeMark } from "./growth/types";
import type { Foe, UniqueId, Vector } from "./types";
import type { WorldProgress } from "./world/types";

import { LAST_BLOW } from "./balance";
import { FACINGS } from "./combat";
import { isSolid } from "./floor";
import { isGuard } from "./foes/bosses";
import { whoFollows } from "./foes/fury";
import { guardOf } from "./foes/guards";
import { signalOf } from "./foes/state";
import { makeTrophy } from "./loot";
import { takenIn } from "./named/having";
import { leaveItem } from "./pack";
import { canReturn } from "./weapons/hands";
import { DEPTHS } from "./world/balance";

/** What the last blow on a boss can be asked to be. */
export type BlowKind = "charged" | "rolled" | "spell" | "behind" | "returned" | "daring";

/** The hit that took the last of a foe's life. */
export interface Blow {
	/** The way it traveled. */
	direction: Vector;
	harm: Harm;
	marks: ReadonlyArray<StrikeMark>;
}

/** The blow each boss asks for, and the piece it leaves for it. */
export const TROPHIES: Readonly<Record<GuardSpecies, { blow: BlowKind; piece: UniqueId }>> = {
	minotaur: { blow: "charged", piece: "asterion" },
	arachne: { blow: "rolled", piece: "mantle" },
	hydra: { blow: "spell", piece: "lerna" },
	talos: { blow: "behind", piece: "nail" },
	fenrir: { blow: "returned", piece: "gleipnir" },
	fafnir: { blow: "daring", piece: "scale" },
	typhon: { blow: "charged", piece: "etna" },
	leviathan: { blow: "rolled", piece: "hide" },
	lindorm: { blow: "behind", piece: "slough" },
	nidhogg: { blow: "spell", piece: "root" },
	ladon: { blow: "daring", piece: "apple" },
};

/** Whether the character has just finished a roll. */
export function hasRolled({ hero: { rolled = Infinity } }: Pick<Game, "hero">): boolean {
	return rolled <= LAST_BLOW.rolled;
}

/** Whether a hit reaches a foe from behind: it travels the way the foe looks. */
export function isBehind({ facing }: Pick<Foe, "facing">, { x, y }: Vector): boolean {
	let front = FACINGS[facing];
	let length = Math.hypot(x, y) || 1;
	return (front.x * x + front.y * y) / length >= LAST_BLOW.behind;
}

/**
 * Whether a hit is a kind of blow. Only what the character lands counts, so a trap or fire never do. A daring one lands
 * on a foe that is about to attack. An
 * attack is also given back by a hit right after rolling through it, for hands that hold nothing to return
 * it with.
 */
export function isBlow(
	game: Game,
	foe: Foe,
	kind: BlowKind,
	{ direction, harm, marks }: Blow,
): boolean {
	if (marks.includes("returned")) return kind === "returned";
	if (harm !== "melee" && harm !== "bow" && harm !== "spell") return false;
	switch (kind) {
		case "charged":
			return marks.includes("charged");
		case "rolled":
			return hasRolled(game);
		case "spell":
			return harm === "spell";
		case "behind":
			return isBehind(foe, direction);
		case "daring":
			return signalOf(foe) !== null;
		case "returned": {
			let { evaded } = game.hero;
			if (canReturn(game.progress.gear)) return false;
			return evaded !== null && evaded <= LAST_BLOW.answered;
		}
	}
}

/**
 * Leaves the trophy of a boss that falls to the blow it asks for, once in a playthrough. The boss keeps it
 * while the character already has one, which only a cheat gives.
 */
export function earnTrophy(game: Game, foe: Foe, blow: Blow): void {
	let { species } = foe;
	if (!isGuard(species)) return;
	let { world } = game.progress;
	let trophy = TROPHIES[species];
	if (world.trophies.includes(species) || !isBlow(game, foe, trophy.blow, blow)) return;
	if (takenIn(game)().has(trophy.piece)) return;
	game.progress.world = { ...world, trophies: [...world.trophies, species] };
	let item = makeTrophy(game.seed, trophy.piece, game.floor);
	let isFree = !isSolid(game.room, foe.x, foe.y + BESIDE);
	leaveItem(game, item, { x: foe.x, y: foe.y + (isFree ? BESIDE : 0) });
	game.emit("trophy", foe, { item });
}

/** How far below a boss its trophy lies, in pixels, so it shows apart from the reward. */
const BESIDE = 14;

/**
 * The boss whose blow an adventurer hints at, or null with nothing to tell: the deepest of those they
 * follow whose stratum the character has reached and who still keeps its trophy.
 */
export function trophyHintedBy(
	adventurer: AdventurerId,
	seed: number,
	{ deepest, world }: { deepest: number; world: WorldProgress },
	away: ReadonlyArray<AdventurerId> = [],
): GuardSpecies | null {
	let last = Math.max(0, deepest - 1);
	for (let start = last - (last % DEPTHS.stratum); start >= 0; start -= DEPTHS.stratum) {
		let floor = start + DEPTHS.stratum - 1;
		let species = guardOf(seed, floor, world);
		if (whoFollows(floor, away) === adventurer && !world.trophies.includes(species)) return species;
	}
	return null;
}
