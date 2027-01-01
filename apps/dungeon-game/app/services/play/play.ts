/**
 * The game running on a page. It joins the rules, the drawings, the sounds and the player's devices,
 * advances everything sixty times a second, and holds the parts the screens read from.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import { isFailure, wrap } from "@sdxc/result";

import type { Game } from "~/app/services/game/engine";
import type { Look } from "~/app/services/game/look";
import type { SpellEvent } from "~/app/services/game/magic/field";
import type { Controls, GameEvent } from "~/app/services/game/types";

import { FIXED_STEP } from "~/app/services/game/balance";
import { KEEPER } from "~/resources/art/keeper";
import { loadFont } from "~/resources/art/pixel-font";

import type { Device } from "./input";
import type { Page } from "./playthrough";
import type { Screen } from "./screen";

import { airOf } from "./air/air-mood";
import { AirPlayer } from "./air/air-player";
import { Bargain } from "./bargain";
import { Belongings } from "./belongings";
import { Bookcase } from "./bookcase";
import { namesIn } from "./boss-bar";
import { CheatDesk } from "./cheat-desk";
import { speakerOf } from "./company-view";
import { spokenNow } from "./company-words";
import { Defeats } from "./defeats";
import { Dresser } from "./dresser";
import { settledText } from "./economy/news";
import { Tidings } from "./economy/tidings";
import { Visit } from "./economy/visit";
import { Effects } from "./effects";
import { Encounters } from "./encounters";
import { Entrance } from "./entrance";
import { FieldGuide } from "./field-guide";
import { FightingChoice } from "./fighting-choice";
import { frontMenu, MenuPad, scrollMenu } from "./focus";
import { switchFullScreen } from "./full-screen";
import { Games } from "./games";
import { HiringDesk } from "./hiring-desk";
import { Improving } from "./improving";
import { Input } from "./input";
import { Keeping } from "./keeping";
import { listen } from "./listeners";
import { MagicSigns } from "./magic-hud";
import { Memorial } from "./memorial";
import { calmAfter, moodOf } from "./music-mood";
import { MusicPlayer } from "./music-player";
import { Notices } from "./notices";
import { keepOffline } from "./offline";
import { aidsOf, wantsVibration } from "./options";
import { Overlay } from "./overlay";
import { fitPage, holdStill } from "./page";
import { placeNames } from "./place-names";
import { Playthrough } from "./playthrough";
import { noteAllies, noteSpells } from "./render/aftermath";
import { Renderer } from "./render/frame";
import { follow } from "./render/settle";
import { titleWriter } from "./rivals";
import { Rumble } from "./rumble";
import { Run } from "./run";
import { Saving } from "./saving";
import { TITLE_ID } from "./screen";
import { Screens } from "./screens";
import { SetBook } from "./set-book";
import { Settings } from "./settings";
import { Showcase } from "./showcase";
import { Sky } from "./sky";
import { SoundPlayer } from "./sound-player";
import { Soundscape } from "./soundscape";
import { SpellPlaces } from "./spell-places";
import { Stage, TOUCH_ONLY } from "./stage";
import { Stash } from "./stash";
import { traitNames } from "./trait-names";
import { verdictNames } from "./verdicts";
import { Version } from "./version";

/** The longest a frame can count for, so a page left in the background does not jump ahead. */
const LONGEST_FRAME = 0.1;

/** The events after which the playthrough is saved, as long as they leave the character out of danger. */
const SAVED_AFTER: ReadonlyArray<GameEvent["kind"]> = [
	"slept",
	"prayed",
	"chosen",
	"registered",
	"rescued",
	"travelled",
	"door",
	"recalled",
	"returned",
	"bestiary-told",
	"street-board",
	"request-answered",
	"request-paid",
	"other-home",
	"other-carried",
	"request-failed",
	"feasted",
	"keepsakes-whole",
	"dined",
];

/** The ones that save it below too, where a save is otherwise up to the player: what a city offers for the night. */
const SAVED_BELOW: ReadonlyArray<GameEvent["kind"]> = ["slept", "prayed"];

