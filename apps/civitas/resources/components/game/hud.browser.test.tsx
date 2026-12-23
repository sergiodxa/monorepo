/**
 * The HUD laid out in a real browser at the sizes players use: every panel sits on the same
 * 12px inset, rail captions fit their column in both languages, the city's name is never cut,
 * and nothing moves under the cursor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";
import type { RenderResult } from "remix/component/test";

import { css } from "remix/component";
import { render } from "remix/component/test";
import { afterEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import type { ArtName } from "./art";
import type { Language } from "./language";

import {
	BarArea,
	DemandMeter,
	BarMenu,
	CityBadge,
	PaceButton,
	PaceControl,
	PaceMenu,
	Rail,
	RailAction,
	RailFlyout,
	RailGroup,
	SavedMark,
	Stat,
	StatusBar,
	StatusLine,
	StatusStack,
	ToolCard,
	hudTheme,
} from "./hud";
import { localeFor } from "./language";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

/** The rail's tiles in its two groups, as the game lays them out. */
const GROUPS: ReadonlyArray<{ id: string; tiles: ReadonlyArray<ArtName> }> = [
	{ id: "build", tiles: ["inspect", "land", "zones", "transport", "networks", "services"] },
	{ id: "city", tiles: ["city", "why", "policies", "debt", "trends", "views"] },
];

/** Tiles that open a flyout: one in each of the rail's columns. */
const FLYOUTS: ReadonlyArray<ArtName> = ["zones", "transport"];

/** The figures a bar shows, as the game writes them. */
interface Figures {
	population: string;
	treasury: string;
	date: string;
	/** The full figures behind shortened ones, for the tooltip and screen readers. */
	exact?: { population: string; treasury: string };
	/** Whether the bar carries the demand meter beside the figures, as the game's bar does. */
	demand?: boolean;
}

/** A young city's figures in each language. */
const FIGURES: Readonly<Record<Language, Figures>> = {
	en: { population: "12,480", treasury: "$400,000", date: "Aug 22 · Year 21" },
	es: { population: "12.480", treasury: "$ 400.000", date: "22 ago · Año 21" },
};

/** A metropolis's figures, the widest the bar has to hold. */
const LARGE: Readonly<Record<Language, Figures>> = {
	en: { population: "10,000,000", treasury: "-$1,234,567,890", date: "Sep 30 · Year 120" },
	es: { population: "10.000.000", treasury: "-$ 1.234.567.890", date: "30 sep · Año 120" },
};

/** The space every panel keeps from its content and from the window's edge, in pixels. */
const INSET = 12;

/** The width of a panel's border, which sits between its edge and its padding. */
const BORDER = 1;

let result: RenderResult | undefined;

afterEach(() => result?.cleanup());

