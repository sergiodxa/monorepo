/**
 * The playable game: one canvas the engine is drawn on sixty times a second, the prompts and notices
 * over it, and its menus from the title on. It joins the rules, the drawings, the sounds and the player's devices,
 * and keeps the playthrough in the browser.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { systemSeed } from "@sdxc/random";
import { isFailure, isSuccess, wrap } from "@sdxc/result";
import { clientEntry, css, on, ref } from "remix/component";

import type { Dye, Look } from "~/app/services/game/look";
import type { Save } from "~/app/services/game/save";
import type {
	BuildingId,
	Controls,
	GameEvent,
	GearKind,
	Speech,
	TradeId,
} from "~/app/services/game/types";

import { FIXED_STEP, SHOPS_OPEN } from "~/app/services/game/balance";
import { Game as Engine } from "~/app/services/game/engine";
import { TILE } from "~/app/services/game/floor";
import { DEFAULT_LOOK } from "~/app/services/game/look";
import { ATTRIBUTES } from "~/app/services/game/progress";
import { readSave, SAVE_VERSION } from "~/app/services/game/save";
import { TOWN_GROUND } from "~/app/services/game/town";

import type { Artwork, HeroPictures, Wardrobe } from "./artwork";
import type { Device } from "./input";
import type { Language } from "./language";
import type { Options } from "./options";
import type { SoundName } from "./sounds";
import type { Counter, Deal } from "./trade-offers";

import { createArtwork, createWardrobe } from "./artwork";
import { CharacterCreation } from "./character-creation";
import { Effects } from "./effects";
import { frontMenu, MenuPad, steerMenu, steerMenuWithKey } from "./focus";
import { keepPixel, Question } from "./game-dialog";
import { ACTIONS, Hint } from "./hint";
import { Input, PAD } from "./input";
import { chooseLanguage, translatorFor } from "./language";
import { pickLook } from "./look-editor";
import { Notice } from "./notice";
import { DEFAULT_OPTIONS, OPTIONS_KEY, pickOption, readOptions } from "./options";
import { OptionsMenu } from "./options-menu";
import { PauseMenu } from "./pause-menu";
import { EM, FONT_FAMILY, LINE, loadFont } from "./pixel-font";
import { px } from "./pixel-icon";
import { Renderer } from "./renderer";
import { SoundPlayer } from "./sound-player";
import { closedText, isSameSpeech, SpeechWindow } from "./speech";
import { TitleScreen } from "./title-screen";
import { TRADE_INTENT, TradeMenu } from "./trade-menu";
import { countersOf, refusalOf } from "./trade-offers";

/** Where the browser keeps the playthrough. */
const SAVE_KEY = "dungeon-game:save";

const MENU_ID = "pause-menu";

const CREATION_ID = "character-creation";

const TITLE_ID = "title-screen";

const OPTIONS_ID = "options-menu";

/** The question before a new game takes the place of the saved one. */
const ERASE_ID = "erase-game";

/** The question before leaving a trip halfway. */
const LEAVE_ID = "leave-trip";

/** The counter of a keeper, and the question before a purchase that costs a lot. */
const TRADE_ID = "trade-menu";
const BUY_ID = "trade-question";

/** The texts about a piece of gear that is about to break, and about one that broke. */
const GEAR_NOTICES = {
	worn: { sword: "wornSword", armor: "wornArmor", shield: "wornShield" },
	lost: { sword: "lostSword", armor: "lostArmor", shield: "lostShield" },
} as const satisfies Record<string, Record<GearKind, string>>;

/** How long a notice stays, in seconds. */
const NOTICE_TIME = 5;

/**
 * How far down the window the character can stand and still have a speech open at the bottom. The
 * speech takes up to 28% of the page there, and whoever talks may stand a little lower.
 */
const LOWEST_FEET = 0.62;

/** The longest a frame can count for, so a page left in the background does not jump ahead. */
const LONGEST_FRAME = 0.1;