/** The game of one page. */
export class Play {
	readonly input = new Input();
	readonly sounds = new SoundPlayer();
	readonly soundscape = new Soundscape(this.sounds);
	readonly music = new MusicPlayer();
	readonly air = new AirPlayer(this.sounds);
	readonly effects = new Effects();
	readonly signs = new MagicSigns();
	readonly rumble = new Rumble();
	readonly dresser = new Dresser();
	readonly settings = new Settings(this.sounds, this.music);
	readonly version = new Version();
	readonly sky = new Sky();
	readonly playthrough: Playthrough;
	readonly screens: Screens;
	readonly notices = new Notices(this);
	readonly defeats = new Defeats(this);
	readonly overlay = new Overlay(this);
	readonly stage = new Stage(this);
	readonly entrance = new Entrance(this);
	/** The way to fight in turn, before the playthrough has a god. */
	readonly fighting = new FightingChoice(this);
	readonly games = new Games(this);
	readonly bargain = new Bargain(this);
	readonly belongings = new Belongings(this);
	readonly guide = new FieldGuide(this);
	readonly improving = new Improving(this);
	readonly stash = new Stash(this);
	readonly bookcase = new Bookcase(this);
	readonly showcase = new Showcase(this);
	readonly hiring = new HiringDesk(this);
	/** The list of spells, where they change buttons. */
	readonly spells = new SpellPlaces(this);
	readonly run = new Run(this);
	readonly memorial = new Memorial(this);
	/** The sets of equipment, as the player reads them. */
	readonly setBook = new SetBook(this);
	readonly saving = new Saving(this);
	/** Asks the browser to keep the games for good. */
	readonly keeping = new Keeping();
	readonly encounters = new Encounters(this);
	readonly visit = new Visit(this);
	readonly tidings = new Tidings(this);
	readonly desk = new CheatDesk(this);
	/** The gamepad in use, as it is in this frame. */
	pad: Gamepad | null = null;
	/** Draws the frames, once the page is in a browser. */
	renderer: Renderer | null = null;
	/** Whether the game's letters are ready, so no text is ever seen in another font. */
	hasFont = false;
	/** Whether the browser refused the whole screen the last time it was asked. */
	isRefused = false;
	#page: Page;
	#menuPad = new MenuPad();
	/** The mode of the browser, which decides whether it is day or night in town. */
	#darkMode: MediaQueryList | null = null;
	/** Seconds of play since the last foe awake, which a fight's music waits for. */
	#calm = Number.POSITIVE_INFINITY;
	/** Seconds played that no step has counted yet. */
	#late = 0;
	/** Whether the player is still to be told of a new version, which waits until they are out of danger. */
	#hasUpdate = false;
	/** Whether the player already knows that the browser refuses to save. */
	#knowsRefusal = false;
	/** Whether the button that closed a menu may still be down, which must not reach the game. */
	#settling = false;

	/** Plays on a page, with every screen it can show in the order they can cover each other. */
	constructor(page: Page, screens: ReadonlyArray<Screen>) {
		this.#page = page;
		this.playthrough = new Playthrough(page);
		this.screens = new Screens(this, screens);
	}

	/** The rules of the playthrough that is open. */
	get engine(): Game {
		return this.playthrough.engine;
	}

	/** Whether there is something to play, and why not. */
	get status(): Playthrough["status"] {
		return this.playthrough.status;
	}

	/** Writes a text in the language in use. */
	get t(): I18n["t"] {
		return this.settings.t;
	}

	/** How to turn the sound on, for the device in use. */
	get silentText(): string {
		return this.t(this.input.device === "touch" ? "title.silentTouch" : "title.silent");
	}

	/** Renders the page again. */
	update(): Promise<unknown> {
		return this.#page.update();
	}

	/** Opens a playthrough with the look of its character. */
	openPlaythrough(next: Game, look: Look): void {
		this.notices.follow(next);
		this.defeats.clear();
		void this.playthrough.open(next, look);
	}

	/** Gives the menus and the words over the game the size of the page, the device and the options. */
	fit(): void {
		let { input, settings, stage } = this;
		if (stage.root === null) return;
		fitPage(stage.root, input.device === "touch", settings.options.words === "large");
	}

	/** Changes the device in use, which a menu shows at once: its rows are taller for a finger. */
	useDevice(device: Device): void {
		if (this.input.device === device && this.overlay.shown.device === device) return;
		this.input.device = device;
		this.fit();
	}

