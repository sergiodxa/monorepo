/**
 * What every `#platform/v4` generator must answer, written once and run on each runtime: the
 * threads pool, workerd, Chromium and a Bun child process. Each case draws many values, so a
 * pool refill, a fixed bit or a repeated value shows up on every runtime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** One property a generator's values hold, as what was observed beside what must be. */
export interface V4Case {
	name: string;
	run: (generate: () => string) => { actual: unknown; expected: unknown };
}

/** Values each case draws: several refills of a 4096-byte pool at 16 bytes a value. */
const DRAWS = 2_000;

/** A canonical version 4 UUID with the RFC 9562 variant. */
const V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** `DRAWS` values from `generate`. */
function draw(generate: () => string): string[] {
	return Array.from({ length: DRAWS }, generate);
}

/** Every case, in a fixed order. */
export const V4_CASES: V4Case[] = [
	{
		name: "writes every value in the canonical v4 form",
		run: (generate) => ({
			actual: draw(generate).filter((id) => !V4.test(id)),
			expected: [],
		}),
	},
	{
		name: "never repeats a value",
		run: (generate) => ({ actual: new Set(draw(generate)).size, expected: DRAWS }),
	},
	{
		name: "varies every random digit and the variant's two free values",
		run: (generate) => {
			let ids = draw(generate);
			let constant = Array.from({ length: 36 }, (_, index) => index).filter(
				(index) => new Set(ids.map((id) => id[index])).size === 1,
			);
			let variants = [...new Set(ids.map((id) => id[19]))].sort((left = "", right = "") =>
				left.localeCompare(right),
			);
			return {
				actual: { constant, variants },
				expected: { constant: [8, 13, 14, 18, 23], variants: ["8", "9", "a", "b"] },
			};
		},
	},
];
