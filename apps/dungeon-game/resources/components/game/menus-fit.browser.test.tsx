/**
 * The menus of the pause with the most to tell, on the pages of a laptop and of a monitor, and the cheats on
 * those of a tablet and a phone too: they fit whole, with their longest texts, whatever the player holds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";
import type { RenderResult } from "remix/component/test";

import { css, ref } from "remix/component";
import { render } from "remix/component/test";
import { afterEach, describe, expect, test } from "vitest";
import { page } from "vitest/browser";

import type { SpellId } from "~/app/services/game/magic/spells";
import type { PersonId } from "~/app/services/game/types";
import type { EffectId, Equipment, Progress } from "~/app/services/game/types";
import type { FloorMap } from "~/app/services/play/floor-map";
import type { Play } from "~/app/services/play/play";

import { SPELL_LEVEL } from "~/app/services/game/cheats/balance";
import { piecesByGroup } from "~/app/services/game/cheats/forge";
import { noCheats } from "~/app/services/game/cheats/state";
import { makeOrder } from "~/app/services/game/economy/orders";
import { Game, newProgress } from "~/app/services/game/engine";
import { createGems } from "~/app/services/game/items";
import { makeSetPiece, materialsFor, powersFor } from "~/app/services/game/loot";
import { noMagic } from "~/app/services/game/magic/progress";
import { SPELL_ELEMENTS, SPELLBOOK, SPELLS } from "~/app/services/game/magic/spells";
import { piecesOf, SETS } from "~/app/services/game/sets/kinds";
import { TRUTHS } from "~/app/services/game/world/types";
import { CheatForge, FORGE_PARTS } from "~/app/services/play/cheat-forge";
import { CHEAT_WINDOWS } from "~/app/services/play/cheat-ids";
import { MARKS } from "~/app/services/play/floor-map";
import { translatorFor } from "~/app/services/play/language";
import { nextText, spellName } from "~/app/services/play/magic-texts";
import { DEFAULT_OPTIONS } from "~/app/services/play/options";
import { fitPage } from "~/app/services/play/page";
import { readyProgress, startGame } from "~/app/test/game";
import { EM, FONT_FAMILY, LINE, loadFont } from "~/resources/art/pixel-font";

import en from "../../locales/en";

import { AidsMenu } from "./aids-menu";
import { SpellShelves, SpellWindow } from "./cheat-spells";
import { PurseWindow } from "./cheat-windows";
import { CheatsMenu } from "./cheats-menu";
import { ChestMenu } from "./chest-menu";
import { CollectionMenu } from "./collection-menu";
import { InventoryMenu } from "./inventory-menu";
import { LibraryMenu } from "./library-menu";
import { MapMenu } from "./map-menu";
import { OptionsMenu } from "./options-menu";
import { px } from "./pixel-icon";
import { CheatForgeView } from "./screens/cheat-forge";
import { EncounterView } from "./screens/encounter";
import { StartView } from "./screens/start";
import { WelcomeWindow } from "./screens/welcome";
import { SpeechWindow } from "./speech";
import { SpellsMenu } from "./spells-menu";
import { Spoken } from "./spoken";
import { TradeMenu } from "./trade-menu";

/** The window the current test mounted, unmounted after it. */
let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

/** Opens a menu on the page, with room for fingers or not, and answers how much is out of sight each way. */
async function mount(menu: RemixNode, isTouch: boolean): Promise<{ down: number; aside: number }> {
	await loadFont();
	mounted?.cleanup();
	mounted = render(
		<div
			mix={[
				css({
					position: "fixed",
					inset: "0",
					fontFamily: `"${FONT_FAMILY}", monospace`,
					fontSize: px(EM),
					lineHeight: px(LINE.above + LINE.below),
					"& :is(h2, button)": { font: "inherit" },
				}),
				ref((node: HTMLDivElement) => fitPage(node, isTouch)),
			]}
		>
			{menu}
		</div>,
	);
	let dialog = document.querySelector("dialog")!;
	dialog.showModal();
	await document.fonts.ready;
	let board = dialog.querySelector("[data-grid]");
	let beside = board === null ? 0 : board.scrollWidth - board.clientWidth;
	let sides = [beside, dialog.scrollWidth - dialog.clientWidth];
	return {
		down: Math.max(0, dialog.scrollHeight - dialog.clientHeight),
		aside: Math.max(0, ...sides),
	};
}

