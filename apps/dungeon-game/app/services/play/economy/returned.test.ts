/**
 * What the page says when an adventurer brings back something of a lost bag: their own line in the window,
 * and a notice that waits until they finish, in both languages.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { ADVENTURERS } from "~/app/services/game/economy/state";
import { plainShield } from "~/app/services/game/gear";
import { startGame } from "~/app/test/game";

import type { Play } from "../play";

import { translatorFor } from "../language";
import { Notices } from "../notices";

import { returnedText } from "./news";
import { Tidings } from "./tidings";

const SHIELD = plainShield("mine", "iron");

test.each(["en", "es"] as const)("each adventurer has a line of their own in %s", (language) => {
	let t = translatorFor(language);
	let lines = ADVENTURERS.map((id) => returnedText(t, id, { item: SHIELD, isWaiting: false }));
	let waits = returnedText(t, "adventurer-1", { item: SHIELD, isWaiting: true });

	expect(new Set([...lines, waits]).size).toBe(4);
	for (let line of [...lines, waits]) expect(line).toMatch(/shield|escudo/i);
});

test("the notice tells it, and stays until the talk is over", () => {
	let engine = startGame(3);
	let page = { engine, t: translatorFor("en"), update: () => Promise.resolve() };
	let play = page as Partial<Play> as Play;
	let notices = new Notices(play);
	let returned = { item: SHIELD, isWaiting: false };
	engine.speech = { person: "adventurer-2", line: 0, returned };
	notices.react([{ kind: "returned", x: 0, y: 0, item: SHIELD }]);

	expect(new Tidings(play).lineFor(engine.speech)).toMatch(/yours/);
	expect(notices.current?.text()).toMatch(/^Ingrid gave you back: /);
	notices.pass(60);
	expect(notices.current).not.toBeNull();
	engine.speech = null;
	notices.pass(60);
	expect(notices.current).toBeNull();
});
