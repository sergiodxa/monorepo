/**
 * Short videos to swipe through, in a phone-sized box with arrows beside it, and filling the
 * window.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import { ArrowDownIcon, ArrowUpIcon } from "@sdxc/icons";

import { LinkButton } from "../components/link-button.js";
import { StoryPage, storyPhoto } from "../test/story-page.js";

import { ReelFeed } from "./reel-feed.js";

/** The reels: who made each, its caption and the hue of its backdrop. */
const REELS = [
	{ author: "mara.quint", caption: "Throwing the two halves of a moon jar.", hue: 20 },
	{ author: "teo.lind", caption: "Ninety minutes of harbour fog in twenty seconds.", hue: 225 },
	{ author: "ines.bakes", caption: "Scoring, one cut each, no second chances.", hue: 45 },
	{ author: "ola.surfs", caption: "Seven degrees and you chose this.", hue: 190 },
];

/** Every reel. The clip is one flat color, so it is hidden and the picture behind it shows. */
function Reels() {
	return () => (
		<ReelFeed.Scroller>
			{REELS.map((reel, index) => (
				<ReelFeed.Item
					key={reel.author}
					href={`#reel-${index + 1}`}
					label={`Reel by ${reel.author}`}
					offset={index}
					sources={[{ src: `/reel.webm?reel=${index + 1}`, type: "video/webm" }]}
					labels={{ pause: "Pause" }}
				>
					<ReelFeed.Backdrop>
						<img
							src={storyPhoto(reel.hue, 720, 1280)}
							alt=""
							mix={css({
								display: "block",
								inlineSize: "100%",
								blockSize: "100%",
								objectFit: "cover",
							})}
						/>
					</ReelFeed.Backdrop>
					<ReelFeed.Overlay>
						<p
							mix={css({
								position: "absolute",
								insetInline: 0,
								insetBlockEnd: 0,
								margin: 0,
								padding: "3rem 1rem 1rem",
								background: "linear-gradient(transparent, rgb(0 0 0 / 0.55))",
								color: "white",
								fontSize: "0.875rem",
								lineHeight: 1.4,
							})}
						>
							<strong>{reel.author}</strong>
							<br />
							{reel.caption}
						</p>
					</ReelFeed.Overlay>
				</ReelFeed.Item>
			))}
		</ReelFeed.Scroller>
	);
}

export default {
	boxed: () => (
		<div
			mix={css({
				"& video": { opacity: 0 },
				"--ui-reel-feed-height": "30rem",
				"--ui-reel-feed-radius": "0.75rem",
				maxInlineSize: "17rem",
			})}
		>
			<ReelFeed label="Reels">
				<Reels />
				<div
					mix={css({
						position: "absolute",
						insetInlineStart: "calc(100% + 0.75rem)",
						insetBlockStart: "50%",
						display: "grid",
						gap: "0.5rem",
						transform: "translateY(-50%)",
					})}
				>
					<LinkButton
						href="#reel-1"
						variant="outline"
						size="sm"
						aria-label="Previous reel"
						data-reel-step="-1"
					>
						<ArrowUpIcon />
					</LinkButton>
					<LinkButton
						href="#reel-2"
						variant="outline"
						size="sm"
						aria-label="Next reel"
						data-reel-step="1"
					>
						<ArrowDownIcon />
					</LinkButton>
				</div>
			</ReelFeed>
		</div>
	),
	fullWindow: () => (
		<StoryPage>
			<ReelFeed label="Reels" autoAdvance loop mix={css({ "& video": { opacity: 0 } })}>
				<Reels />
			</ReelFeed>
		</StoryPage>
	),
} satisfies Stories;
