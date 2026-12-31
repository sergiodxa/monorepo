/**
 * The feed the reel feed's browser tests mount, on a hovering pointer and on touch: six reels,
 * each playing its own address of one short clip so the browser loads every reel separately,
 * plus the waits both test files share.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { expect, vi } from "vitest";

import { ReelFeed } from "../video/reel-feed.js";

/** An eight-second clip; each reel adds its own query, so no two share a cache entry. */
const CLIP = new URL("./reel.webm", import.meta.url).href;

/** How many reels the feed holds. */
export const REEL_COUNT = 6;

/**
 * Mounts a feed of {@link REEL_COUNT} reels opening on `current`, inside a box of the given
 * height so each reel is one box tall.
 *
 * @param current The reel the page opens on.
 * @param height The feed's height in pixels.
 * @param options Whether the feed plays through and loops, and each reel's length in seconds, one for all or by index.
 */
export function mountReels(
	current = 0,
	height = 600,
	options: {
		autoAdvance?: boolean;
		loop?: boolean;
		loopAt?: number | ((index: number) => number);
	} = {},
): RenderResult {
	let { loopAt = 4 } = options;
	return render(
		<div style={`block-size: ${height}px; inline-size: 360px; --ui-reel-feed-height: ${height}px`}>
			<ReelFeed label="Reels" autoAdvance={options.autoAdvance} loop={options.loop}>
				<ReelFeed.Scroller>
					{Array.from({ length: REEL_COUNT }, (_, index) => (
						<ReelFeed.Item
							id={`reel-${index}`}
							href={`?reel=${index}`}
							label={`Reel ${index + 1}`}
							offset={index - current}
							loopAt={typeof loopAt === "function" ? loopAt(index) : loopAt}
							sources={[{ src: `${CLIP}?reel=${index}`, type: "video/webm" }]}
							labels={{ pause: "Pause" }}
						>
							<ReelFeed.Overlay>
								<p>Caption {index + 1}</p>
							</ReelFeed.Overlay>
						</ReelFeed.Item>
					))}
				</ReelFeed.Scroller>
			</ReelFeed>
		</div>,
	);
}

/** The feed's scroller. */
export function scrollerOf(mounted: RenderResult): HTMLElement {
	let scroller = mounted.container.querySelector<HTMLElement>("[data-slot=reel-feed-scroller]");
	if (scroller === null) throw new Error("The feed drew no scroller");
	return scroller;
}

/** The video of the reel at `index`. */
export function videoAt(mounted: RenderResult, index: number): HTMLVideoElement {
	let video = mounted.container.querySelector<HTMLVideoElement>(`#reel-${index} video`);
	if (video === null) throw new Error(`Reel ${index} has no video`);
	return video;
}

/** Resolves once the feed's island has run and the reel at `index` is the one on screen. */
export async function waitForActive(mounted: RenderResult, index: number): Promise<void> {
	await vi.waitFor(
		() => {
			expect(
				mounted.container.querySelector("[data-slot=reel-feed][data-reel-feed-ready]"),
			).not.toBeNull();
			let active = [...mounted.container.querySelectorAll("[data-reel-active]")].map(
				(reel) => reel.id,
			);
			expect(active).toEqual([`reel-${index}`]);
		},
		{ timeout: 4000 },
	);
}