/** The HUD's rail and bar over an empty stage, written in `language`. */
function Hud(handle: Handle<{ language: Language; figures?: Figures; flyoutHeight?: string }>) {
	return () => {
		let { language } = handle.props;
		let { t } = localeFor(language);
		let figures = handle.props.figures ?? FIGURES[language];
		return (
			<div mix={[hudTheme(), css({ position: "fixed", inset: "0", background: "#c9b78f" })]}>
				<Rail label={t("rail.label")}>
					{GROUPS.map((group) => (
						<RailGroup
							key={group.id}
							id={`rail-${group.id}`}
							label={t(`rail.${group.id}` as "rail.build")}
						>
							{group.tiles.map((art) =>
								FLYOUTS.includes(art) ? (
									<RailFlyout
										key={art}
										id={`flyout-${art}`}
										art={art}
										label={t(`captions.${art}` as "captions.city")}
										caption={t(`captions.${art}` as "captions.city")}
									>
										<div
											data-flyout-content
											style={{ blockSize: handle.props.flyoutHeight ?? "12rem" }}
										/>
									</RailFlyout>
								) : (
									<RailAction
										key={art}
										art={art}
										label={t(`captions.${art}` as "captions.city")}
										caption={t(`captions.${art}` as "captions.city")}
										pressed={false}
									/>
								),
							)}
						</RailGroup>
					))}
				</Rail>
				<StatusBar label={t("status.label")}>
					<BarArea label={t("status.cityArea")}>
						<CityBadge name="Buenos Aires" label={t("windows.city")} pressed={false} />
					</BarArea>
					<BarArea label={t("status.actions")} actions>
						<SavedMark label={t("autosave.saved", { date: "ago · Año 21" })} />
						<BarMenu id="game-menu" art="game" label={t("rail.options")}>
							{t("toolbar.save")}
						</BarMenu>
					</BarArea>
					<BarArea label={t("status.figures")}>
						<Stat
							art="people"
							label={t("city.population")}
							value={figures.population}
							exact={figures.exact?.population}
						/>
						<Stat
							art="coins"
							label={t("city.treasury")}
							value={figures.treasury}
							exact={figures.exact?.treasury}
						/>
						{figures.demand === true && (
							<DemandMeter
								label={t("status.demand", { homes: "3", commerce: "2", industry: "1" })}
								bars={[
									{
										key: "residential",
										letter: t("status.homesLetter"),
										value: 3,
										color: "#2f9e44",
									},
									{
										key: "commercial",
										letter: t("status.commerceLetter"),
										value: 2,
										color: "#1c7ed6",
									},
									{
										key: "industrial",
										letter: t("status.industryLetter"),
										value: 1,
										color: "#f08c00",
									},
								]}
							/>
						)}
					</BarArea>
					<BarArea label={t("status.timeArea")} end>
						<Stat art="clock" label={t("city.date")} value={figures.date} />
						<PaceControl label={t("toolbar.time")}>
							<PaceButton speed={0} label={t("toolbar.pause")} title="" pressed>
								❚❚
							</PaceButton>
							{SPEED_BUTTONS}
							<PaceMenu id="pace-menu" label={t("toolbar.speeds")} current="❚❚">
								{SPEED_BUTTONS}
							</PaceMenu>
						</PaceControl>
					</BarArea>
				</StatusBar>
			</div>
		);
	};
}

/** The four speed segments, which the bar shows inline and its folded menu repeats. */
const SPEED_BUTTONS = [1, 2, 3, 4].map((speed) => (
	<PaceButton key={speed} speed={speed} label={`Speed ${speed}`} title="" pressed={false}>
		<span mix={css({ letterSpacing: "-0.2em", fontSize: "0.625rem" })}>{"▶".repeat(speed)}</span>
	</PaceButton>
));

/** Renders the HUD at a window of `width` by `height`. */
async function show(
	width: number,
	height: number,
	language: Language = "en",
	figures?: Figures,
	flyoutHeight?: string,
) {
	await page.viewport(width, height);
	result = render(<Hud language={language} figures={figures} flyoutHeight={flyoutHeight} />);
	await expect.poll(() => document.querySelector("footer")?.offsetHeight ?? 0).toBeGreaterThan(0);
}

/** The element `selector` names, which the HUD always renders. */
function one(selector: string): HTMLElement {
	let element = document.querySelector<HTMLElement>(selector);
	if (element === null) throw new Error(`Nothing matches ${selector}`);
	return element;
}

/** The box around every child of `panel`, which is what its padding surrounds. */
function contentBox(panel: HTMLElement): DOMRect {
	let boxes = [...panel.children].map((child) => child.getBoundingClientRect());
	let left = Math.min(...boxes.map((box) => box.left));
	let top = Math.min(...boxes.map((box) => box.top));
	let right = Math.max(...boxes.map((box) => box.right));
	let bottom = Math.max(...boxes.map((box) => box.bottom));
	return new DOMRect(left, top, right - left, bottom - top);
}

/** How far `panel`'s content sits from its border on each side. */
function padding(panel: HTMLElement) {
	let outer = panel.getBoundingClientRect();
	let inner = contentBox(panel);
	return {
		top: inner.top - outer.top - BORDER,
		right: outer.right - inner.right - BORDER,
		bottom: outer.bottom - inner.bottom - BORDER,
		left: inner.left - outer.left - BORDER,
	};
}