/** Opens a menu on the page and answers how much of it is out of sight, down or to a side. */
async function hiddenOf(menu: RemixNode): Promise<number> {
	let { aside, down } = await mount(menu, false);
	return Math.max(down, aside);
}

/** Milliseconds for a test that opens the window of every piece there is, over two hundred with those of the sets. */
const EVERY_PIECE_MS = 90_000;

describe.each([
	[1512, 944],
	[1440, 789],
	[1280, 720],
	[1920, 1080],
])("on a page of %i by %i", (width, height) => {
	test.each(["en", "es"] as const)("the library fits in %s", async (locale) => {
		await page.viewport(width, height);
		let t = translatorFor(locale);
		let progress = newProgress();
		progress.library.got = SPELLS.map((spell) => ({ spell, from: { kind: "shop" } }));
		let says = t("belongings.library.greeting");
		let heights = new Set<number>();
		for (let spell of [null, ...SPELLS]) {
			let menu = (
				<LibraryMenu
					id="library"
					t={t}
					progress={progress}
					says={says}
					branch={spell === null ? "fire" : SPELLBOOK[spell].element}
					spell={spell}
					device="keyboard"
				/>
			);
			expect(await hiddenOf(menu), String(spell)).toBe(0);
			heights.add(document.querySelector("dialog")!.clientHeight);
		}
		expect(heights.size, "it stays as tall whatever book the pointer is on").toBe(1);
	});

	test.each(["en", "es"] as const)("the spells fit in %s, longest texts first", async (locale) => {
		await page.viewport(width, height);
		let t = translatorFor(locale);
		let lengthOf = (spell: SpellId) =>
			nextText(t, { spell, level: 1, uses: 0 }).length + spellName(t, spell).length;
		let longest = [...SPELLS].sort((one, other) => lengthOf(other) - lengthOf(one)).slice(0, 2);
		let magic = noMagic();
		magic.slots = [...longest, "healing" as const].map((spell) => ({ spell, level: 1, uses: 0 }));
		for (let device of ["keyboard", "gamepad"] as const) {
			let menu = <SpellsMenu id="menu" t={t} device={device} magic={magic} mends />;
			expect(await hiddenOf(menu), device).toBe(0);
		}
	});

	test.each(["en", "es"] as const)(
		"the options fit in %s with a gamepad or keys",
		async (locale) => {
			await page.viewport(width, height);
			for (let device of ["keyboard", "gamepad"] as const) {
				let menu = (
					<OptionsMenu
						id="menu"
						t={translatorFor(locale)}
						device={device}
						options={DEFAULT_OPTIONS}
						language={locale}
						vibration={device === "gamepad" ? true : null}
						fullScreenWay="switch"
						isFullScreen
						isRefused={false}
						hasFiles
						installId="install"
					/>
				);
				expect(await hiddenOf(menu), device).toBe(0);
			}
		},
	);
});

/** How many lines of what the foot tells of a piece are out of sight, by the piece. */
function cutFeet(): string[] {
	return [...document.querySelectorAll<HTMLElement>("[data-foot]")].flatMap((foot) => {
		let line = Number.parseFloat(getComputedStyle(foot).lineHeight);
		let out = Math.round((foot.scrollHeight - foot.clientHeight) / line);
		return out > 0 ? [`${foot.textContent}: ${out}`] : [];
	});
}

