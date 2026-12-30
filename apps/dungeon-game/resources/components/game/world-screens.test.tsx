/**
 * The screens of the dungeon have every text in both languages, open on the answer that changes
 * nothing, and say what each answer costs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";

import { renderToString } from "remix/component/server";
import { describe, expect, test } from "vitest";

import type { Progress } from "~/app/services/game/types";
import type { SceneId } from "~/app/services/game/world/story";
import type { RunChoice } from "~/app/services/play/run";

import { newWorld } from "~/app/services/game/world/memory";
import { SCENES, VISITS } from "~/app/services/game/world/story";
import { FRAGMENTS, TRUTHS } from "~/app/services/game/world/types";
import { sceneText, visitText } from "~/app/services/play/encounters";
import { journalOf, strataAhead } from "~/app/services/play/journal";
import { LANGUAGES, translatorFor } from "~/app/services/play/language";
import { faceOf } from "~/resources/art/faces";

import { Conversation } from "./conversation";
import { JournalMenu } from "./journal-menu";
import { OfferingMenu } from "./offering-menu";
import { RunOver } from "./run-over";
import { RunSetup } from "./run-setup";
import { TripsMenu } from "./trips-menu";

/** The buttons of a dialog, in order, as their tags. */
async function buttonsOf(node: RemixNode): Promise<string[]> {
	return (await renderToString(node)).match(/<button[^>]*>/g) ?? [];
}

const CHOICE: RunChoice = { isHardcore: false, dungeon: "any", number: "", skips: false };

/** The strata told to a character who has been in the first one of the Abyss. */
const AHEAD = strataAhead(7, { deepest: 76, world: newWorld({ seed: 7, run: "a" }) } as Progress);

describe.each(LANGUAGES)("in %s", (language) => {
	let t = translatorFor(language);

	test("every line of the story has its words", () => {
		for (let scene of Object.keys(SCENES) as SceneId[]) {
			for (let line of SCENES[scene]) expect(sceneText(t, scene, line)).not.toContain("line-");
		}
		for (let visit = 1; visit <= VISITS.all; visit++) {
			expect(visitText(t, `visit-${visit}`)).not.toContain("visit-");
		}
	});

	test("the journal has every page once everything is known", async () => {
		let { story, ...world } = newWorld({ seed: 7, run: "a" });
		let known = { ...story, fragments: [...FRAGMENTS], truths: [...TRUTHS] };
		let html = await renderToString(
			<JournalMenu
				id="j"
				t={t}
				ahead={AHEAD}
				journal={journalOf({ ...world, story: known })}
				seed={7}
				isHardcore
			/>,
		);

		expect(html.match(/<details/g)).toHaveLength(AHEAD.length + FRAGMENTS.length + TRUTHS.length);
		expect(html).not.toMatch(/(story|world)\.[a-z]+\./);
	});

	test("nothing on the other screens is missing its text", async () => {
		let html = await renderToString(
			<>
				<RunSetup
					id="r"
					t={t}
					choice={{ ...CHOICE, isHardcore: true, dungeon: "number" }}
					last={12}
					isAsked
				/>
				<RunOver id="o" t={t} ending={{ seed: 7, floor: 9, day: 3, hasGrave: true }} stage={null} />
				<OfferingMenu id="f" t={t} god="tyr" price={30} isAffordable={false} />
				<TripsMenu id="v" t={t} trips={[]} funds={3} isRefused />
				<TripsMenu
					id="w"
					t={t}
					trips={[{ to: 30, price: 9, isAffordable: true }]}
					funds={30}
					isRefused={false}
				/>
			</>,
		);

		expect(html).not.toMatch(/\b(story|world|trade|gods|title)\.[a-z]+/i);
	});
});

describe("conversations", () => {
	let t = translatorFor("en");

	test("the choice comes with the last line, and walking away goes first", async () => {
		let middle = await buttonsOf(
			<Conversation id="c" t={t} scene="meeting" line={5} isChoice own={faceOf("neighbor-1")} />,
		);
		let last = await buttonsOf(
			<Conversation id="c" t={t} scene="meeting" line={6} isChoice own={faceOf("neighbor-1")} />,
		);

		expect(middle).toHaveLength(1);
		expect(middle[0]).toMatch(/value="next-line"/);
		expect(last[0]).toMatch(/value="walk-away"/);
		expect(last[0]).toMatch(/autofocus/);
		expect(last[1]).toMatch(/value="fight"/);
	});

	test("each line has the face of whoever says it, and the narrator none", async () => {
		let own = faceOf("neighbor-1");
		let faces = await Promise.all(
			SCENES.meeting.map(async ({ speaker }, line) => {
				let html = await renderToString(
					<Conversation id="c" t={t} scene="meeting" line={line} isChoice own={own} />,
				);
				return [speaker, html.match(/data-face[\s\S]*?float:\s*([a-z-]+)/)?.[1] ?? null];
			}),
		);

		let sides = { them: "inline-start", you: "inline-end", narrator: null };
		expect(faces).toEqual(SCENES.meeting.map(({ speaker }) => [speaker, sides[speaker]]));
	});
});

describe("choices", () => {
	let t = translatorFor("en");

	test("the statue of a city opens on praying, and offers no offering without the coins", async () => {
		let offering = (isAffordable: boolean) =>
			buttonsOf(<OfferingMenu id="f" t={t} god="neith" price={30} isAffordable={isAffordable} />);
		let [first, second, last] = await offering(true);

		expect(first).toMatch(/value="pray"/);
		expect(first).toMatch(/autofocus/);
		expect(second).toMatch(/value="offer"/);
		expect(last).toMatch(/value="back"/);
		expect(await offering(false)).toHaveLength(2);
	});
});

test("the journal of a playthrough from before the strata is empty", () => {
	expect(journalOf(undefined)).toMatchObject({ found: [], told: [] });
});

test("the journal lists the rivals with their floor and what they hold, and nothing about them before", async () => {
	let t = translatorFor("en");
	let holds = { crystals: 9, count: 2, items: [] };
	let place = { floor: 7, room: 2, x: 0, y: 0 };
	let rival = { id: "rival-1", name: "Morgrat", species: "bat", rank: 2, traits: [] } as const;
	let page = { id: "j", t, journal: journalOf(undefined), ahead: [], seed: 1, isHardcore: false };
	let html = await renderToString(
		<JournalMenu {...page} rivals={[{ ...rival, ...place, traits: [], holds }]} />,
	);
	expect(html).toContain("Morgrat");
	expect(html).toContain("Floor 7");
	expect(html).toContain("1 of 3");
	expect(html).toContain("It beat you twice, and it has part of your crystals.");
	expect(await renderToString(<JournalMenu {...page} />)).not.toContain("Rivals");
});
