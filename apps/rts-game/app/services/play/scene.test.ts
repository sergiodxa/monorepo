/**
 * Asks the scene about every entity of both games, so a look that comes only in variants, as the one of a
 * gate, never stops a frame.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { SOURCES } from "~/app/services/packs";
import { Arena } from "~/app/test/arena";

import { Scene } from "./scene";

test.each(SOURCES.map((source) => [source.id, source] as const))(
	"every entity of %s has a height over the ground",
	(_, source) => {
		let { world } = new Arena(source, [Object.keys(source.factions)[0]!]);
		let scene = new Scene({ world } as ConstructorParameters<typeof Scene>[0]);
		let heights = Object.keys(source.entities).map((type) => {
			return scene.heightOf(world.create(type, 1, 20 * 1024, 20 * 1024));
		});
		expect(heights.every((height) => height >= 0)).toBe(true);
	},
);