describe.each([
	["a laptop", 1280, 720, false],
	["an iPhone held sideways", 844, 390, true],
	["an iPhone", 390, 844, true],
] as const)("the windows of the options on %s", (_, width, height, isTouch) => {
	test.each(["en", "es"] as const)("the aids fit in %s", async (locale) => {
		await page.viewport(width, height);
		let aids = { warnings: true, fires: false };
		let menu = (
			<AidsMenu id="menu" t={translatorFor(locale)} aids={aids} words="usual" colors="white" />
		);
		expect(await mount(menu, isTouch)).toEqual({ down: 0, aside: 0 });
	});
});

describe.each([
	["a laptop", 1440, 789, false],
	["an iPad", 1180, 820, true],
	["an iPhone held sideways", 844, 390, true],
	["an iPhone", 390, 844, true],
] as const)("the pieces of the sets on %s", (_, width, height, isTouch) => {
	test.each(["en", "es"] as const)("the foot tells all of each one in %s", async (locale) => {
		await page.viewport(width, height);
		let t = translatorFor(locale);
		let cut: string[] = [];
		for (let set of SETS) {
			let progress = readyProgress();
			let pieces = piecesOf(set).map((unique) => makeSetPiece(1, unique, 20));
			progress.bag.items = pieces.slice(0, 2);
			for (let piece of pieces) {
				if (piece.type === "accessory") progress.gear.accessory = piece;
				else if (piece.type === "armor") progress.gear[piece.slot] = piece;
			}
			let menu = (
				<InventoryMenu id="bag" t={t} progress={progress} shards={0} pictures={null} paint={null} />
			);
			await mount(menu, isTouch);
			cut.push(...cutFeet());
		}
		expect(cut).toEqual([]);
	});
});

describe.each([
	["a laptop", 1440, 789, false],
	["an iPad", 1180, 820, true],
	["an iPhone held sideways", 844, 390, true],
	["an iPhone", 390, 844, true],
] as const)("a piece with luck on %s", (_, width, height, isTouch) => {
	test.each(["en", "es"] as const)(
		"takes no more lines of the foot in %s than one with the longest properties",
		async (locale) => {
			await page.viewport(width, height);
			let t = translatorFor(locale);
			let lengthOf = (effect: EffectId) => t(`items.effects.${effect}`).length;
			let cutWith = async (piece: Equipment) => {
				let progress = readyProgress();
				progress.bag.items = [piece];
				let menu = (
					<InventoryMenu
						id="bag"
						t={t}
						progress={progress}
						shards={0}
						pictures={null}
						paint={null}
					/>
				);
				await mount(menu, isTouch);
				return Math.max(0, ...cutFeet().map((line) => Number(line.split(": ").at(-1))));
			};
			for (let shape of Object.values(piecesByGroup()).flat()) {
				let [longest, ...others] = [...powersFor(shape)].sort(
					(one, other) => lengthOf(other) - lengthOf(one),
				);
				let make = (chosen: EffectId[]) =>
					makeOrder(1, "piece", {
						piece: shape,
						material: materialsFor(shape)[0] ?? null,
						level: 45,
						properties: chosen.length,
						chosen,
					});
				let without = await cutWith(make([longest!, ...others.slice(0, 4)]));
				let withLuck = await cutWith(make([...others.slice(0, 4), "luck"]));
				expect(withLuck, JSON.stringify(shape)).toBeLessThanOrEqual(without);
			}
		},
	);
});

describe.each([
	["an iPhone held sideways", 844, 390],
	["an iPhone", 390, 844],
] as const)("the secrets of the Guild on %s", (_, width, height) => {
	test.each(["en", "es"] as const)("each one fits, with its number, in %s", async (locale) => {
		await page.viewport(width, height);
		let t = translatorFor(locale);
		for (let [index, truth] of TRUTHS.entries()) {
			let encounters = { current: { kind: "truth", truth }, isRefused: false, line: 0 };
			let play = { encounters, t } as unknown as Play;
			expect(await mount(<EncounterView id="told" play={play} />, true)).toEqual({
				down: 0,
				aside: 0,
			});
			let title = document.querySelector("#told h2")!.textContent;
			expect(title).toContain(`(${index + 1} ${locale === "es" ? "de" : "of"} ${TRUTHS.length})`);
		}
	});
});

