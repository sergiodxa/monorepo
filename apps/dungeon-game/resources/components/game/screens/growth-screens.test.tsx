/**
 * The windows of the character's growth, in every language and for every god: what each one tells, the
 * answer the pointer starts on, and that no attribute is ever shown as a number.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";

import { renderToString } from "remix/component/server";
import { describe, expect, test } from "vitest";

import { newProgress } from "~/app/services/game/engine";
import { amountOf, featsOf } from "~/app/services/game/growth/feats";
import { written } from "~/app/services/game/growth/layers";
import { UNIQUE_SKILLS } from "~/app/services/game/growth/types";
import { noAttributes } from "~/app/services/game/progress";
import { GODS } from "~/app/services/game/types";
import { LANGUAGES, translatorFor } from "~/app/services/play/language";

import { FeatWindow } from "./feat";
import { GateWindow } from "./gate";
import { GrowthSheet } from "./growth";
import { LevelScreen } from "./level";
import { MissionWindow } from "./mission";
import { RiseWindow } from "./rise";
import { SkillWindow } from "./skill";
import { StatueWindow } from "./statue";

const t = translatorFor("en");

/** The words of a window, and the intents of its buttons with the focused one marked. */
async function read(window: RemixNode): Promise<{ words: string; buttons: string[] }> {
	let html = await renderToString(window);
	let buttons = (html.match(/<button[^>]*>/g) ?? []).map((tag) => {
		let intent = /value="([^"]*)"/.exec(tag)?.[1] ?? "";
		return tag.includes("autofocus") ? `>${intent}` : intent;
	});
	let words = html
		.replace(/<style[\s\S]*?<\/style>/g, "")
		.replace(/<[^>]*>/g, " ")
		.replace(/\s+/g, " ");
	return { words, buttons };
}

describe.each(LANGUAGES)("in %s", (language) => {
	let translate = translatorFor(language);

	test.each(GODS)("%s asks for each feat in their own words and in plain ones", async (god) => {
		for (let feat of featsOf(god)) {
			let asking = { step: "feat", god, feat, needed: amountOf(god, feat) } as const;
			let { buttons, words } = await read(<FeatWindow id="w" t={translate} asking={asking} />);
			expect(words).toContain(translate(`gods.${god}.name`));
			expect(words).toContain(translate(`growth.feats.needs.${feat}`));
			expect(words).toMatch(new RegExp(`: 0 \\S+ ${amountOf(god, feat)} `));
			expect(words).not.toMatch(/growth\.|\{\$/);
			expect(buttons).toEqual([">back"]);
		}
	});

	test.each(GODS)(
		"%s offers the mission and the new level with the pointer on staying",
		async (god) => {
			let offer = await read(<MissionWindow id="w" t={translate} god={god} floor={8} />);
			let ask = await read(<RiseWindow id="w" t={translate} god={god} />);

			expect(offer.buttons).toEqual([">back", "take-mission"]);
			expect(offer.words).toContain("8");
			expect(ask.buttons).toEqual([">back", "go-up"]);
			expect(offer.words + ask.words).not.toMatch(/growth\.|\{\$/);
		},
	);
});

describe("the statue", () => {
	let before = { ...noAttributes(), strength: 480, agility: 60 };
	let after = { ...noAttributes(), strength: 510, agility: 95 };
	let prayer = { step: "written", written: written(before, after), hint: null } as const;

	test("tells the new letter, the one that only grew, and the one that is close", async () => {
		let { buttons, words } = await read(<StatueWindow id="w" t={t} god="tyr" prayer={prayer} />);

		expect(words).toContain("from E to D");
		expect(words).toContain("I, and growing");
		expect(words).toContain("Agility: one more fight and I will write another letter.");
		expect(words).not.toMatch(/\d/);
		expect(buttons).toEqual([">back"]);
	});

	test("tells what the god still asks to see, when there is something", async () => {
		let need = "Land heavy hits: 3 of 25";
		let { words } = await read(
			<StatueWindow id="w" t={t} god="thor" prayer={prayer} need={need} />,
		);

		expect(words).toContain(need);
	});

	test("gives the hint of the day in place of the letter that is close", async () => {
		let hint = { skill: "echo", isMet: true } as const;
		let { words } = await read(
			<StatueWindow id="w" t={t} god="tyr" prayer={{ ...prayer, hint }} />,
		);

		expect(words).toContain("Something about you has changed.");
		expect(words).not.toContain("one more fight");
	});

	test("says nothing of a god to a character without one", async () => {
		let { words } = await read(<StatueWindow id="w" t={t} god={null} prayer={prayer} />);

		expect(words).toContain("Your statue");
		expect(words).not.toContain("another letter");
	});
});

test("the skills of a level say what they do, and one of a kind says so", async () => {
	let options = [
		{ skill: "echo", level: 3, deed: "secret" },
		{ skill: "quick-hands", level: 3, deed: "melee" },
	] as const;
	let { buttons, words } = await read(
		<SkillWindow id="w" t={t} god="neith" choice={{ level: 3, options: [...options] }} />,
	);

	expect(words).toContain("Level 3 Skill");
	expect(words).toMatch(/Unique .*Echo/);
	expect(words.match(/Unique/g)).toHaveLength(1);
	expect(words).toContain(t("growth.names.quick-hands.effect"));
	expect(buttons).toEqual(["skill-0", "skill-1", "back"]);
});

test.each(LANGUAGES)("a unique skill says what was done to earn it, in %s", async (language) => {
	let translate = translatorFor(language);
	for (let skill of UNIQUE_SKILLS) {
		let options = [
			{ skill, level: 3, deed: "secret" },
			{ skill: "quick-hands", level: 3, deed: "melee" },
		] as const;
		let choice = await read(
			<SkillWindow id="w" t={translate} god="neith" choice={{ level: 3, options: [...options] }} />,
		);
		let progress = { ...newProgress(), god: "neith" as const };
		progress.growth = { ...progress.growth, skills: [...options] };
		let learned = await read(<GrowthSheet id="w" t={translate} progress={progress} />);

		for (let { words } of [choice, learned]) {
			expect(words).not.toMatch(/growth\.|\{\$/);
			for (let other of UNIQUE_SKILLS) {
				let line = translate(`growth.earned.${other}`);
				if (other === skill) expect(words).toContain(line);
				else expect(words).not.toContain(line);
			}
		}
	}
});

test("the new level holds its words and its button until the scene is over", async () => {
	let screen = (
		<LevelScreen id="w" t={t} god="tyr" level={2} floor={30} isLast={false} hero={null} />
	);
	let { buttons } = await read(screen);

	expect(buttons).toEqual([]);
});

test("the gate says where the way down ends and what opens it", async () => {
	let { buttons, words } = await read(
		<GateWindow id="w" t={t} gate={{ kind: "level", floor: 16, level: 2 }} />,
	);

	expect(words).toContain("From floor 16 on, you need to be level 2.");
	expect(buttons).toEqual([">back"]);
});

test.each(UNIQUE_SKILLS)("what earned %s is written in each language", (skill) => {
	let lines = LANGUAGES.map((language) => translatorFor(language)(`growth.earned.${skill}`));

	expect(new Set(lines).size).toBe(LANGUAGES.length);
});