/** The sound of each event, with its volume. */
const EVENT_SOUNDS: Readonly<Partial<Record<GameEvent["kind"], readonly [SoundName, number]>>> = {
	step: ["step", 0.25],
	swing: ["swing", 0.5],
	spin: ["spin", 0.7],
	charged: ["ready", 0.4],
	dodge: ["swing", 0.25],
	hit: ["hit", 0.6],
	stopped: ["armor", 0.5],
	blocked: ["block", 0.5],
	parried: ["parry", 0.7],
	broken: ["break", 0.7],
	shattered: ["shatter", 0.8],
	wounded: ["wound", 0.8],
	tired: ["tired", 0.5],
	shot: ["shot", 0.45],
	fell: ["fall", 0.6],
	crystal: ["crystal", 0.5],
	drank: ["drink", 0.5],
	bag: ["crystal", 0.6],
	slept: ["rest", 0.5],
	prayed: ["prayer", 0.6],
	travelled: ["door", 0.6],
	door: ["house-door", 0.6],
	closed: ["locked-door", 0.6],
	talked: ["talk", 0.4],
	counter: ["talk", 0.4],
	worn: ["worn", 0.6],
	lost: ["ruined", 0.7],
	swapped: ["cursor", 0.4],
	recalling: ["stone-wake", 0.6],
	interrupted: ["stone-cut", 0.6],
	recalled: ["stone-return", 0.6],
	fallen: ["defeat", 0.6],
	arrived: ["arrive", 0.5],
	opened: ["open", 0.6],
	rested: ["rest-camp", 0.5],
};

/** The sound of a step on each ground of the town. A dirt path sounds as the dungeon's floor does. */
const STEP_SOUNDS: Readonly<Partial<Record<string, readonly [SoundName, number]>>> = {
	",": ["step-grass", 0.4],
	f: ["step-grass", 0.4],
	".": ["step-stone", 0.4],
};

/** The events after which the playthrough is saved, as long as they leave the character out of danger. */
const SAVED_AFTER: ReadonlyArray<GameEvent["kind"]> = [
	"slept",
	"prayed",
	"rescued",
	"travelled",
	"door",
	"recalled",
];

namespace Game {
	export interface Props {
		title: string;
		[key: string]: string;
	}
}

