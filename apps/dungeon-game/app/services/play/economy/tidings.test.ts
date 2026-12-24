/**
 * What opens by itself after a prayer: the god offers a blessing whichever way the prayer went, and
 * only while the character has none for the next trip.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { Game } from "~/app/services/game/engine";

import type { Play } from "../play";

import { Tidings } from "./tidings";

test.each(["prayed", "unmoved", "heard"] as const)(
	"a prayer that ends in %s offers a blessing",
	(kind) => {
		let engine = new Game(1);
		let tidings = new Tidings({ engine } as Play);
		tidings.react([{ kind, x: 0, y: 0 }]);

		expect(tidings.calls).toBe("blessing");
	},
);
