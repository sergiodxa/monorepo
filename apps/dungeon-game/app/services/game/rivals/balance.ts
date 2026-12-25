/**
 * The numbers of the rivals: how many there can be, what each defeat of the character makes them, what
 * they take and what beating one pays.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** What a rank makes of a strong foe of the same species and floor. */
export interface RankPower {
	/** The wounds it takes to beat one that comes close, and one that keeps its distance, which is reached less often. */
	life: { near: number; far: number };
	/** What the power of its attacks and the protection of its armor are multiplied by. */
	might: number;
	protection: number;
}

/**
 * The rivals. `most` is how many wait at the same time, `takes` the share of the crystals one takes when
 * the bag holds no equipment, `meets` the seconds it stands before the character when it meets them again,
 * and `gems` what each leaves.
 */
export const RIVALS = {
	most: 3,
	takes: 0.5,
	meets: 1.2,
	gems: 1,
	ranks: [
		{ life: { near: 12, far: 6 }, might: 1.2, protection: 1.1 },
		{ life: { near: 17, far: 7 }, might: 1.4, protection: 1.1 },
		{ life: { near: 22, far: 8 }, might: 1.6, protection: 1.1 },
	],
} as const satisfies {
	most: number;
	takes: number;
	meets: number;
	gems: number;
	ranks: ReadonlyArray<RankPower>;
};