describe.each([
	["a laptop", 1280, 720, false],
	["an iPhone held sideways", 844, 390, true],
	["an iPhone", 390, 844, true],
] as const)("the start of a new game on %s", (_, width, height, isTouch) => {
	test.each(["en", "es"] as const)(
		"the ways to begin and the welcome below fit in %s",
		async (locale) => {
			await page.viewport(width, height);
			let t = translatorFor(locale);
			let play = { t } as unknown as Play;
			expect(await mount(<StartView id="start" play={play} />, isTouch)).toEqual({
				down: 0,
				aside: 0,
			});
			let game = new Game(3);
			game.setOut("tyr");
			let welcome = <WelcomeWindow id="welcome" t={t} welcome={game.welcome!} />;
			expect(await mount(welcome, isTouch)).toEqual({ down: 0, aside: 0 });
		},
	);
});

/** The pages the cheats are laid out for, and whether a finger presses them. */
const CHEAT_PAGES = [
	["a laptop", 1440, 789, false],
	["a small window", 1280, 720, false],
	["an iPad", 1180, 820, true],
	["an iPad held upright", 820, 1180, true],
	["an iPhone held sideways", 844, 390, true],
	["an iPhone", 390, 844, true],
] as const;

describe.each(CHEAT_PAGES)("the cheats on %s", (_, width, height, isTouch) => {
	let isPhone = Math.min(width, height) < 500;

	test.each(["en", "es"] as const)("the menu fits in %s", async (locale) => {
		await page.viewport(width, height);
		for (let refusal of [null, "errand", "hardcore", "fallen"] as const) {
			let menu = (
				<CheatsMenu
					id="cheats"
					t={translatorFor(locale)}
					cheats={noCheats()}
					tricks={{ heads: true, greens: false }}
					refusal={refusal}
					windows={CHEAT_WINDOWS}
				/>
			);
			let { aside, down } = await mount(menu, isTouch);
			expect(aside, String(refusal)).toBe(0);
			if (refusal === null) expect(down).toBe(0);
			let heights = [...document.querySelectorAll("#cheats button")].map((one) => one.clientHeight);
			expect(new Set(heights).size, "every name takes one line").toBe(1);
		}
	});

	test.each(["en", "es"] as const)("the coins, crystals and gems fit in %s", async (locale) => {
		await page.viewport(width, height);
		let bag: Progress["bag"] = { size: "basic", items: [createGems(12_345)] };
		let progress = { bag, coins: 123_456_789, crystals: 123_456_789 };
		for (let refusal of ["full", "errand", null] as const) {
			let t = translatorFor(locale);
			let purse = <PurseWindow id="purse" t={t} progress={progress} refusal={refusal} />;
			expect(await mount(purse, isTouch)).toEqual({ down: 0, aside: 0 });
		}
		for (let button of document.querySelectorAll('#purse button[name="intent"]')) {
			expect(button.scrollWidth, button.textContent).toBeLessThanOrEqual(button.clientWidth);
		}
	});

	test.each(["en", "es"] as const)("the spells fit in %s", async (locale) => {
		await page.viewport(width, height);
		let t = translatorFor(locale);
		let magic = noMagic();
		let lengthOf = (spell: SpellId) => spellName(t, spell).length;
		let longest = [...SPELLS].sort((one, other) => lengthOf(other) - lengthOf(one)).slice(0, 3);
		magic.slots = longest.map((spell) => ({ spell, level: SPELL_LEVEL, uses: 0 }));
		for (let spell of [null, ...SPELLS]) {
			let shelves = (
				<SpellShelves
					id="shelves"
					t={t}
					magic={magic}
					branch={spell === null ? SPELL_ELEMENTS[0]! : SPELLBOOK[spell].element}
					spell={spell}
					device={isTouch ? "touch" : "keyboard"}
				/>
			);
			expect(await mount(shelves, isTouch), String(spell)).toEqual({ down: 0, aside: 0 });
			if (spell === null) continue;
			let book = <SpellWindow id="book" t={t} spell={spell} level={SPELL_LEVEL} magic={magic} />;
			let { aside, down } = await mount(book, isTouch);
			expect(aside, spell).toBe(0);
			if (!isPhone) expect(down, spell).toBe(0);
		}
	});

	test.each(["en", "es"] as const)(
		"the equipment fits in %s",
		async (locale) => {
			await page.viewport(width, height);
			let play = { engine: startGame(7, readyProgress()), t: translatorFor(locale) };
			let forge = new CheatForge({ ...play, update: async () => {} } as unknown as Play);
			play.engine.progress.deepest = 998;
			let desk = { forge };
			let view = () => <CheatForgeView id="forge" play={{ ...play, desk } as unknown as Play} />;
			forge.open();
			for (let part of FORGE_PARTS) {
				await forge.turnTo(part);
				for (let { entries } of forge.groups) {
					for (let { id } of entries) {
						forge.follow(`trade:${id}`);
						if (part === "measure") forge.pickRarity("epic");
						expect(await mount(view(), isTouch), id).toEqual({ down: 0, aside: 0 });
						let piece = document.querySelector<HTMLDialogElement>(`#${CHEAT_WINDOWS.piece}`)!;
						piece.showModal();
						expect(document.activeElement?.getAttribute("value"), id).toBe("cheat-forge-make");
						if (height < 480) {
							expect(piece.scrollHeight - piece.clientHeight, id).toBeLessThanOrEqual(0);
							let { bottom, top } = document.activeElement!.getBoundingClientRect();
							expect(top, id).toBeGreaterThanOrEqual(0);
							expect(bottom, id).toBeLessThanOrEqual(height);
						}
						expect(piece.scrollWidth - piece.clientWidth, id).toBe(0);
						if (!isPhone)
							expect(piece.scrollHeight - piece.clientHeight, id).toBeLessThanOrEqual(0);
					}
				}
			}
		},
		EVERY_PIECE_MS,
	);
});

