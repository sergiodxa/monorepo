/**
 * Creating a character as a player does it, with a gamepad, a mouse and a finger: a part opens on the option in
 * use, moving tries options on, pressing keeps one, and going back drops the rest. It also fits every page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";
import type { RenderResult } from "remix/component/test";

import { css, on, ref } from "remix/component";
import { render } from "remix/component/test";
import { afterEach, describe, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import type { Device } from "~/app/services/play/input";
import type { Language } from "~/app/services/play/language";
import type { Play } from "~/app/services/play/play";

import { Dresser } from "~/app/services/play/dresser";
import { Entrance } from "~/app/services/play/entrance";
import { PAD } from "~/app/services/play/input";
import { translatorFor } from "~/app/services/play/language";
import { LOOK_PARTS } from "~/app/services/play/look-parts";
import { onChange, onClick, onFocus, onMouseDown } from "~/app/services/play/menu-events";
import { fitPage } from "~/app/services/play/page";
import { Screens } from "~/app/services/play/screens";
import { EM, FONT_FAMILY, LINE, loadFont } from "~/resources/art/pixel-font";

import { px } from "./pixel-icon";
import { CREATION_SCREEN } from "./screens/creation";

/** The screen the current test mounted, unmounted after it. */
let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

/** The screen open in a page, with what a test does to it and asks about it. */
interface Opened {
	entrance: Entrance;
	dialog: HTMLDialogElement;
	/** Presses buttons of the gamepad one after another, letting the page answer each. */
	press: (...buttons: number[]) => Promise<void>;
	/** What the pointer is on: the value of an option, the name of a switch, or what a button says. */
	at: () => string | undefined;
}

/** The screen on a page that renders again whenever the game asks. */
function Playing(handle: Handle<{ play: Play; onReady: (update: Play["update"]) => void }>) {
	let { View, id } = CREATION_SCREEN;
	handle.props.onReady(() => handle.update());
	return () => <View id={id} play={handle.props.play} />;
}

/** Opens the screen as the game does, with its letters and its answers to every device. */
async function open(device: Device = "gamepad", language: Language = "es"): Promise<Opened> {
	await loadFont();
	let parts = {
		t: translatorFor(language),
		dresser: new Dresser(),
		input: { device },
		overlay: { shown: { device } },
		sounds: { play: vi.fn() },
		update: () => Promise.resolve<unknown>(null),
	};
	let play = parts as unknown as Play;
	let entrance = new Entrance(play);
	let screens = new Screens(play, [CREATION_SCREEN]);
	Object.assign(play, { entrance, screens });
	await entrance.prepare();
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
				ref((node: HTMLDivElement) => fitPage(node, device === "touch")),
				on("change", (event) => onChange(event, play)),
				on("click", (event) => onClick(event, play)),
				on("mousedown", (event) => onMouseDown(event, play)),
				on("focusin", (event) => onFocus(event, play)),
			]}
		>
			<Playing play={play} onReady={(update) => (parts.update = update)} />
		</div>,
	);
	let dialog = mounted.container.querySelector("dialog")!;
	dialog.showModal();
	return {
		entrance,
		dialog,
		press: async (...buttons) => {
			for (let button of buttons) {
				screens.steer(dialog, new Set([button]));
				await play.update();
				await Promise.resolve();
			}
		},
		at: () => {
			let now = document.activeElement;
			if (now instanceof HTMLInputElement) return now.name;
			return now instanceof HTMLButtonElement ? (now.dataset.value ?? now.value) : undefined;
		},
	};
}