/** Renders the game and runs it once the page is in a browser. */
export const Game = clientEntry(import.meta.url, function Game(handle: Handle<Game.Props>) {
	let language: Language = "en";
	let t = translatorFor(language);
	let engine = new Engine(1);
	let look: Look = DEFAULT_LOOK;
	let artwork: Artwork | null = null;
	let wardrobe: Wardrobe | null = null;
	let effects = new Effects();
	let input = new Input();
	let sounds = new SoundPlayer();
	let renderer: Renderer | null = null;
	let status: "loading" | "playing" | "failed" = "loading";
	/** What is on the page now, compared each frame so it only renders on a change. */
	let shown: {
		prompt: string | null;
		speech: Speech | null;
		/** Whether the speech shows at the top, settled as it opens so it stays put until it closes. */
		raised: boolean;
		device: Device;
		hints: boolean;
		silent: boolean;
	} = {
		prompt: null,
		speech: null,
		raised: false,
		device: "keyboard",
		hints: false,
		silent: false,
	};
	let options: Options = DEFAULT_OPTIONS;
	/** Whether the game's letters are ready, so no text is ever seen in another font. */
	let hasFont = false;
	let menuPad = new MenuPad();
	/** The trade under way at a counter: what is open, the color being tried, and what was last said. */
	let trade: {
		building: TradeId;
		section: string;
		color: Dye | null;
		pictures: HeroPictures | null;
		says: () => string;
		/** The purchase waiting for an answer. */
		asked: string | null;
	} | null = null;
	/** Whether the browser keeps a playthrough to continue. */
	let hasSave = false;
	/** The character being created, apart from the saved one until the player begins. */
	let draft: { look: Look; wardrobe: Wardrobe } | null = null;
	/** Whether the button that closed a menu may still be down, which must not reach the game. */
	let settling = false;
	/** Its text is written each time it is shown, so it follows a change of language. */
	let notice: { text: () => string; left: number } | null = null;
	/** Where the character was when the last events were read. */
	let whereabouts = "";
	let attributes = engine.progress.attributes;
	let hadBag = false;
	/** Whether a new character was already told what the town is. */
	let knowsTown = false;
	let late = 0;
	let dressing = 0;

	/** One of the menus, once it is on the page. */
	function dialogOf(id: string): HTMLDialogElement | null {
		return document.querySelector<HTMLDialogElement>(`#${id}`);
	}

	/** Writes the playthrough. A browser that keeps nothing leaves it lasting as long as the page. */
	function save(): void {
		let { progress, seed } = engine;
		let stored = JSON.stringify({ version: SAVE_VERSION, seed, look, progress });
		wrap(() => localStorage.setItem(SAVE_KEY, stored));
	}

	/** The playthrough the browser keeps, or null when there is none it can read. */
	async function stored(): Promise<Save | null> {
		let kept = wrap(() => localStorage.getItem(SAVE_KEY));
		if (isFailure(kept) || kept.data === null) return null;
		let saved = await readSave(kept.data);
		return isSuccess(saved) ? saved.data : null;
	}

	/** Draws the character in the armor of the playthrough. */
	function dress(as: Look): Promise<Wardrobe> {
		return createWardrobe(as, engine.progress.gear.armor?.material);
	}

	/** Opens a playthrough and renders its drawings, keeping the ones already made for its floors. */
	async function open(next: Engine): Promise<void> {
		let known = artwork !== null && engine.seed === next.seed ? artwork : null;
		engine = next;
		attributes = engine.progress.attributes;
		whereabouts = `${engine.place} ${engine.floor}`;
		knowsTown = engine.progress.day > 1 || engine.progress.deepest > 0;
		status = "loading";
		void handle.update();
		let drawn = await wrap(() => Promise.all([known ?? createArtwork(engine.seed), dress(look)]));
		if (handle.signal.aborted || engine !== next) return;
		if (isFailure(drawn)) status = "failed";
		else {
			[artwork, wardrobe] = drawn.data;
			status = "playing";
		}
		void handle.update();
	}

	/** Opens the saved playthrough as it was when it was saved, behind the title. */
	async function load(): Promise<void> {
		let saved = await stored();
		if (saved === null) return;
		hasSave = true;
		look = saved.look;
		void open(new Engine(saved.seed, saved.progress));
	}

	/** Shows the title, with the saved playthrough getting ready behind it. */
	async function showTitle(): Promise<void> {
		await load();
		await handle.update();
		dialogOf(TITLE_ID)?.showModal();
	}

	/** Opens the screen that creates a character. The saved playthrough stays until it begins. */
	async function create(): Promise<void> {
		if (draft !== null) return;
		let dressed = await wrap(() => createWardrobe(DEFAULT_LOOK));
		if (isFailure(dressed) || draft !== null) return;
		draft = { look: DEFAULT_LOOK, wardrobe: dressed.data };
		await handle.update();
		dialogOf(ERASE_ID)?.close();
		dialogOf(CREATION_ID)?.showModal();
	}

	/** Begins with the character just created, which takes the place of the saved playthrough. */
	function begin(): void {
		if (draft === null) return;
		look = draft.look;
		dialogOf(CREATION_ID)?.close();
		draft = null;
		let next = new Engine(systemSeed());
		void open(next);
		save();
		hasSave = true;
		play();
	}

	/** Leaves the title for the game. */
	function play(): void {
		dialogOf(TITLE_ID)?.close();
		if (sounds.blocked && options.volume > 0) say(() => t("title.silent"));
	}

	/** Goes one screen back from a menu; the title is the first one. */
	function goBack(dialog: HTMLDialogElement): void {
		if (dialog.id === TITLE_ID) return;
		dialog.close();
		if (dialog.id === TRADE_ID) {
			engine.closeTrade();
			trade = null;
			void handle.update();
		}
		if (dialog.id !== CREATION_ID) return;
		draft = null;
		void handle.update();
	}

	/** Leaves the playthrough, which goes back to how it was saved, for the title. */
	function leave(): void {
		dialogOf(LEAVE_ID)?.close();
		dialogOf(MENU_ID)?.close();
		notice = null;
		void showTitle();
	}

	/** What the keeper at the counter offers now. */
	function countersNow(): Counter[] {
		if (trade === null) return [];
		let { building, color } = trade;
		return countersOf(building, { t, progress: engine.progress, look, color });
	}

	/** Opens the menu of the counter the character is at, with the keeper's greeting. */
	async function openTrade(building: TradeId): Promise<void> {
		input.clear();
		trade = {
			building,
			section: building === "smith" ? "repair" : building,
			color: look.paint,
			pictures: picturesOf(wardrobe),
			says: () => t(`trade.keepers.${building}.greeting`),
			asked: null,
		};
		await handle.update();
		dialogOf(TRADE_ID)?.showModal();
	}

	/** The character as the armor worn leaves them, or null until they are drawn. */
	function picturesOf(from: Wardrobe | null): HeroPictures | null {
		return (engine.progress.gear.armor === null ? from?.bare : from?.armored) ?? null;
	}

	/** Asks before a purchase that costs a lot, and does any other offer at once. */
	async function press(id: string): Promise<void> {
		let deal = dealOf(id);
		if (trade === null || deal === undefined) return;
		if (deal.ask === undefined || deal.reason !== null) {
			void carryOut(deal);
			return;
		}
		trade.asked = id;
		await handle.update();
		dialogOf(BUY_ID)?.showModal();
	}

	/** The offer with an id, whichever part of the counter it is in. */
	function dealOf(id: string | null): Deal | undefined {
		return countersNow()
			.flatMap(({ offers }) => offers)
			.find((offer) => offer.id === id);
	}

	/** Does an offer and keeps the playthrough, or has the keeper say why it cannot be done. */
	async function carryOut(deal: Deal): Promise<void> {
		if (trade === null) return;
		let { building } = trade;
		let worn = engine.progress.gear.armor?.material;
		let done = deal.run(engine.progress);
		if (isFailure(done)) {
			let { reason } = done.error;
			sounds.play("refuse", 0.5);
			trade.says = () => refusalOf(t, building, reason);
			void handle.update();
			return;
		}
		sounds.play(deal.sound, 0.6);
		trade.says = () => dealOf(deal.id)?.thanks ?? deal.thanks;
		let isDressed = done.data === look && worn === engine.progress.gear.armor?.material;
		look = done.data;
		save();
		void handle.update();
		if (isDressed) return;
		let turn = ++dressing;
		let dressed = await wrap(() => dress(look));
		if (turn !== dressing || isFailure(dressed)) return;
		wardrobe = dressed.data;
		if (trade !== null) trade.pictures = picturesOf(wardrobe);
		void handle.update();
	}

	/** Opens another part of the counter, with the pointer on its first offer unless it is on the parts. */
	async function openSection(section: string): Promise<void> {
		if (trade === null) return;
		trade.section = section;
		sounds.play("cursor", 0.3);
		await handle.update();
		let dialog = dialogOf(TRADE_ID);
		if (document.activeElement?.closest("[data-tabs]") !== null) return;
		dialog?.querySelector<HTMLElement>("[data-offer]")?.focus();
	}

	/** Shows the armor in a color before paying for it. */
	async function tryColor(color: Dye): Promise<void> {
		if (trade === null) return;
		trade.color = color;
		void handle.update();
		let turn = ++dressing;
		let dressed = await wrap(() => dress({ ...look, paint: color }));
		if (turn !== dressing || isFailure(dressed) || trade === null) return;
		trade.pictures = picturesOf(dressed.data);
		void handle.update();
	}

	/** Applies the options to the sound and to every text, in the browser's language until one is picked. */
	function applyOptions(next: Options): void {
		options = next;
		sounds.volume = options.volume;
		language = options.language ?? chooseLanguage(navigator.languages);
		t = translatorFor(language);
		document.documentElement.lang = language;
	}

	/** Shows a notice for a few seconds. */
	function say(text: () => string): void {
		notice = { text, left: NOTICE_TIME };
		void handle.update();
	}

	/** The notice of an event, or null for the ones that speak for themselves. */
	function noticeOf({ kind, piece }: GameEvent): (() => string) | null {
		switch (kind) {
			case "worn":
			case "lost": {
				if (piece === undefined) return null;
				let key = GEAR_NOTICES[kind][piece];
				return () => t(`notices.${key}`);
			}
			case "recalling":
			case "interrupted":
			case "recalled":
				return () => t(`notices.${kind}`);
			case "slept": {
				let { day } = engine.progress;
				return () => t("notices.slept", { day });
			}
			case "unmoved":
				return () => t("notices.unmoved");
			case "bag":
				return () => t("notices.bag");
			case "opened":
				return () => t("notices.opened");
			case "rested":
				return () => t("notices.rested");
			case "arrived": {
				let { floor, room } = engine;
				let hasFire = room.fixtures.some((fixture) => fixture.kind === "campfire");
				return () => t(hasFire ? "notices.camp" : "notices.floor", { floor });
			}
			case "closed": {
				let building = engine.nearby()?.building;
				if (building === undefined || building === "home") return null;
				return () => closedText(t, building);
			}
			case "door":
				if (knowsTown || engine.place !== "town") return null;
				knowsTown = true;
				return () => t("notices.town");
			case "rescued": {
				let key = hadBag ? ("notices.rescuedBag" as const) : ("notices.rescued" as const);
				return () => t(key);
			}
			case "prayed": {
				let grown = ATTRIBUTES.filter(
					(name) => engine.progress.attributes[name] > attributes[name],
				);
				let list = () => grown.map((name) => `${t(`attributes.${name}`)} ▲`).join(", ");
				return () => t("notices.grew", { list: list() });
			}
			default:
				return null;
		}
	}

	/** Whether the character can go in through a building's door. */
	function isOpen(building: BuildingId | undefined): boolean {
		if (building === "home") return true;
		return SHOPS_OPEN && (building === "guild" || building === "smith" || building === "shop");
	}

	/** What the button does next to who or what is near, or null when there is nothing to use. */
	function promptText(): string | null {
		if (engine.listener() !== null) return t("prompts.talk");
		let kind = engine.nearby()?.kind;
		if (kind === undefined) return null;
		let { floor } = engine;
		if (kind === "stairs-down" && floor > 0) return t("prompts.deeper", { floor: floor + 1 });
		if (kind === "stairs-up" && floor > 1) return t("prompts.shallower", { floor: floor - 1 });
		if (kind === "door") {
			if (engine.place !== "town") return t("prompts.exit");
			return t(isOpen(engine.nearby()?.building) ? "prompts.enter" : "prompts.knock");
		}
		if (kind === "counter") {
			let { building } = engine;
			return building === null
				? null
				: t("prompts.counter", { name: t(`trade.keepers.${building}.name`) });
		}
		return t(`prompts.${kind}`);
	}

	/**
	 * The sound of an event. A bat that starts its swoop is heard by its wings, and a step in the town
	 * by the ground it lands on.
	 */
	function soundOf({ kind, x, y }: GameEvent): readonly [SoundName, number] | undefined {
		if (kind === "step" && engine.place === "town") {
			let ground = TOWN_GROUND[Math.floor(y / TILE)]?.[Math.floor(x / TILE)] ?? "";
			return STEP_SOUNDS[ground] ?? EVENT_SOUNDS.step;
		}
		let isSwoop = engine.room.foes.some(
			(foe) =>
				foe.species === "bat" &&
				foe.action.kind === "charge" &&
				Math.hypot(foe.x - x, foe.y - y) < 12,
		);
		return kind === "swing" && isSwoop ? ["flap", 0.5] : EVENT_SOUNDS[kind];
	}

	/**
	 * Sounds, shows and saves what happened in the last steps. A notice is about the place it was given
	 * in, so moving to another one clears it before the new place says anything.
	 */
	function react(events: GameEvent[]): void {
		effects.react(events);
		let now = `${engine.place} ${engine.floor}`;
		if (now !== whereabouts && notice !== null) {
			notice = null;
			void handle.update();
		}
		whereabouts = now;
		for (let event of events) {
			let { kind } = event;
			let sound = soundOf(event);
			if (sound !== undefined) sounds.play(...sound);
			if (kind === "fallen") hadBag = engine.progress.bags.length > 0;
			let text = noticeOf(event);
			if (text !== null) say(text);
			if (kind === "prayed") attributes = engine.progress.attributes;
			if (engine.place !== "floor" && SAVED_AFTER.includes(kind)) save();
		}
	}

	/** Renders the prompts again only when one of them changed. */
	function refresh(seconds: number): void {
		if (notice !== null) {
			notice.left -= seconds;
			if (notice.left <= 0) {
				notice = null;
				void handle.update();
			}
		}
		let { speech } = engine;
		let isLow = (renderer?.depthOf(engine) ?? 0) > LOWEST_FEET;
		let next = {
			prompt: promptText(),
			speech,
			raised: speech !== null && (shown.speech === null ? isLow : shown.raised),
			device: input.device,
			hints: engine.place === "home" && engine.progress.day === 1 && frontMenu() === null,
			silent: sounds.blocked && options.volume > 0,
		};
		let same =
			next.prompt === shown.prompt &&
			isSameSpeech(next.speech, shown.speech) &&
			next.device === shown.device &&
			next.hints === shown.hints &&
			next.silent === shown.silent;
		if (same) return;
		shown = next;
		void handle.update();
	}

	/** Moves around the menu in front with the gamepad. */
	function steer(dialog: HTMLDialogElement, moves: ReadonlySet<number>): void {
		let isStart = moves.has(PAD.options);
		if (moves.has(PAD.circle) || (isStart && dialog.id === MENU_ID)) goBack(dialog);
		else if (isStart && dialog.id === TITLE_ID) steerMenu(dialog, new Set([PAD.cross]));
		else steerMenu(dialog, moves);
	}

	/** The controls without the button that closed a menu, until it is let go. */
	function settle(controls: Controls): Controls {
		let { attack, block, dodge, item, swap = false } = controls;
		settling &&= attack || block || dodge || item || swap;
		if (!settling) return controls;
		return { ...controls, attack: false, block: false, dodge: false, item: false, swap: false };
	}

	/** One frame: reads the devices, advances the engine by whole steps, and draws. */
	function frame(seconds: number, time: number): void {
		let pad = navigator.getGamepads?.().find((one) => one !== null) ?? null;
		let { controls, pressed } = input.read(pad);
		if (pressed.size > 0) sounds.unlock(handle.signal);
		let dialog = frontMenu();
		if (dialog !== null) {
			late = 0;
			settling = true;
			steer(dialog, menuPad.read(pad, pressed, seconds));
			refresh(0);
		} else if (status === "playing") {
			menuPad.hush(pad);
			if (pressed.has(PAD.options)) void pause();
			let frozen = Math.min(seconds, effects.freeze);
			effects.freeze -= frozen;
			late += seconds - frozen;
			let settled = settle(controls);
			if (late >= FIXED_STEP) input.consume();
			while (late >= FIXED_STEP) {
				engine.step(settled);
				late -= FIXED_STEP;
			}
			react(engine.takeEvents());
			if (engine.trading !== null && trade === null) void openTrade(engine.trading);
			effects.step(engine, seconds);
			refresh(seconds);
		}
		if (artwork !== null && wardrobe !== null && dialogOf(TITLE_ID)?.open !== true) {
			renderer?.draw({ game: engine, artwork, wardrobe, effects, time });
		}
	}

	/** Opens the menu, which holds the game still while it is open. */
	async function pause(): Promise<void> {
		if (status !== "playing" || frontMenu() !== null) return;
		input.clear();
		await handle.update();
		dialogOf(MENU_ID)?.showModal();
	}

	/** Starts everything that needs the browser. */
	async function start(canvas: HTMLCanvasElement): Promise<void> {
		let { signal } = handle;
		let context = canvas.getContext("2d");
		if (context === null) return;
		renderer = new Renderer(context);
		applyOptions(options);
		effects.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

		let box = canvas.closest<HTMLElement>("[data-stage]");
		if (box !== null) {
			let observer = new ResizeObserver(() => {
				let size = { width: box.clientWidth, height: box.clientHeight };
				renderer?.resize(size, window.devicePixelRatio);
			});
			observer.observe(box);
			signal.addEventListener("abort", () => observer.disconnect());
		}
		let unlock = () => sounds.unlock(signal);
		window.addEventListener("pointerdown", unlock, { signal });
		window.addEventListener("gamepadconnected", unlock, { signal });
		window.addEventListener("keydown", (event) => onKeyDown(event, unlock), { signal });
		window.addEventListener("keyup", (event) => input.release(event.code), { signal });
		window.addEventListener(
			"blur",
			() => {
				input.clear();
				void pause();
			},
			{ signal },
		);

		let kept = wrap(() => localStorage.getItem(OPTIONS_KEY));
		applyOptions(await readOptions(isSuccess(kept) ? kept.data : null));
		await loadFont();
		hasFont = true;
		await showTitle();

		let last = performance.now();
		let loop = (now: number) => {
			if (signal.aborted) return;
			frame(Math.min(LONGEST_FRAME, (now - last) / 1000), now / 1000);
			last = now;
			requestAnimationFrame(loop);
		};
		requestAnimationFrame(loop);
	}

	/**
	 * Gives the game its keys, leaving the browser's shortcuts and the open menu alone. Enter presses
	 * once each time it goes down, so holding it stops at the screen it opened.
	 */
	function onKeyDown(event: KeyboardEvent, unlock: () => void): void {
		unlock();
		if (event.metaKey || event.ctrlKey || event.altKey) return;
		let dialog = frontMenu();
		if (dialog !== null) {
			input.device = "keyboard";
			let isHeld = event.repeat && event.key === "Enter";
			let isOwn = isHeld || event.code === "Escape" || steerMenuWithKey(dialog, event.code);
			if (isOwn) event.preventDefault();
			if (event.code === "Escape" && !event.repeat) goBack(dialog);
			return;
		}
		if (event.code === "Escape") {
			event.preventDefault();
			void pause();
			return;
		}
		if (event.repeat || input.press(event.code)) event.preventDefault();
	}

	/**
	 * Applies a change of the options, and keeps them. It listens on the way down to the control, while
	 * the control still has the value the player gave it.
	 */
	function onInput(event: Event): void {
		let field = event.target;
		if (!(field instanceof HTMLInputElement)) return;
		let next = pickOption(options, field);
		if (next === options) return;
		applyOptions(next);
		wrap(() => localStorage.setItem(OPTIONS_KEY, JSON.stringify(options)));
		sounds.play("ready", 0.4);
		void handle.update();
	}

	/** Applies a choice of the character being created. */
	async function onChange(event: Event): Promise<void> {
		let field = event.target;
		if (!(field instanceof HTMLInputElement)) return;
		if (field.name === "section") void openSection(field.value);
		if (field.name === "paint") void tryColor(field.value as Dye);
		if (draft === null) return;
		let next = pickLook(draft.look, field.name, field.value);
		if (next === draft.look) return;
		let before = draft;
		draft = { ...before, look: next };
		let turn = ++dressing;
		let dressed = await wrap(() => createWardrobe(next));
		if (turn !== dressing || isFailure(dressed) || draft === null) return;
		draft = { look: next, wardrobe: dressed.data };
		void handle.update();
	}

	/**
	 * Answers the buttons of the menus, and takes the pointer to any other control the mouse presses:
	 * Safari leaves the focus where it was, and the arrows go on from the focus. A double click counts
	 * once, so its second half never answers the screen the first one opened.
	 */
	function onClick(event: Event): void {
		if (event.isTrusted && event.target instanceof HTMLInputElement) event.target.focus();
		let button = event.target instanceof Element ? event.target.closest("button") : null;
		if (button === null || (event instanceof MouseEvent && event.detail > 1)) return;
		if (button.value.startsWith(TRADE_INTENT)) {
			void press(button.value.slice(TRADE_INTENT.length));
			return;
		}
		sounds.play("accept", 0.4);
		if (button.name !== "intent") return;
		let dialog = button.closest("dialog");
		switch (button.value) {
			case "continue":
				play();
				break;
			case "new":
				void create();
				break;
			case "begin":
				begin();
				break;
			case "leave":
				leave();
				break;
			case "buy": {
				let deal = dealOf(trade?.asked ?? null);
				dialogOf(BUY_ID)?.close();
				if (deal !== undefined) void carryOut(deal);
				break;
			}
			default:
				if (dialog !== null) goBack(dialog);
		}
	}

	/**
	 * Keeps the focus of a menu where it is when the mouse presses an empty place, or presses again as
	 * the second half of a double click, so the arrows always have a place to go on from.
	 */
	function onMouseDown(event: MouseEvent): void {
		if (!(event.target instanceof Element) || event.target.closest("dialog") === null) return;
		let isControl = event.target.closest("button, label, input") !== null;
		if (!isControl || (event.detail > 1 && event.target.closest("button") !== null)) {
			event.preventDefault();
		}
	}

	/** Sounds the pointer of a menu as it moves. */
	function onFocus(event: Event): void {
		if (event.target instanceof Element && event.target.matches("dialog *")) {
			sounds.play("cursor", 0.3);
		}
	}

	return () => {
		let { title } = handle.props;
		let stick = t("controls.stick");
		let { device, hints, prompt, raised, silent, speech } = shown;
		let counters = countersNow();
		let question = dealOf(trade?.asked ?? null)?.ask;
		return (
			<div
				mix={[
					css({
						position: "fixed",
						inset: "0",
						overflow: "hidden",
						background: "#06050f",
						color: "#f0ecff",
						fontFamily: `"${FONT_FAMILY}", monospace`,
						fontSize: px(EM),
						lineHeight: px(LINE.above + LINE.below),
						fontSynthesis: "none",
						textShadow: `${px(1)} ${px(1)} 0 #0a0818`,
						userSelect: "none",
					}),
					ref((node: HTMLDivElement, signal) => keepPixel(node, signal)),
					on("change", (event) => void onChange(event)),
					on("input", (event) => onInput(event), true),
					on("click", (event) => onClick(event)),
					on("mousedown", (event) => onMouseDown(event)),
					on("focusin", (event) => onFocus(event)),
				]}
			>
				<h1
					mix={css({
						position: "absolute",
						inlineSize: "1px",
						blockSize: "1px",
						overflow: "hidden",
						clipPath: "inset(50%)",
					})}
				>
					{title}
				</h1>
				<div data-stage mix={css({ position: "absolute", inset: "0", overflow: "hidden" })}>
					<canvas
						role="img"
						aria-label="Dungeon"
						mix={[
							css({ display: "block", imageRendering: "pixelated" }),
							ref((node: HTMLCanvasElement) => void start(node)),
						]}
					/>
				</div>
				<div
					role="status"
					hidden={!hasFont}
					mix={css({
						position: "absolute",
						insetInline: "0",
						insetBlockStart: "round(24%, 1px)",
						pointerEvents: "none",
					})}
				>
					{status === "playing" && notice === null ? null : (
						<Notice>
							{status === "playing" ? notice?.text() : null}
							{status === "loading" ? t("loading") : null}
							{status === "failed" ? t("failed") : null}
						</Notice>
					)}
				</div>
				<footer
					mix={css({
						position: "absolute",
						insetInline: "0",
						insetBlockEnd: px(2),
						pointerEvents: "none",
					})}
				>
					<SpeechWindow t={t} speech={speech} raised={raised} device={device} />
					{prompt === null || speech !== null || status !== "playing" ? null : (
						<Notice>
							<Hint action="dodge" device={device} stick={stick}>
								{prompt}
							</Hint>
						</Notice>
					)}
					{hints && speech === null ? (
						<Notice quiet>
							<div
								mix={css({
									display: "flex",
									flexWrap: "wrap",
									gap: `${px(3)} ${px(10)}`,
									"@media (hover: none) and (pointer: coarse)": { display: "none" },
								})}
							>
								{ACTIONS.map((action) => (
									<Hint key={action} action={action} device={device} stick={stick}>
										{t(`controls.${action}`)}
									</Hint>
								))}
							</div>
							<p
								mix={css({
									margin: "0",
									display: "none",
									"@media (hover: none) and (pointer: coarse)": { display: "block" },
								})}
							>
								{t("controls.touch")}
							</p>
						</Notice>
					) : null}
				</footer>
				<TitleScreen
					id={TITLE_ID}
					t={t}
					look={look}
					hasSave={hasSave}
					optionsId={OPTIONS_ID}
					eraseId={ERASE_ID}
					silent={silent}
					muted={options.volume === 0}
				/>
				<PauseMenu
					id={MENU_ID}
					t={t}
					progress={engine.progress}
					muted={options.volume === 0}
					pictures={picturesOf(wardrobe)}
					optionsId={OPTIONS_ID}
					leaveId={engine.place === "floor" ? LEAVE_ID : null}
				/>
				<OptionsMenu id={OPTIONS_ID} t={t} device={device} options={options} language={language} />
				<Question
					id={ERASE_ID}
					title={t("title.erase")}
					note={t("title.eraseNote")}
					cancel={t("title.cancel")}
					confirm={t("title.eraseConfirm")}
					intent="new"
				/>
				<Question
					id={LEAVE_ID}
					title={t("menu.leaveTitle")}
					note={t("menu.leaveNote")}
					cancel={t("menu.resume")}
					confirm={t("menu.leave")}
					intent="leave"
				/>
				{trade === null ? null : (
					<TradeMenu
						id={TRADE_ID}
						t={t}
						keeper={t(`trade.keepers.${trade.building}.name`)}
						says={trade.says()}
						coins={engine.progress.coins}
						crystals={trade.building === "guild" ? engine.progress.crystals : undefined}
						sections={counters}
						section={trade.section}
						paint={
							trade.section === "paint"
								? { value: trade.color, pictures: trade.pictures }
								: undefined
						}
					/>
				)}
				<Question
					id={BUY_ID}
					title={question?.title ?? ""}
					note={question?.note ?? ""}
					cancel={t("trade.cancel")}
					confirm={t("trade.confirm")}
					intent="buy"
				/>
				{draft === null ? null : (
					<CharacterCreation id={CREATION_ID} t={t} look={draft.look} wardrobe={draft.wardrobe} />
				)}
			</div>
		);
	};
});