describe.each([
	["a laptop", 1280, 720, false],
	["an iPhone held sideways", 844, 390, true],
	["an iPhone", 390, 844, true],
] as const)("what is read while playing, large, on %s", (_, width, height, isTouch) => {
	test.each(["en", "es"] as const)("fits whatever they say in %s", async (locale) => {
		await page.viewport(width, height);
		await loadFont();
		let t = translatorFor(locale);
		let tall = 0;
		for (let person of Object.keys(en.people) as PersonId[]) {
			for (let line of [0, 1, 2]) {
				mounted?.cleanup();
				mounted = render(
					<div
						mix={[
							css({
								position: "fixed",
								inset: "0",
								fontFamily: `"${FONT_FAMILY}", monospace`,
								"& h2": { font: "inherit" },
							}),
							ref((node: HTMLDivElement) => fitPage(node, isTouch, true)),
						]}
					>
						<Spoken>
							<SpeechWindow
								t={t}
								speech={{ person, line }}
								raised={false}
								device={isTouch ? "touch" : "keyboard"}
							/>
						</Spoken>
					</div>,
				);
				let box = document.querySelector("[aria-atomic]")!.getBoundingClientRect();
				expect(box.width, person).toBeLessThanOrEqual(width);
				tall = Math.max(tall, box.height);
			}
		}
		expect(tall, "it leaves the character in sight").toBeLessThan(height * 0.55);
	});
});

