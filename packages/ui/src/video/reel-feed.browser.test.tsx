/**
 * Runs the reel feed in a real page: the preload window around the reel on screen, the next
 * reel's video loading before any swipe, one reel per key press or wheel flick, reels off
 * screen pausing, opening on a reel further down, and tapping a reel to pause it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test, vi } from "vitest";

import { rightToLeft } from "../test/direction.js";
import { mountReels, scrollerOf, videoAt, waitForActive } from "../test/reels.js";

import { ReelFeed, reelPreload } from "./reel-feed.js";

import "../reset.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

/** Every reel's `preload`, in feed order. */
function preloads(feed: RenderResult): string[] {
	return [...feed.container.querySelectorAll<HTMLVideoElement>("video")].map(
		(video) => video.preload,
	);
}

describe("reelPreload", () => {
	test("loads the current and next reel, the metadata of the one after, and nothing else", () => {
		expect([-2, -1, 0, 1, 2, 3].map(reelPreload)).toEqual([
			"none",
			"none",
			"auto",
			"auto",
			"metadata",
			"none",
		]);
	});
});

describe("ReelFeed", () => {
	test("renders the preload window around the reel the page opens on", () => {
		mounted = mountReels(0);
		expect(preloads(mounted)).toEqual(["auto", "auto", "metadata", "none", "none", "none"]);
		expect(videoAt(mounted, 0).autoplay).toBe(true);
		expect(videoAt(mounted, 1).autoplay).toBe(false);
		expect(mounted.container.querySelector("link[rel=prefetch]")?.getAttribute("href")).toBe(
			"?reel=1",
		);
	});

	test("starts loading the next reel's video before the visitor swipes", async () => {
		mounted = mountReels(0);
		await waitForActive(mounted, 0);
		let feed = mounted;

		await vi.waitFor(() => expect(videoAt(feed, 1).readyState).toBeGreaterThanOrEqual(1));
		await vi.waitFor(() => expect(videoAt(feed, 2).readyState).toBeGreaterThanOrEqual(1));

		expect(scrollerOf(feed).scrollTop).toBe(0);
		expect(videoAt(feed, 3).readyState).toBe(0);
		expect(videoAt(feed, 5).readyState).toBe(0);
	});

	test("steps one reel for ArrowDown, sliding the window and pausing the reel it left", async () => {
		mounted = mountReels(0);
		await waitForActive(mounted, 0);
		let feed = mounted;
		await vi.waitFor(() => expect(videoAt(feed, 0).paused).toBe(false));

		scrollerOf(feed).dispatchEvent(
			new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }),
		);

		await waitForActive(feed, 1);
		await vi.waitFor(() => expect(scrollerOf(feed).scrollTop).toBeCloseTo(600, -1));
		expect(preloads(feed)).toEqual(["none", "auto", "auto", "metadata", "none", "none"]);
		expect(videoAt(feed, 0).paused).toBe(true);
		await vi.waitFor(() => expect(videoAt(feed, 1).paused).toBe(false));
		expect(feed.container.querySelector("link[rel=prefetch]")?.getAttribute("href")).toBe(
			"?reel=2",
		);
	});

	test("leaves the page's arrow keys alone when it is a small part of a longer page", async () => {
		mounted = mountReels(0, 300);
		await waitForActive(mounted, 0);

		document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
		await new Promise((resolve) => setTimeout(resolve, 100));

		expect(mounted.container.querySelector("[data-reel-active]")?.id).toBe("reel-0");
	});

	test("takes the page's arrow keys when it fills the window", async () => {
		mounted = mountReels(0, window.innerHeight);
		await waitForActive(mounted, 0);

		document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));

		await waitForActive(mounted, 1);
	});

	test("moves one reel for a whole wheel flick, however many events its momentum sends", async () => {
		mounted = mountReels(0);
		await waitForActive(mounted, 0);
		let scroller = scrollerOf(mounted);

		for (let delta of [30, 60, 90, 60, 30, 15]) {
			scroller.dispatchEvent(
				new WheelEvent("wheel", { deltaY: delta, bubbles: true, cancelable: true }),
			);
		}

		await waitForActive(mounted, 1);
		await vi.waitFor(() => expect(scroller.scrollTop).toBe(600), { timeout: 4000 });
		await new Promise((resolve) => setTimeout(resolve, 300));
		expect(scroller.scrollTop).toBe(600);
		expect(mounted.container.querySelector("[data-reel-active]")?.id).toBe("reel-1");
	});

	test("steps in place for a step control, without following its link", async () => {
		mounted = render(
			<div style="block-size: 600px; --ui-reel-feed-height: 600px">
				<ReelFeed label="Reels">
					<ReelFeed.Scroller>
						{[0, 1, 2].map((index) => (
							<ReelFeed.Item
								id={`reel-${index}`}
								href={`?reel=${index}`}
								label={`Reel ${index + 1}`}
								offset={index}
								sources={[]}
								labels={{ pause: "Pause" }}
							/>
						))}
					</ReelFeed.Scroller>
					<a href="?reel=1" data-reel-step="1" id="down">
						Next
					</a>
				</ReelFeed>
			</div>,
		);
		await waitForActive(mounted, 0);
		let before = location.href;

		mounted.container.querySelector<HTMLElement>("#down")!.click();

		await waitForActive(mounted, 1);
		expect(location.href).toBe(before);
	});

	test("moves on to the next reel by itself when the one on screen ends", async () => {
		mounted = mountReels(0, 600, {
			autoAdvance: true,
			loopAt: (index) => (index === 0 ? 0.6 : 8),
		});
		await waitForActive(mounted, 0);

		await waitForActive(mounted, 1);
		await vi.waitFor(() => expect(scrollerOf(mounted!).scrollTop).toBeCloseTo(600, -1), {
			timeout: 4000,
		});
	});

	test("loops the reel on screen when the feed does not advance by itself", async () => {
		mounted = mountReels(0, 600, { loopAt: 0.6 });
		await waitForActive(mounted, 0);
		let video = videoAt(mounted, 0);
		await vi.waitFor(() => expect(video.currentTime).toBeGreaterThan(0.3), { timeout: 4000 });

		await new Promise((resolve) => setTimeout(resolve, 1200));

		expect(mounted.container.querySelector("[data-reel-active]")?.id).toBe("reel-0");
		expect(video.currentTime).toBeLessThan(0.95);
	});

	test("loops the last reel even when the feed advances by itself", async () => {
		mounted = mountReels(5, 600, { autoAdvance: true, loopAt: 0.6 });
		await waitForActive(mounted, 5);

		await new Promise((resolve) => setTimeout(resolve, 1500));

		expect(mounted.container.querySelector("[data-reel-active]")?.id).toBe("reel-5");
	});

	test("keeps step controls live in both directions as the feed moves", async () => {
		mounted = render(
			<div style="block-size: 600px; --ui-reel-feed-height: 600px">
				<ReelFeed label="Reels">
					<ReelFeed.Scroller>
						{[0, 1, 2].map((index) => (
							<ReelFeed.Item
								id={`reel-${index}`}
								href={`?reel=${index}`}
								label={`Reel ${index + 1}`}
								offset={index}
								sources={[]}
								labels={{ pause: "Pause" }}
							/>
						))}
					</ReelFeed.Scroller>
					<a href="?reel=0" data-reel-step="-1" id="up" aria-disabled="true">
						Up
					</a>
					<a href="?reel=1" data-reel-step="1" id="down">
						Down
					</a>
				</ReelFeed>
			</div>,
		);
		await waitForActive(mounted, 0);
		let up = mounted.container.querySelector<HTMLAnchorElement>("#up")!;
		let down = mounted.container.querySelector<HTMLAnchorElement>("#down")!;

		down.click();
		await waitForActive(mounted, 1);
		expect(up.hasAttribute("aria-disabled")).toBe(false);
		expect(up.getAttribute("href")).toContain("?reel=0");
		expect(down.getAttribute("href")).toContain("?reel=2");

		up.click();
		await waitForActive(mounted, 0);
		expect(up.getAttribute("aria-disabled")).toBe("true");
	});

	test("a looping feed runs on from the last reel to the first", async () => {
		mounted = mountReels(5, 600, { loop: true });
		await waitForActive(mounted, 5);
		let feed = mounted;

		scrollerOf(feed).dispatchEvent(
			new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }),
		);

		await waitForActive(feed, 0);
		await vi.waitFor(() => expect(scrollerOf(feed).scrollTop).toBe(0), { timeout: 4000 });
		expect(feed.container.querySelectorAll("[data-reel-clone]")).toHaveLength(1);
		expect(feed.container.querySelector("[data-reel-clone] [id]")).toBeNull();
	});

	test("a looping feed that advances by itself plays on from the last reel to the first", async () => {
		mounted = mountReels(5, 600, { loop: true, autoAdvance: true, loopAt: 0.6 });
		await waitForActive(mounted, 5);

		await waitForActive(mounted, 0);
	});

	test("never steps past either end", async () => {
		mounted = mountReels(0);
		await waitForActive(mounted, 0);

		scrollerOf(mounted).dispatchEvent(
			new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }),
		);
		await new Promise((resolve) => setTimeout(resolve, 100));

		expect(scrollerOf(mounted).scrollTop).toBe(0);
		expect(mounted.container.querySelector("[data-reel-active]")?.id).toBe("reel-0");
	});

	test("opens on a reel further down, scrolled to it with the window around it", async () => {
		mounted = mountReels(3);
		await waitForActive(mounted, 3);
		expect(scrollerOf(mounted).scrollTop).toBeCloseTo(1800, -1);
		expect(preloads(mounted)).toEqual(["none", "none", "none", "auto", "auto", "metadata"]);
	});

	test("pauses the reel on screen when its stage is pressed, and plays it on the next press", async () => {
		mounted = mountReels(0);
		await waitForActive(mounted, 0);
		let feed = mounted;
		let video = videoAt(feed, 0);
		await vi.waitFor(() => expect(video.paused).toBe(false));
		let toggle = feed.container.querySelector<HTMLButtonElement>("#reel-0 [data-reel-toggle]")!;

		toggle.click();
		expect(video.paused).toBe(true);
		expect(toggle.getAttribute("aria-pressed")).toBe("true");

		toggle.click();
		await vi.waitFor(() => expect(video.paused).toBe(false));
		expect(toggle.getAttribute("aria-pressed")).toBe("false");
	});

	test("fills the feed's height with each reel and keeps the stage at most 9:16", () => {
		mounted = mountReels(0, 600);
		let reel = mounted.container.querySelector<HTMLElement>("#reel-0")!;
		let stage = reel.querySelector<HTMLElement>("[data-slot=reel-feed-stage]")!;
		expect(reel.getBoundingClientRect().height).toBe(600);
		expect(stage.getBoundingClientRect().height).toBe(600);
		expect(stage.getBoundingClientRect().width).toBeLessThanOrEqual(338);
	});

	test("draws a backdrop under the video and an overlay over the play button, in any order", () => {
		mounted = render(
			<div style="block-size: 600px; --ui-reel-feed-height: 600px">
				<ReelFeed label="Reels">
					<ReelFeed.Scroller>
						<ReelFeed.Item
							href="?reel=0"
							label="Reel 1"
							offset={0}
							sources={[]}
							labels={{ pause: "Pause" }}
						>
							<ReelFeed.Overlay>
								<button type="button" id="like">
									Like
								</button>
							</ReelFeed.Overlay>
							<ReelFeed.Backdrop>
								<span id="art" style="display: block; block-size: 100%" />
							</ReelFeed.Backdrop>
						</ReelFeed.Item>
					</ReelFeed.Scroller>
				</ReelFeed>
			</div>,
		);
		let scroller = mounted.container.querySelector("[data-slot=reel-feed-scroller]")!;
		expect(scroller.getAttribute("aria-label")).toBe("Reels");
		let stage = mounted.container.querySelector<HTMLElement>("[data-slot=reel-feed-stage]")!;
		let box = stage.getBoundingClientRect();
		let center = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
		expect(center?.closest("[data-reel-toggle]")).not.toBeNull();
		let like = mounted.container.querySelector<HTMLElement>("#like")!.getBoundingClientRect();
		expect(document.elementFromPoint(like.left + 2, like.top + 2)?.id).toBe("like");
		let backdrop = mounted.container.querySelector("[data-slot=reel-feed-backdrop]")!;
		expect(getComputedStyle(backdrop).zIndex).toBe("-1");
	});

	test("renders its scroller alone with no name", () => {
		mounted = render(<ReelFeed.Scroller />);
		expect(mounted.container.querySelector("[role=feed]")?.hasAttribute("aria-label")).toBe(false);
	});
});

describe("ReelFeed right to left", () => {
	test("grows the progress line from the right edge", () => {
		rightToLeft();
		mounted = mountReels(0);
		let line = mounted.container.querySelector<HTMLElement>("[data-slot=reel-feed-progress]")!;
		line.style.setProperty("--ui-reel-progress", "0.5");
		let track = line.offsetParent!.getBoundingClientRect();

		expect(line.getBoundingClientRect().right).toBeCloseTo(track.right, 0);
	});
});
