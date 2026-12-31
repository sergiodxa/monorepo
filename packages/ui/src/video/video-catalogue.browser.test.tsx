/**
 * Renders the video catalogue pieces in a real browser: a card's link, art frame, badge and
 * watched bar; a shelf that scrolls sideways and pages with its buttons once its island runs;
 * and an episode list that sets its still beside the text when wide and above it when narrow.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";

import { render } from "@remix-run/component/test";
import { raw } from "@sdxc/u/general";
import { afterEach, describe, expect, test } from "vitest";

import { facing, rightToLeft } from "../test/direction.js";

import { EpisodeList } from "./episode-list.js";
import { VideoCard, clampProgress } from "./video-card.js";
import { VideoShelf } from "./video-shelf.js";

import "../reset.css";
import "../theme.css";

/** A flat block of colour standing in for artwork. */
function Art() {
	return () => <span style={{ background: "rgb(40 30 60)" }} />;
}

/** Mounts `node` in a host `width` pixels wide and returns the host. */
function mount(width: number, node: JSX.Element): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	render(node, { container: host });
	return host;
}

/** Waits until `check` passes or a second goes by. */
async function until(check: () => boolean): Promise<void> {
	let deadline = performance.now() + 1000;
	while (!check() && performance.now() < deadline) {
		await new Promise((resolve) => setTimeout(resolve, 16));
	}
}

afterEach(() => {
	document.body.replaceChildren();
});

describe("VideoCard", () => {
	test("is one link named by its title, with the art at the shape's proportions", () => {
		let host = mount(
			320,
			<VideoCard href="/title/tidewater" progress={0.4} progressLabel="40% watched">
				<VideoCard.Art>
					<Art />
					<VideoCard.Badge>New</VideoCard.Badge>
				</VideoCard.Art>
				<VideoCard.Title>Tidewater</VideoCard.Title>
				<VideoCard.Meta>S1 · E3 · 44 min</VideoCard.Meta>
			</VideoCard>,
		);
		let link = host.querySelector("a")!;
		expect(link.getAttribute("href")).toBe("/title/tidewater");
		expect(link.textContent).toContain("Tidewater");
		expect(link.textContent).toContain("40% watched");
		let art = host.querySelector<HTMLElement>("[data-slot=video-card-art]")!;
		let box = art.getBoundingClientRect();
		expect(box.width / box.height).toBeCloseTo(16 / 9, 1);
		let fill = host.querySelector<HTMLElement>("[data-slot=video-card-progress] > span")!;
		expect(fill.getBoundingClientRect().width).toBeCloseTo(box.width * 0.4, 0);
		expect(host.querySelector("[data-slot=video-card-badge]")?.textContent).toBe("New");
	});

	test("sets the badge at the foot of the art when asked, clear of the watched bar", () => {
		let host = mount(
			320,
			<VideoCard href="/title/tidewater" progress={0.5} progressLabel="50% watched">
				<VideoCard.Art>
					<Art />
					<VideoCard.Badge placement="bottom">New season</VideoCard.Badge>
				</VideoCard.Art>
				<VideoCard.Title>Tidewater</VideoCard.Title>
			</VideoCard>,
		);
		let art = host.querySelector("[data-slot=video-card-art]")!.getBoundingClientRect();
		let badge = host.querySelector("[data-slot=video-card-badge]")!.getBoundingClientRect();
		let bar = host.querySelector("[data-slot=video-card-progress]")!.getBoundingClientRect();
		expect(badge.bottom).toBeLessThan(bar.top);
		expect(badge.top).toBeGreaterThan(art.top + art.height / 2);
	});

	test("draws a poster at 2:3 and leaves the bar out without progress", () => {
		let host = mount(
			200,
			<VideoCard shape="poster" href="/title/ember">
				<VideoCard.Art>
					<Art />
				</VideoCard.Art>
				<VideoCard.Title>Ember Line</VideoCard.Title>
			</VideoCard>,
		);
		let box = host.querySelector("[data-slot=video-card-art]")!.getBoundingClientRect();
		expect(box.width / box.height).toBeCloseTo(2 / 3, 1);
		expect(host.querySelector("[data-slot=video-card-progress]")).toBeNull();
	});

	test("spaces the title 8px under the art, and draws a part alone with the landscape defaults", () => {
		let host = mount(
			320,
			<div>
				<VideoCard href="/title/tidewater">
					<VideoCard.Title>Tidewater</VideoCard.Title>
					<VideoCard.Art>
						<Art />
					</VideoCard.Art>
				</VideoCard>
				<VideoCard.Art data-testid="alone">
					<Art />
				</VideoCard.Art>
			</div>,
		);
		let art = host.querySelector("[data-slot=video-card-art]")!.getBoundingClientRect();
		let title = host.querySelector("[data-slot=video-card-title]")!.getBoundingClientRect();
		expect(title.top).toBeLessThan(art.top);
		let alone = host.querySelector("[data-testid=alone]")!.getBoundingClientRect();
		expect(alone.width / alone.height).toBeCloseTo(16 / 9, 1);
		expect(host.querySelector("[data-testid=alone] [data-slot=video-card-progress]")).toBeNull();
	});

	test("draws its art exactly as wide as the card, however the card aligns its parts", () => {
		let host = mount(
			320,
			<VideoCard href="/title/tidewater" mix={[raw({ justifyItems: "start" })]}>
				<VideoCard.Art>
					<Art />
				</VideoCard.Art>
				<VideoCard.Title>Tidewater</VideoCard.Title>
			</VideoCard>,
		);
		let art = host.querySelector("[data-slot=video-card-art]")!.getBoundingClientRect();
		expect(art.width).toBeCloseTo(320, 1);
	});

	test("clamps a share outside 0–1", () => {
		expect(clampProgress(1.4)).toBe(1);
		expect(clampProgress(-2)).toBe(0);
		expect(clampProgress(Number.NaN)).toBe(0);
	});
});