test.each(CHEAT_PAGES)(
	"a fortune fits in the bag, the chest and the counter on %s",
	async (_, width, height, isTouch) => {
		await page.viewport(width, height);
		let progress = { ...readyProgress(), coins: 12_345_678, crystals: 1_234_567 };
		progress.chest.coins = 12_345_678;
		for (let locale of ["en", "es"] as const) {
			let t = translatorFor(locale);
			let menus = [
				<InventoryMenu
					id="bag"
					t={t}
					progress={progress}
					shards={0}
					pictures={null}
					paint={null}
				/>,
				<ChestMenu id="chest" t={t} progress={progress} says="" />,
				<TradeMenu
					id="counter"
					t={t}
					keeper="Evaristo"
					says=""
					standing={t("economy.bank.saved", { coins: progress.coins })}
					coins={progress.coins}
					crystals={progress.crystals}
					sections={[{ id: "bank", name: "Evaristo", offers: [] }]}
					section="bank"
					isInside
					marks={new Set()}
				/>,
			];
			for (let [index, menu] of menus.entries()) {
				expect((await mount(menu, isTouch)).aside, `${locale} ${index}`).toBe(0);
			}
		}
	},
);

describe.each([
	["a laptop", 1440, 789, false],
	["an iPad", 1180, 820, true],
	["an iPad held upright", 820, 1180, true],
	["an iPhone held sideways", 844, 390, true],
	["an iPhone", 390, 844, true],
	["a small iPhone", 375, 667, true],
] as const)("the chest and the Collection on %s", (_, width, height, isTouch) => {
	test.each(["en", "es"] as const)("fit whole, in %s", async (locale) => {
		await page.viewport(width, height);
		let t = translatorFor(locale);
		let progress = { ...readyProgress(), coins: 12_345_678 };
		progress.economy.home = "mansion";
		for (let kept of [[], SETS.flatMap(piecesOf).map((unique) => makeSetPiece(1, unique, 20))]) {
			progress.chest = { coins: 12_345_678, items: kept };
			let chest = t("belongings.chest.greeting");
			let menu = <ChestMenu id="chest" t={t} progress={progress} says={chest} />;
			expect(await mount(menu, isTouch), `chest ${kept.length}`).toEqual({ down: 0, aside: 0 });
			let greeting = t("belongings.collection.carrying");
			let shelves = <CollectionMenu id="shelves" t={t} progress={progress} says={greeting} />;
			expect(await mount(shelves, isTouch), `${kept.length}`).toEqual({ down: 0, aside: 0 });
		}
		let last = [...document.querySelectorAll<HTMLElement>("[data-offer]")].at(-1)!;
		last.scrollIntoView({ block: "nearest" });
		last.focus();
		let foot = last.querySelector("[data-foot]")!.getBoundingClientRect();
		expect(last.getBoundingClientRect().bottom).toBeLessThanOrEqual(foot.top);
	});
});

/** A small floor with everything the map can mark, which makes its legend the longest there is. */
const MARKED: FloorMap = {
	width: 94,
	height: 60,
	ways: [],
	rooms: MARKS.map((mark, id) => ({
		id,
		state: id === 0 ? "here" : "seen",
		marks: [mark],
		x: (id % 3) * 31,
		y: Math.floor(id / 3) * 20,
		width: 26,
		height: 16,
	})),
};

test.each([
	[1440, 789, false],
	[1180, 820, true],
	[844, 390, true],
	[390, 844, true],
])("the legend of the map lines up on a page of %i by %i", async (width, height, isTouch) => {
	await page.viewport(width, height);
	for (let locale of ["en", "es"] as const) {
		let menu = <MapMenu id="map" t={translatorFor(locale)} floor={9} place="" map={MARKED} />;
		expect((await mount(menu, isTouch)).aside).toBe(0);
		let entries = [...document.querySelectorAll("dialog li")].map((entry) => {
			let box = entry.getBoundingClientRect();
			let text = entry.lastElementChild!.getBoundingClientRect();
			return { left: Math.round(box.left), name: Math.round(text.left), tall: text.height };
		});
		expect(entries).toHaveLength(MARKS.length + 2);
		expect(new Set(entries.map(({ left }) => left)).size).toBe(3);
		expect(new Set(entries.map(({ name }) => name)).size).toBe(3);
		expect(new Set(entries.map(({ tall }) => Math.round(tall))).size).toBe(1);
	}
});
