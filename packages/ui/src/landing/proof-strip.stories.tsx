/**
 * The ruled band that follows a hero: customer logos over three figures, and the figures alone on
 * a tinted band.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryPage } from "../test/story-page.js";
import { Wordmark, WORDMARKS } from "../test/wordmark.js";

import { LogoCloud } from "./logo-cloud.js";
import { ProofStrip } from "./proof-strip.js";
import { StatStrip } from "./stat-strip.js";

/** Three figures and the line under each. */
function Figures() {
	return () => (
		<StatStrip>
			<StatStrip.Item>
				<StatStrip.Figure>4.2M</StatStrip.Figure>
				<StatStrip.Label>Checks run every day</StatStrip.Label>
			</StatStrip.Item>
			<StatStrip.Item>
				<StatStrip.Figure>6</StatStrip.Figure>
				<StatStrip.Label>Probe regions</StatStrip.Label>
			</StatStrip.Item>
			<StatStrip.Item>
				<StatStrip.Figure>38s</StatStrip.Figure>
				<StatStrip.Label>Median alert latency</StatStrip.Label>
			</StatStrip.Item>
		</StatStrip>
	);
}

export default {
	logosAndFigures: () => (
		<StoryPage>
			<ProofStrip>
				<LogoCloud layout="spread" muted>
					<LogoCloud.Label>Trusted by on-call teams at</LogoCloud.Label>
					<LogoCloud.Marks>
						{WORDMARKS.map((mark) => (
							<Wordmark key={mark.name} {...mark} />
						))}
					</LogoCloud.Marks>
				</LogoCloud>
				<Figures />
			</ProofStrip>
		</StoryPage>
	),
	tintedFigures: () => (
		<StoryPage>
			<ProofStrip tone="tinted">
				<Figures />
			</ProofStrip>
		</StoryPage>
	),
} satisfies Stories;
