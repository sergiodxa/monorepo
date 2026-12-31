/**
 * Runs what is costly only when it is asked for: a list whose items are made one by one, each the first time
 * something reads it. A character has dozens of frames, and changing clothes in a fight never waits for all of them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** A list that makes each item the first time it is read, and hands over the same one from then on. */
export function onUse<Item>(makers: ReadonlyArray<() => Item>): Item[] {
	let items: Item[] = [];
	for (let [index, make] of makers.entries()) {
		Object.defineProperty(items, index, {
			configurable: true,
			enumerable: true,
			get(): Item {
				let value = make();
				Object.defineProperty(items, index, { enumerable: true, value });
				return value;
			},
		});
	}
	return items;
}
