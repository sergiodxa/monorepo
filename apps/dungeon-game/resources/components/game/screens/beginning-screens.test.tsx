/**
 * The windows of a character's first day, in every language: the gift of each god with where every
 * piece went, the welcome of the Guild with the job it already gave, and what is still to be done.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";

import { renderToString } from "remix/component/server";
import { describe, expect, test } from "vitest";

import type { Gift, Welcome } from "~/app/services/game/beginning";
import type { GodId } from "~/app/services/game/types";
import type { Play } from "~/app/services/play/play";

import { giveGift } from "~/app/services/game/beginning";
import { newProgress } from "~/app/services/game/engine";
import { GODS } from "~/app/services/game/types";
import { itemName } from "~/app/services/play/items";
import { LANGUAGES, translatorFor } from "~/app/services/play/language";
import { spellName } from "~/app/services/play/magic-texts";
import { jobName } from "~/app/services/play/trade-offers";

import { ErrandLine } from "../errand";

import { ArrivalWindow } from "./arrival";
import { GiftWindow } from "./gift";
import { StartView } from "./start";
import { WelcomeWindow } from "./welcome";

const t = translatorFor("en");

/** The words of a window. */
async function read(window: RemixNode): Promise<string> {
	let html = await renderToString(window);
	return html
		.replace(/<style[\s\S]*?<\/style>/g, "")
		.replace(/<[^>]*>/g, " ")
		.replace(/\s+/g, " ");
}

/** What a god gives a character with nothing in their hands. */
function giftOf(god: GodId): Gift {
	return giveGift({ ...newProgress(), god, registered: false }, god);
}

const WELCOME: Welcome = {
	potions: 2,
	job: { id: "3:0", goal: { kind: "crystals", count: 5 }, pay: 60, due: 4 },
};

describe.each(LANGUAGES)("in %s", (language) => {
	let translate = translatorFor(language);

	test.each(GODS)("%s names everything they give, and sends to the counter", async (god) => {
		let gift = giftOf(god);
		let words = await read(<GiftWindow id="w" t={translate} gift={gift} />);

		for (let { item } of gift.pieces) expect(words).toContain(itemName(translate, item));
		for (let spell of gift.spells) expect(words).toContain(spellName(translate, spell));
		expect(words).toContain(translate(`beginning.gods.${god}.gives`));
		expect(words).toContain(translate(`beginning.gods.${god}.sends`));
		expect(words).not.toMatch(/[a-z]\.[a-z]|\{\$/);
	});

	test("the clerk hands over the bag, the potions and the job with its pay and its day", async () => {
		let words = await read(<WelcomeWindow id="w" t={translate} welcome={WELCOME} />);

		expect(words).toContain(translate("trade.bags.basic"));
		expect(words).toContain(translate("beginning.welcome.potions", { count: 2 }));
		expect(words).toContain(jobName(translate, WELCOME.job.goal));
		expect(words).toContain("60");
		expect(words).toContain(translate("beginning.welcome.key"));
		expect(words).toContain(translate("jobs.due", { day: 4 }));
		expect(words).not.toMatch(/[a-z]\.[a-z]|\{\$/);
	});

	test("whoever begins below is told where the counter and the bed are", async () => {
		let below = { ...WELCOME, isBelow: true };
		let words = await read(<WelcomeWindow id="w" t={translate} welcome={below} />);

		for (let line of ["writes", "job", "home"] as const) {
			expect(words).toContain(translate(`beginning.below.${line}`));
			expect(words).not.toContain(translate(`beginning.welcome.${line}`));
		}
	});

	test("a new game says what each way to begin is like", async () => {
		let play = { t: translate } as unknown as Play;
		let words = await read(<StartView id="w" play={play} />);

		for (let line of ["create", "createAbout", "quick", "quickAbout"] as const)
			expect(words).toContain(translate(`create.ways.${line}`));
	});

	test("the first window tells the steps of the day", async () => {
		let words = await read(<ArrivalWindow id="w" t={translate} />);
		for (let step of ["guild", "dungeon", "rest"] as const)
			expect(words).toContain(translate(`beginning.arrival.${step}.name`));
		expect(words).not.toMatch(/[a-z]\.[a-z]|\{\$/);
	});

	test.each(["guild", "dungeon", "home"] as const)(
		"the errand of the %s is written",
		async (errand) => {
			expect(await read(<ErrandLine t={translate} errand={errand} />)).toContain(
				translate(`beginning.errands.${errand}`),
			);
		},
	);
});

test("a piece says which hand has it, or where it was put away", async () => {
	let gift = giftOf("tyr");
	let [sword, shield] = gift.pieces;
	let worn = await read(<GiftWindow id="w" t={t} gift={gift} />);
	let away = await read(
		<GiftWindow
			id="w"
			t={t}
			gift={{
				...gift,
				pieces: [
					{ ...sword!, place: "bag" },
					{ ...shield!, place: "chest" },
				],
			}}
		/>,
	);

	expect(worn).toMatch(/In your right hand\..*In your left hand\./);
	expect(away).toMatch(/In your bag\..*In the chest at home/);
});

test("a weapon for two hands says so", async () => {
	expect(await read(<GiftWindow id="w" t={t} gift={giftOf("neith")} />)).toContain(
		"In both your hands.",
	);
});

test("somebody already registered is thanked for, and sent nowhere", async () => {
	let gift = { ...giftOf("tyr"), isSent: false };
	let words = await read(<GiftWindow id="w" t={t} gift={gift} />);

	expect(words).not.toContain(t("beginning.gods.tyr.sends"));
	expect(words).toContain("Give thanks");
});

test("a welcome without potions leaves them out, and nothing to do shows no line", async () => {
	let welcome = await read(<WelcomeWindow id="w" t={t} welcome={{ ...WELCOME, potions: 0 }} />);

	expect(welcome).not.toMatch(/potion/);
	expect((await read(<ErrandLine t={t} errand={null} />)).trim()).toBe("");
});