describe("HUD layout", () => {
	test("keeps the rail and the bar 12px from the window's edges", async () => {
		await show(1280, 720);
		let rail = one("nav").getBoundingClientRect();
		let bar = one("footer").getBoundingClientRect();

		expect(rail.top).toBeCloseTo(INSET, 0);
		expect(window.innerWidth - rail.right).toBeCloseTo(INSET, 0);
		expect(bar.left).toBeCloseTo(INSET, 0);
		expect(window.innerWidth - bar.right).toBeCloseTo(INSET, 0);
		expect(window.innerHeight - bar.bottom).toBeCloseTo(INSET, 0);
		expect(bar.top - rail.bottom).toBeGreaterThanOrEqual(INSET - 0.5);
	});

	test("pads the bar's content by the same 12px on every side", async () => {
		await show(1280, 720);
		let space = padding(one("footer"));

		expect(space.top).toBeCloseTo(INSET, 0);
		expect(space.bottom).toBeCloseTo(INSET, 0);
		expect(space.left).toBeCloseTo(INSET, 0);
	});

	test("pads the rail's tiles by the same 12px on every side", async () => {
		await show(1280, 720);
		let rail = one("nav");
		let groups = [...rail.querySelectorAll<HTMLElement>("[role=group]")];
		let tiles = groups.flatMap((group) => [...group.children].slice(1) as HTMLElement[]);
		let outer = rail.getBoundingClientRect();
		let left = Math.min(...tiles.map((tile) => tile.getBoundingClientRect().left));
		let right = Math.max(...tiles.map((tile) => tile.getBoundingClientRect().right));
		let space = padding(rail);

		expect(space.top).toBeCloseTo(INSET, 0);
		expect(space.bottom).toBeCloseTo(INSET, 0);
		expect(left - outer.left - BORDER).toBeCloseTo(INSET, 0);
		expect(outer.right - right - BORDER).toBeCloseTo(INSET, 0);
	});

	test.each(["en", "es"] as const)(
		"fits every rail caption in its column in %s",
		async (language) => {
			await show(1280, 720, language);
			let captions = [...document.querySelectorAll<HTMLElement>("[data-caption]")];

			expect(captions).toHaveLength(12);
			for (let caption of captions) {
				expect(caption.scrollWidth, caption.textContent ?? "").toBeLessThanOrEqual(
					caption.clientWidth,
				);
			}
			for (let [index, caption] of captions.entries()) {
				let next = captions[index + 1];
				if (next === undefined) continue;
				let a = caption.getBoundingClientRect();
				let b = next.getBoundingClientRect();
				if (Math.abs(a.top - b.top) > 1) continue;
				expect(
					b.left - a.right,
					`${caption.textContent} | ${next.textContent}`,
				).toBeGreaterThanOrEqual(4);
			}
		},
	);

	test("shows the whole city name and every figure without its label", async () => {
		await show(1280, 720);
		let name = one("[data-window=city] strong");

		expect(name.scrollWidth).toBeLessThanOrEqual(name.clientWidth);
		expect(name.textContent).toBe("Buenos Aires");
		for (let stat of document.querySelectorAll<HTMLElement>("[data-stat]")) {
			expect(stat.title).not.toBe("");
			expect(stat.textContent).toContain(stat.title);
			expect(stat.getBoundingClientRect().height).toBeCloseTo(36, 0);
		}
	});

	test.each([
		[1440, 900],
		[772, 780],
		[812, 375],
		[375, 812],
	])("keeps the rail above the bar at %ix%i", async (width, height) => {
		await show(width, height);
		await expect
			.poll(
				() => one("footer").getBoundingClientRect().top - one("nav").getBoundingClientRect().bottom,
			)
			.toBeGreaterThanOrEqual(INSET - 0.5);
		let rail = one("nav");
		let bar = one("footer").getBoundingClientRect();

		expect(rail.scrollHeight).toBeLessThanOrEqual(rail.clientHeight);
		expect(bar.top - rail.getBoundingClientRect().bottom).toBeGreaterThanOrEqual(INSET - 0.5);
		expect(bar.right).toBeLessThanOrEqual(window.innerWidth);
		for (let piece of one("footer").querySelectorAll("button, [data-stat], [role=img]")) {
			expect(piece.getBoundingClientRect().right).toBeLessThanOrEqual(bar.right);
		}
	});

	test("holds every tile and button still under the cursor", async () => {
		await show(1280, 720);
		let targets = [
			...document.querySelectorAll<HTMLElement>("nav button"),
			one("[data-window=city]"),
			...document.querySelectorAll<HTMLElement>("footer [data-pace] > [data-speed]"),
		];

		for (let target of targets) {
			let before = target.getBoundingClientRect();
			await userEvent.hover(target);
			await new Promise((resolve) => setTimeout(resolve, 160));
			let after = target.getBoundingClientRect();
			expect(after.top, target.getAttribute("aria-label") ?? "").toBe(before.top);
			expect(after.left).toBe(before.left);
			expect(getComputedStyle(target).transform).toBe("none");
		}
	});

	test.each(FLYOUTS)(
		"opens the %s flyout 12px left of the rail, level with its tile",
		async (art) => {
			await show(1440, 900);
			await userEvent.click(one(`[commandfor=flyout-${art}]`));
			let flyout = one(`#flyout-${art}`);
			let tile = one(`[commandfor=flyout-${art}]`);

			await expect
				.poll(() => one("nav").getBoundingClientRect().left - flyout.getBoundingClientRect().right)
				.toBeCloseTo(INSET, 0);
			expect(flyout.getBoundingClientRect().top).toBeCloseTo(tile.getBoundingClientRect().top, 0);
		},
	);

	test.each(FLYOUTS)(
		"keeps a tall %s flyout above the bar in a short window, scrolling its list",
		async (art) => {
			await show(1211, 560, "es", undefined, "60rem");
			await userEvent.click(one(`[commandfor=flyout-${art}]`));
			let list = one(`#flyout-${art} [data-flyout-content]`).parentElement!;
			let panel = one(`#flyout-${art} [data-flyout-panel]`);

			await expect.poll(() => panel.getBoundingClientRect().height).toBeGreaterThan(100);
			expect(panel.getBoundingClientRect().bottom).toBeLessThanOrEqual(
				one("footer").getBoundingClientRect().top - INSET + 1,
			);
			expect(panel.getBoundingClientRect().top).toBeGreaterThanOrEqual(INSET - 1);
			expect(list.scrollHeight).toBeGreaterThan(list.clientHeight);
		},
	);

	test.each(FLYOUTS)(
		"keeps the %s flyout inside a phone's screen, between its left edge and the rail",
		async (art) => {
			await show(402, 874);
			await userEvent.click(one(`[commandfor=flyout-${art}]`));
			let panel = one(`#flyout-${art} [data-flyout-panel]`);

			await expect.poll(() => getComputedStyle(one(`#flyout-${art}`)).transform).toBe("none");
			expect(panel.getBoundingClientRect().left).toBeGreaterThanOrEqual(INSET - 1);
			await expect
				.poll(() => one("nav").getBoundingClientRect().left - panel.getBoundingClientRect().right)
				.toBeCloseTo(INSET, 0);
		},
	);

	test("keeps a short flyout as tall as its content", async () => {
		await show(1440, 900);
		await userEvent.click(one("[commandfor=flyout-zones]"));
		let panel = one("#flyout-zones [data-flyout-panel]");
		let list = one("#flyout-zones [data-flyout-content]").parentElement!;
		await expect.poll(() => panel.getBoundingClientRect().height).toBeGreaterThan(100);
		expect(list.scrollHeight).toBe(list.clientHeight);
		expect(panel.getBoundingClientRect().height).toBeLessThan(400);
	});

	test.each(["en", "es"] as const)(
		"keeps the date chip one width all year in %s",
		async (language) => {
			let locale = localeFor(language);
			let year = Array.from({ length: 12 }, (_, month) => locale.day((month * 30 + 29) * 1440));
			await page.viewport(1440, 900);
			result = render(
				<div mix={[hudTheme(), css({ display: "grid", justifyItems: "start", gap: "0.5rem" })]}>
					<Stat art="clock" label="Date" value={locale.day(0)} reserve={year} />
					<Stat art="clock" label="Date" value={locale.day((8 * 30 + 29) * 1440)} reserve={year} />
					<Stat art="clock" label="Date" value={locale.day(0)} />
				</div>,
			);
			let [first, widest, bare] = [...document.querySelectorAll<HTMLElement>("[data-stat]")].map(
				(stat) => stat.getBoundingClientRect().width,
			);

			expect(first).toBe(widest);
			expect(bare).toBeLessThan(first ?? 0);
		},
	);

	test("keeps the saved mark one size while it saves and when a save fails", async () => {
		let { t } = localeFor("es");
		await page.viewport(1440, 900);
		result = render(
			<div mix={[hudTheme(), css({ display: "flex", gap: "0.5rem" })]}>
				<SavedMark label={t("autosave.saved", { date: "1 ene · Año 3" })} />
				<SavedMark state="saving" label={t("autosave.saving")} />
				<SavedMark state="failed" label={t("autosave.retry", { error: "QuotaExceededError" })} />
			</div>,
		);
		let marks = [...document.querySelectorAll<HTMLElement>("[aria-label]")];
		let retry = one("[data-retry-save]");

		expect(marks.map((mark) => mark.getBoundingClientRect().width)).toEqual([36, 36, 36]);
		expect(retry.tagName).toBe("BUTTON");
		expect(retry.getAttribute("aria-label")).toBe(
			"No se pudo guardar: QuotaExceededError. Tocá para reintentar.",
		);
		expect(marks[1]?.getAttribute("aria-label")).toBe("Guardando…");
	});

	test("opens the Game menu 12px above the bar, lined up with its edge", async () => {
		await show(1280, 720);
		await userEvent.click(one("[commandfor=game-menu]"));
		let menu = one("#game-menu");
		await expect.poll(() => menu.matches(":popover-open")).toBe(true);
		let bar = one("footer").getBoundingClientRect();
		let box = menu.getBoundingClientRect();

		expect(bar.top - box.bottom).toBeCloseTo(INSET, 0);
		expect(Math.abs(bar.right - box.right)).toBeLessThanOrEqual(1);
	});

	/** The distinct rows the bar's areas sit on. */
	function rows(): number {
		let shown = [...one("footer").querySelectorAll("[data-stat], button")].filter(
			(piece) => piece.getBoundingClientRect().width > 0,
		);
		let centres = shown.map((piece) => {
			let box = piece.getBoundingClientRect();
			return Math.round((box.top + box.height / 2) / 8);
		});
		return new Set(centres).size;
	}

	test("keeps a portrait phone's bar to three rows, saved state and Game beside the city", async () => {
		await show(375, 812);
		let city = one("[data-window=city]").getBoundingClientRect();
		let game = one("[commandfor=game-menu]").getBoundingClientRect();

		expect(rows()).toBe(3);
		expect(game.top).toBeCloseTo(city.top, 0);
	});

	test.each(["en", "es"] as const)(
		"fits a landscape phone's bar in one row in %s, demand meter and date included",
		async (language) => {
			await show(812, 375, language, { ...FIGURES[language], demand: true });
			expect(rows()).toBe(1);
			expect(one("[data-stat] [title], [data-stat]").textContent).not.toBe("");
			expect(one("[role=img][aria-label]").getBoundingClientRect().width).toBeGreaterThan(0);
		},
	);

	test("folds a phone's speeds into one menu, with pause still one tap away", async () => {
		await show(812, 375);
		let pause = one('[data-pace] > [data-speed="0"]');
		let menu = one("[data-pace-menu]");
		let inline = [
			...document.querySelectorAll<HTMLElement>('[data-pace] > [data-speed]:not([data-speed="0"])'),
		];

		expect(pause.getBoundingClientRect().width).toBeGreaterThan(0);
		expect(inline.every((button) => button.getBoundingClientRect().width === 0)).toBe(true);
		await userEvent.click(menu);
		let popover = one("#pace-menu");
		expect(popover.matches(":popover-open")).toBe(true);
		expect(popover.querySelectorAll("[data-speed]")).toHaveLength(4);
		await userEvent.click(popover.querySelector<HTMLElement>('[data-speed="2"]')!);
		expect(popover.matches(":popover-open")).toBe(false);
	});

	test("keeps every speed inline on a wide bar, with no menu", async () => {
		await show(1280, 720);
		expect(one("[data-pace-menu]").getBoundingClientRect().width).toBe(0);
		let inline = document.querySelectorAll<HTMLElement>("[data-pace] > [data-speed]");
		expect([...inline].every((button) => button.getBoundingClientRect().width > 0)).toBe(true);
	});

	test.each(["en", "es"] as const)(
		"keeps a city of millions on one row at 1211px in %s, the exact figures on hover",
		async (language) => {
			let locale = localeFor(language);
			await show(1211, 908, language, {
				population: locale.shortInteger(3_979_812),
				treasury: locale.shortMoney(999_964_973_873),
				date: language === "es" ? "30 sep · Año 120" : "Sep 30 · Year 120",
				demand: true,
				exact: {
					population: locale.integer(3_979_812),
					treasury: locale.money(999_964_973_873),
				},
			});
			expect(rows()).toBe(1);
			let [people, coins] = document.querySelectorAll<HTMLElement>("[data-stat]");
			expect(people!.title).toContain(locale.integer(3_979_812));
			expect(coins!.title).toContain(locale.money(999_964_973_873));
			expect(coins!.textContent).toContain(locale.money(999_964_973_873));
		},
	);

	test.each(["en", "es"] as const)("holds a metropolis's figures in %s", async (language) => {
		await show(1280, 720, language, LARGE[language]);
		let bar = one("footer").getBoundingClientRect();

		expect(rows()).toBe(1);
		for (let piece of one("footer").querySelectorAll<HTMLElement>("[data-stat]")) {
			expect(piece.scrollWidth).toBeLessThanOrEqual(piece.clientWidth);
			expect(piece.getBoundingClientRect().right).toBeLessThanOrEqual(bar.right);
		}
	});
});