/** A shelf of `count` landscape cards. */
function Shelf(handle: Handle<{ count: number }>) {
	return () => (
		<VideoShelf id="trending" labels={{ previous: "Previous titles", next: "Next titles" }}>
			<VideoShelf.Title>Trending now</VideoShelf.Title>
			<VideoShelf.Action>
				<a href="/trending">See all</a>
			</VideoShelf.Action>
			<VideoShelf.Scroller>
				{Array.from({ length: handle.props.count }, (_, index) => (
					<VideoShelf.Item>
						<VideoCard href={`/title/${index}`}>
							<VideoCard.Art>
								<Art />
							</VideoCard.Art>
							<VideoCard.Title>{`Title ${index}`}</VideoCard.Title>
						</VideoCard>
					</VideoShelf.Item>
				))}
			</VideoShelf.Scroller>
		</VideoShelf>
	);
}

describe("VideoShelf", () => {
	test("names its region by its heading and keeps every card on one row", () => {
		let host = mount(800, <Shelf count={8} />);
		let section = host.querySelector("section")!;
		let heading = host.querySelector("h2")!;
		expect(heading.textContent).toBe("Trending now");
		expect(section.getAttribute("aria-labelledby")).toBe(heading.id);
		let items = [...host.querySelectorAll("[data-slot=video-shelf-item]")];
		let tops = new Set(items.map((item) => Math.round(item.getBoundingClientRect().top)));
		expect(tops.size).toBe(1);
		let scroller = host.querySelector<HTMLElement>("[data-slot=video-shelf-scroller]")!;
		expect(scroller.scrollWidth).toBeGreaterThan(scroller.clientWidth);
	});

	test("reveals its paging buttons and steps forward and back a screenful", async () => {
		let host = mount(800, <Shelf count={10} />);
		let scroller = host.querySelector<HTMLElement>("[data-slot=video-shelf-scroller]")!;
		let previous = host.querySelector<HTMLButtonElement>("[aria-label='Previous titles']")!;
		let next = host.querySelector<HTMLButtonElement>("[aria-label='Next titles']")!;
		await until(() => !next.hidden);
		expect(next.hidden).toBe(false);
		expect(previous.disabled).toBe(true);
		scroller.style.scrollBehavior = "auto";
		next.click();
		await until(() => scroller.scrollLeft > 0);
		expect(scroller.scrollLeft).toBeGreaterThan(scroller.clientWidth / 2);
		await until(() => !previous.disabled);
		expect(previous.disabled).toBe(false);
		scroller.scrollLeft = scroller.scrollWidth;
		await until(() => next.disabled);
		expect(next.disabled).toBe(true);
	});

	test("keeps a card's hidden progress text inside the scroller, so the page never widens", () => {
		let host = mount(
			360,
			<VideoShelf id="resume" labels={{ previous: "Back", next: "More" }}>
				<VideoShelf.Title>Continue watching</VideoShelf.Title>
				<VideoShelf.Scroller>
					{Array.from({ length: 6 }, (_, index) => (
						<VideoShelf.Item>
							<VideoCard href={`/watch/${index}`} progress={0.5} progressLabel="50% watched">
								<VideoCard.Art>
									<Art />
								</VideoCard.Art>
								<VideoCard.Title>{`Title ${index}`}</VideoCard.Title>
							</VideoCard>
						</VideoShelf.Item>
					))}
				</VideoShelf.Scroller>
			</VideoShelf>,
		);
		host.style.overflow = "visible";
		for (let label of host.querySelectorAll("[data-slot=video-card] > span:last-child")) {
			expect(label.getBoundingClientRect().right).toBeLessThanOrEqual(
				label.closest("[data-slot=video-card]")!.getBoundingClientRect().right + 1,
			);
		}
		expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
	});

	test("sets the action at the end of the heading row, and a title alone still names the region", () => {
		let host = mount(800, <Shelf count={3} />);
		let heading = host.querySelector("h2")!.getBoundingClientRect();
		let action = host.querySelector("[data-slot=video-shelf-action]")!.getBoundingClientRect();
		let scroller = host.querySelector("[data-slot=video-shelf-scroller]")!;
		expect(action.left).toBeGreaterThan(heading.left);
		expect(Math.abs(action.top - heading.top)).toBeLessThan(8);
		expect(scroller.getBoundingClientRect().top).toBeGreaterThan(heading.bottom);
		document.body.replaceChildren();
		let alone = mount(
			400,
			<VideoShelf id="solo" labels={{ previous: "Back", next: "More" }}>
				<VideoShelf.Scroller />
			</VideoShelf>,
		);
		expect(alone.querySelector("[data-slot=video-shelf-action]")).toBeNull();
		expect(
			alone.querySelector("[data-slot=video-shelf-scroller]")?.getAttribute("aria-labelledby"),
		).toBe("solo-title");
	});

	test("fades the cards under a paging button into the page's own background", () => {
		let host = mount(800, <Shelf count={10} />);
		let next = host.querySelector<HTMLElement>("[aria-label='Next titles']")!;
		let lightness = (background: string) => {
			host.style.setProperty("--ui-bg", background);
			let [, first] = getComputedStyle(next).backgroundImage.match(/oklch\(([\d.]+)/) ?? [];
			return Number(first);
		};
		expect(lightness("rgb(255 255 255)")).toBeCloseTo(1, 2);
		expect(lightness("rgb(0 0 0)")).toBeCloseTo(0, 2);
	});

	test("leaves no paging button when every card fits", async () => {
		let host = mount(1400, <Shelf count={2} />);
		let next = host.querySelector<HTMLButtonElement>("[aria-label='Next titles']")!;
		await until(() => !next.hidden);
		expect(next.disabled).toBe(true);
	});
});

/** A two-episode season. */
function Season() {
	return () => (
		<EpisodeList aria-label="Season 1">
			<EpisodeList.Item href="/watch/1" number={1} progress={1} progressLabel="Watched">
				<EpisodeList.Still>
					<Art />
				</EpisodeList.Still>
				<EpisodeList.Title>Low Tide</EpisodeList.Title>
				<EpisodeList.Duration>52 min</EpisodeList.Duration>
				<EpisodeList.Synopsis>
					The ferry runs late, and nobody aboard admits why.
				</EpisodeList.Synopsis>
			</EpisodeList.Item>
			<EpisodeList.Item href="/watch/2" number={2} current>
				<EpisodeList.Still>
					<Art />
				</EpisodeList.Still>
				<EpisodeList.Title>The Breakwater</EpisodeList.Title>
				<EpisodeList.Duration>47 min</EpisodeList.Duration>
			</EpisodeList.Item>
		</EpisodeList>
	);
}

describe("EpisodeList", () => {
	test("is an ordered list of links, marking the current episode", () => {
		let host = mount(900, <Season />);
		expect(host.querySelector("ol")?.getAttribute("aria-label")).toBe("Season 1");
		let links = [...host.querySelectorAll("a")];
		expect(links.map((link) => link.getAttribute("href"))).toEqual(["/watch/1", "/watch/2"]);
		expect(links[1]?.getAttribute("aria-current")).toBe("true");
		expect(links[0]?.textContent).toContain("Watched");
	});

	test("sets the still beside the synopsis when wide and the synopsis under it when narrow", () => {
		let wide = mount(900, <Season />);
		let still = wide.querySelector("[data-slot=episode-still]")!.getBoundingClientRect();
		let title = wide.querySelector("[data-slot=episode-title]")!.getBoundingClientRect();
		expect(title.left).toBeGreaterThan(still.right);
		document.body.replaceChildren();
		let narrow = mount(360, <Season />);
		let narrowStill = narrow.querySelector("[data-slot=episode-still]")!.getBoundingClientRect();
		let synopsis = narrow.querySelector("[data-slot=episode-synopsis]")!.getBoundingClientRect();
		expect(synopsis.top).toBeGreaterThanOrEqual(narrowStill.bottom);
		expect(narrow.scrollWidth).toBeLessThanOrEqual(360);
	});

	test("reads its number before the title, and keeps the duration on the title's line", () => {
		let host = mount(900, <Season />);
		let link = host.querySelector("a")!;
		expect(link.textContent?.indexOf("1.")).toBeLessThan(link.textContent!.indexOf("Low Tide"));
		let title = host.querySelector("[data-slot=episode-title]")!.getBoundingClientRect();
		let duration = host.querySelector("[data-slot=episode-duration]")!.getBoundingClientRect();
		expect(duration.left).toBeGreaterThan(title.left);
		expect(Math.abs(duration.bottom - title.bottom)).toBeLessThan(6);
	});

	test("draws a title alone with no number", () => {
		let host = mount(300, <EpisodeList.Title>Low Tide</EpisodeList.Title>);
		expect(host.textContent).toBe("Low Tide");
	});
});

describe("VideoShelf right to left", () => {
	test("points its paging buttons outward and fades each from its own edge", () => {
		rightToLeft();
		let host = mount(800, <Shelf count={10} />);
		let previous = host.querySelector("[aria-label='Previous titles']")!;
		let next = host.querySelector("[aria-label='Next titles']")!;

		expect(facing(previous.querySelector("svg")!, "left")).toBe("right");
		expect(facing(next.querySelector("svg")!, "right")).toBe("left");
		expect(getComputedStyle(previous).backgroundImage).toContain("to left");
		expect(getComputedStyle(next).backgroundImage).toContain("to right");
	});
});