	/** Takes the whole screen or gives it back, and says so when the browser refuses. */
	async changeFullScreen(): Promise<void> {
		this.isRefused = isFailure(await wrap(switchFullScreen));
		void this.update();
	}

	/** Starts everything that needs the browser, with a canvas for the game and one over it for its status. */
	async start(canvas: HTMLCanvasElement, status: HTMLCanvasElement): Promise<void> {
		let { signal } = this.#page;
		let context = canvas.getContext("2d");
		let over = status.getContext("2d");
		if (context === null || over === null) return;
		this.renderer = new Renderer(context, over);
		this.settings.apply(this.settings.options);
		this.effects.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
		this.#darkMode = matchMedia("(prefers-color-scheme: dark)");
		this.stage.take(canvas, signal);
		holdStill(signal);
		listen(this, signal);
		await this.settings.read();
		this.fit();
		this.version.read();
		if (this.version.name !== null) void keepOffline();
		this.version.watch(signal, () => {
			this.#hasUpdate = true;
			void this.update();
		});
		if (matchMedia(TOUCH_ONLY).matches) this.useDevice("touch");
		await loadFont();
		this.hasFont = true;
		await this.entrance.showTitle();

		let last = performance.now();
		let loop = (now: number) => {
			if (signal.aborted) return;
			requestAnimationFrame(loop);
			this.settings.gauge?.begin(now);
			KEEPER.look(now);
			let seconds = Math.min(LONGEST_FRAME, (now - last) / 1000);
			last = now;
			this.#frame(seconds, now / 1000);
			this.settings.gauge?.end();
		};
		requestAnimationFrame(loop);
	}

	/** One frame: reads the devices, advances the engine by whole steps, and draws. */
	#frame(seconds: number, time: number): void {
		let pad = navigator.getGamepads?.().find((one) => one !== null) ?? null;
		this.pad = pad;
		let { controls, pressed } = this.input.read(pad);
		if (pressed.size > 0) this.sounds.unlock(this.#page.signal);
		let dialog = frontMenu();
		if (dialog !== null) {
			this.#late = 0;
			this.#settling = true;
			this.rumble.stop();
			this.engine.magic.drop();
			this.engine.aim.bow.drop();
			let moves = this.#menuPad.read(pad, pressed, seconds);
			let isCode = dialog.id === TITLE_ID && this.desk.hearPad(moves);
			if (!isCode) this.screens.steer(dialog, moves);
			scrollMenu(dialog, pad, seconds);
			this.overlay.refresh(0);
		} else if (this.status === "playing") {
			this.#menuPad.hush(pad);
			this.screens.openPressed(pressed);
			this.#advance(controls, seconds);
			this.screens.openCalled();
			this.#tellRefused();
			this.#tellSettled();
			this.#tellUpdate();
			this.effects.step(this.engine, seconds);
			this.signs.step(seconds);
			this.overlay.refresh(seconds);
			this.defeats.pass(seconds);
		}
		this.sky.step(seconds, this.#darkMode?.matches ?? false);
		this.#playMusic();
		this.stage.refresh();
		this.settings.gauge?.lap("rest");
		this.#draw(time);
		this.settings.gauge?.lap("drawing");
	}

	/** Tells of a new version once, outside the dungeon and after whatever is being told. */
	#tellUpdate(): void {
		if (!this.#hasUpdate || this.engine.place === "floor" || this.notices.current !== null) return;
		this.#hasUpdate = false;
		this.notices.say(() => this.t("notices.update"));
	}

	/** Tells that the browser does not keep what is played, each time it begins to refuse it. */
	#tellRefused(): void {
		let { isRefused } = this.playthrough;
		if (isRefused === this.#knowsRefusal || (isRefused && this.notices.current !== null)) return;
		this.#knowsRefusal = isRefused;
		if (isRefused) this.notices.say(() => this.t("notices.unkept"));
	}

	/** Tells once what an older save had that the game no longer does, and what was given for it. */
	#tellSettled(): void {
		let { progress } = this.engine;
		let { settled } = progress;
		if (settled === null || this.notices.current !== null) return;
		progress.settled = null;
		this.notices.say(() => settledText(this.t, settled));
	}