describe("StatusStack", () => {
	test("keeps a line readable with a window open on each side of the map", async () => {
		await page.viewport(1211, 908);
		result = render(
			<div
				mix={[hudTheme(), css({ position: "relative", inlineSize: "1211px", blockSize: "908px" })]}
			>
				<div data-hud-column>
					<div />
				</div>
				<div data-hud-column-end>
					<div />
				</div>
				<StatusStack>
					<StatusLine ok>Zonificaste 12×8 como zona residencial</StatusLine>
				</StatusStack>
			</div>,
		);
		let line = one("[data-status-stack] > span").getBoundingClientRect();
		expect(line.width).toBeGreaterThanOrEqual(16 * 16);
		expect(line.height).toBeLessThan(2 * 24);
	});
});

describe("ToolCard", () => {
	test("draws a road's lanes in place of its art, beside its lane count", () => {
		result = render(
			<div mix={hudTheme()}>
				<ToolCard
					tool="road"
					design="avenue-4"
					art="road"
					name="Avenida"
					price="$ 48/m"
					detail="4 carriles"
					lanes={{ each: 2, divided: false }}
					active={false}
				/>
			</div>,
		);
		let card = result.container.querySelector('[data-design="avenue-4"]');
		expect(card?.querySelector("[data-road-section]")?.getAttribute("data-road-section")).toBe("4");
		expect(card?.querySelector("[data-detail]")?.textContent).toBe("4 carriles");
	});
});