describe("with a gamepad", () => {
	test("goes down the list, whose options stay in sight and out of the way", async () => {
		await page.viewport(1280, 800);
		let { at, dialog, press } = await open();
		expect(at()).toBe("look-part:hair");

		await press(PAD.down);
		expect(at()).toBe("look-part:hairColor");
		expect(dialog.querySelector("[role=radiogroup]")?.getAttribute("aria-label")).toBe(
			"Color de pelo",
		);
		await press(...LOOK_PARTS.map(() => PAD.down));
		expect(at()).toBe("restore");
		await press(PAD.down, PAD.down, PAD.down);
		expect(at()).toBe("back");
	});

	test("opens a part on the option in use, tries on by moving and keeps by pressing", async () => {
		await page.viewport(1280, 800);
		let { at, entrance, press } = await open();
		await press(PAD.cross);
		expect(at()).toBe("tousled");
		expect(entrance.draft).toMatchObject({ isOpen: true, look: { hair: "tousled" } });

		await press(PAD.right);
		expect(at()).toBe("cropped");
		expect(entrance.draft).toMatchObject({ look: { hair: "tousled" }, tried: { hair: "cropped" } });

		await press(PAD.down, PAD.cross);
		expect(at()).toBe("bald");
		expect(entrance.draft).toMatchObject({ isOpen: true, look: { hair: "bald" }, tried: null });
	});

	test("goes back to the row of the part without what was only tried on, and then leaves", async () => {
		await page.viewport(1280, 800);
		let { at, dialog, entrance, press } = await open();
		await press(PAD.down, PAD.cross, PAD.down, PAD.right);
		expect(entrance.draft?.tried).not.toBeNull();
		let { look } = entrance.draft!;

		await press(PAD.circle);
		expect(at()).toBe("look-part:hairColor");
		expect(entrance.draft).toMatchObject({ isOpen: false, look, tried: null });
		expect(dialog.open).toBe(true);

		await press(PAD.circle);
		expect(dialog.open).toBe(false);
		expect(entrance.draft).toBeNull();
	});

	test("keeps to the options of the part, whatever the direction", async () => {
		await page.viewport(1280, 800);
		let { at, press } = await open();
		await press(PAD.cross, PAD.left, PAD.up);
		expect(at()).toBe("tousled");
		await press(...Array.from({ length: 8 }, () => PAD.down));
		expect(at()).toBe("locs");
	});

	test("switches the details that go with anything, without what was tried on before them", async () => {
		await page.viewport(1280, 800);
		let { at, entrance, press } = await open();
		await press(...Array.from({ length: 6 }, () => PAD.down), PAD.cross, PAD.down);
		expect(entrance.draft?.tried?.mark).toBe("glasses");

		await press(PAD.down);
		expect(at()).toBe("earrings");
		expect(entrance.draft).toMatchObject({ isOpen: true, tried: null });
		await press(PAD.cross);
		expect(entrance.draft?.look).toMatchObject({ earrings: true, mark: "none" });
		await press(PAD.cross);
		expect(entrance.draft?.look.earrings).toBe(false);
	});

	test("turns the character from the list, and stays on its row", async () => {
		await page.viewport(1280, 800);
		let { at, entrance, press } = await open();
		await press(PAD.right);
		expect(entrance.draft?.facing).toBe("right");
		await press(PAD.left, PAD.left);
		expect(entrance.draft?.facing).toBe("left");
		expect(at()).toBe("look-part:hair");
	});
});

test("faces the player while they choose, and turns on its own on the list", async () => {
	await page.viewport(1280, 800);
	let { dialog, press } = await open();
	let figure = dialog.querySelector<HTMLCanvasElement>("fieldset canvas")!;
	/** How many different drawings of the character show in the time a whole turn takes. */
	let countSides = async () => {
		let seen = new Set<string>();
		for (let look = 0; look < 14; look += 1) {
			seen.add(figure.toDataURL());
			await new Promise((resolve) => setTimeout(resolve, 400));
		}
		return seen.size;
	};
	expect(await countSides()).toBeGreaterThan(1);
	await press(PAD.cross);
	await new Promise((resolve) => setTimeout(resolve, 100));
	expect(await countSides()).toBe(1);
}, 30_000);

describe("with a mouse", () => {
	test("tries on what it is over, and goes back to the one in use when it leaves", async () => {
		await page.viewport(1280, 800);
		let { at, dialog, entrance } = await open("keyboard");
		await userEvent.click(dialog.querySelector('[value="look-part:hair"]')!);
		await expect.poll(at).toBe("tousled");
		await userEvent.hover(dialog.querySelector('[data-value="afro"]')!);
		await expect.poll(() => entrance.draft?.tried?.hair).toBe("afro");

		await userEvent.hover(dialog.querySelector('[value="begin"]')!);
		await expect.poll(() => entrance.draft?.tried?.hair ?? "tousled").toBe("tousled");
		expect(entrance.draft?.isOpen).toBe(true);
		await userEvent.click(dialog.querySelector('[data-value="afro"]')!);
		await expect.poll(() => entrance.draft?.look.hair).toBe("afro");
	});

	test("switches a detail with one press, wherever the pointer was", async () => {
		await page.viewport(1280, 800);
		let { dialog, entrance } = await open("keyboard");
		await userEvent.hover(dialog.querySelector('[value="look-part:mark"]')!);
		await expect.poll(() => entrance.draft?.part).toBe("mark");
		let lineOf = (name: string) => dialog.querySelector(`label:has([name="${name}"])`)!;
		await userEvent.click(lineOf("earrings"));
		await expect.poll(() => entrance.draft?.look.earrings).toBe(true);
		await userEvent.hover(dialog.querySelector('[data-value="patch"]')!);
		await expect.poll(() => entrance.draft?.tried?.mark).toBe("patch");

		await userEvent.click(lineOf("streak"));
		await expect.poll(() => entrance.draft?.look.streak).toBe(true);
		expect(dialog.querySelector<HTMLInputElement>('[name="streak"]')?.checked).toBe(true);
		expect(entrance.draft).toMatchObject({ look: { earrings: true, mark: "none" }, tried: null });
	});

	test("opens a part by pressing one of its options while they are dimmed", async () => {
		await page.viewport(1280, 800);
		let { at, dialog, entrance } = await open("keyboard");
		await userEvent.click(dialog.querySelector('[data-value="bun"]')!);

		await expect.poll(() => entrance.draft?.look.hair).toBe("bun");
		expect(entrance.draft?.isOpen).toBe(true);
		expect(at()).toBe("bun");
	});
});

