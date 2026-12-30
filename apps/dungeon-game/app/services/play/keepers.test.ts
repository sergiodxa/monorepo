/**
 * The face at a counter is the one of whoever stands behind it, in the town and below ground.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { attending } from "./keepers";

test("each building of the town has its keeper", () => {
	expect(attending("guild", "town")).toBe("keeper-guild");
	expect(attending("shop", "town")).toBe("keeper-shop");
	expect(attending("bank", "town")).toBe("keeper-bank");
});

test("below ground somebody else attends the same trades", () => {
	expect(attending("guild", "floor")).toBe("clerk");
	expect(attending("bank", "floor")).toBe("banker");
	expect(attending("shop", "floor")).not.toBe(attending("shop", "town"));
	expect(attending("smith", "floor")).not.toBe(attending("smith", "town"));
});
