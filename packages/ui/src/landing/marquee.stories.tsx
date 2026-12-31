/**
 * A row of customer logos scrolling past, with its pause button, at the usual pace and at a slow one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { fg } from "@sdxc/u/color";

import { Wordmark, WORDMARKS } from "../test/wordmark.js";

import { Marquee } from "./marquee.js";

export default {
	logos: () => (
		<Marquee aria-label="Teams on Beacon" mix={fg("neutral")}>
			{WORDMARKS.map((mark) => (
				<Wordmark key={mark.name} {...mark} />
			))}
			<Wordmark name="Halcyon" glyph="ring" width={103} />
			<Wordmark name="Brightline" glyph="bolt" width={115} />
			<Wordmark name="Strata" glyph="stack" width={85} />
		</Marquee>
	),
	slowQuotes: () => (
		<Marquee
			aria-label="What teams say"
			pauseLabel="Pause the scrolling quotes"
			duration={90}
			gap="4rem"
			mix={fg("neutral.emphasis")}
		>
			<span>“Nobody has been paged for a false positive since.”</span>
			<span>“Setup took five minutes.”</span>
			<span>“The status page loads while our app is down.”</span>
			<span>“We finally see when it is only Singapore that is slow.”</span>
		</Marquee>
	),
} satisfies Stories;