/** Checks that everything to press in sight is inside the page and as large as a finger needs. */
function expectWithinReach(dialog: HTMLDialogElement, width: number, height: number): void {
	expect(dialog.scrollHeight).toBe(dialog.clientHeight);
	expect(dialog.scrollWidth).toBe(dialog.clientWidth);
	for (let control of dialog.querySelectorAll<HTMLElement>("button, label:not(fieldset label)")) {
		let box = control.getBoundingClientRect();
		let isSeen = control.checkVisibility({ visibilityProperty: true });
		if (!isSeen) continue;
		let name = control.dataset.value ?? control.textContent ?? "";
		expect(Math.min(box.width, box.height), name).toBeGreaterThanOrEqual(43.9);
		expect(box.left, name).toBeGreaterThanOrEqual(0);
		expect(box.top, name).toBeGreaterThanOrEqual(0);
		expect(box.bottom, name).toBeLessThanOrEqual(height);
		expect(box.right, name).toBeLessThanOrEqual(width);
	}
}

describe.each([
	[390, 844],
	[375, 667],
	[360, 740],
	[844, 390],
	[750, 342],
	[667, 331],
	[640, 320],
])("on a phone of %i by %i", (width, height) => {
	test.each(["en", "es"] as const)(
		"the list and every part are within reach in %s",
		async (language) => {
			await page.viewport(width, height);
			let { dialog, entrance } = await open("touch", language);
			expectWithinReach(dialog, width, height);
			let figure = dialog.querySelector("fieldset canvas")!;

			for (let part of LOOK_PARTS) {
				let row = dialog.querySelector<HTMLElement>(`[value="look-part:${part}"]`)!;
				row.click();
				await expect.poll(() => entrance.draft?.isOpen && !row.checkVisibility()).toBe(true);
				expect(entrance.draft?.part).toBe(part);
				expect(figure.checkVisibility()).toBe(true);
				expectWithinReach(dialog, width, height);
				dialog.querySelector<HTMLElement>('[value="look-list"]')!.click();
				await expect.poll(() => row.checkVisibility()).toBe(true);
			}
		},
	);
});

test.each([
	[1280, 800],
	[1280, 720],
	[1512, 945],
	[1024, 768],
	[1920, 1080],
])("shows the list and the options side by side on a page of %i by %i", async (width, height) => {
	await page.viewport(width, height);
	for (let language of ["en", "es"] as const) {
		mounted?.cleanup();
		let { dialog, press } = await open("gamepad", language);
		let title = document.createRange();
		title.selectNodeContents(dialog.querySelector("h2")!);
		expect(title.getBoundingClientRect().right, language).toBeLessThan(
			dialog.querySelector("p")!.getBoundingClientRect().left,
		);
		await press(PAD.cross);
		for (let _ of LOOK_PARTS) {
			expect(dialog.scrollHeight, language).toBe(dialog.clientHeight);
			expect(dialog.scrollWidth, language).toBe(dialog.clientWidth);
			for (let control of dialog.querySelectorAll("button, p")) {
				if (!control.checkVisibility()) continue;
				expect(control.scrollWidth, control.textContent ?? "").toBeLessThanOrEqual(
					control.clientWidth,
				);
			}
			await press(PAD.circle, PAD.down, PAD.cross);
		}
	}
});