	/** Advances the rules by whole steps, and tells everyone what happened in them. */
	#advance(controls: Controls, seconds: number): void {
		let { effects, engine, input } = this;
		let frozen = Math.min(seconds, effects.freeze);
		effects.freeze -= frozen;
		this.#late += seconds - frozen;
		let settled = this.#settle(controls);
		if (this.#late >= FIXED_STEP) input.consume();
		this.settings.gauge?.lap("rest");
		engine.aids = aidsOf(this.settings.options);
		while (this.#late >= FIXED_STEP) {
			engine.step(settled);
			follow(engine);
			this.#late -= FIXED_STEP;
		}
		this.settings.gauge?.lap("engine");
		this.#calm = calmAfter(this.#calm, engine, seconds);
		this.#react(engine.takeEvents(), engine.takeSpellEvents());
	}

	/** Shows, tells, sounds, keeps and learns from what happened in the last steps. */
	#react(events: GameEvent[], spells: SpellEvent[]): void {
		let { effects, engine, input, notices, pad, playthrough, run, settings } = this;
		let { magic, progress } = engine;
		let known = progress.magic.slots.flatMap((slot) => slot?.spell ?? []);
		this.soundscape.react(engine, events, { events: spells, field: magic.field, known });
		effects.react(events);
		let isOn = wantsVibration(settings.options);
		this.rumble.react(events, { device: input.device, isOn, pad });
		notices.react(events);
		this.defeats.react(events);
		notices.reactToSpells(spells);
		noteSpells(engine, spells);
		noteAllies(engine, events);
		this.signs.react(spells);
		this.tidings.react(events);
		for (let event of events) {
			if (event.kind === "ended") void run.end();
			let saving = engine.place === "floor" ? SAVED_BELOW : SAVED_AFTER;
			if (saving.includes(event.kind)) playthrough.save();
		}
		if (settings.teacher.watch(engine, events, spells)) settings.keepLessons();
	}

	/** The controls without the button that closed a menu, until it is let go. */
	#settle(controls: Controls): Controls {
		let { dodge, item, left, right, spells = [], swap = false } = controls;
		this.#settling &&= right || left || dodge || item || swap || spells.includes(true);
		if (!this.#settling) return controls;
		return {
			...controls,
			right: false,
			left: false,
			dodge: false,
			item: false,
			swap: false,
			spells: [],
		};
	}

	/**
	 * Plays the music and the air of this moment, lower while the game is paused. No fight is heard once an
	 * only life ended, and no air under its last scene.
	 */
	#playMusic(): void {
		let { air, engine, music, run, screens, sounds } = this;
		let page = { hour: this.sky.hour, isTitle: screens.isOpen(TITLE_ID) };
		let mood = moodOf(engine, run.ending === null ? this.#calm : Infinity, page);
		let how = { isPaused: screens.isPaused, signal: this.#page.signal };
		music.play(sounds.context, mood, how);
		let isCovered = page.isTitle || run.ending !== null;
		air.play(airOf(engine, this.#calm, { isCovered }), how);
	}

	/** Draws the game, except behind the title, which covers all of it. */
	#draw(time: number): void {
		let { effects, engine, playthrough, renderer, screens } = this;
		let { artwork, wardrobe } = playthrough;
		if (artwork === null || wardrobe === null || screens.isOpen(TITLE_ID)) return;
		void playthrough.keepDressed();
		let isTouch = this.input.device === "touch";
		let {
			settings: { tricks },
			signs,
		} = this;
		let names = placeNames(this.t);
		renderer?.draw({
			game: engine,
			artwork,
			wardrobe,
			effects,
			signs,
			names,
			bosses: namesIn(this.t, engine),
			horde: this.t("world.horde"),
			write: (count) => this.t("amounts.whole", { count }),
			traits: traitNames(this.t),
			titles: titleWriter(this.t),
			verdicts: verdictNames(this.t),
			spoken: spokenNow(this.t, speakerOf(engine)),
			isTouch,
			tricks,
			warnings: this.settings.options.colors ?? "usual",
			time,
			hour: this.sky.hour,
		});
	}
}
