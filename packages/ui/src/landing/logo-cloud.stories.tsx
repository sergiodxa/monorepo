/**
 * A wall of customer names in each layout: a row, a spread row, two grids, tiles and a marquee
 * that scrolls them past.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { vstack } from "@sdxc/u/layout";

import type { WordmarkProps } from "../test/wordmark.js";

import { Wordmark, WORDMARKS } from "../test/wordmark.js";

import { LogoCloud } from "./logo-cloud.js";

/** Six customers, which fill every row of a grid of two or three columns. */
const SIX: readonly WordmarkProps[] = [
	...WORDMARKS,
	{ name: "Halcyon", glyph: "ring", width: 103 },
];

export default {
	rows: () => (
		<div mix={vstack({ gap: 12, align: "stretch" })}>
			<LogoCloud>
				<LogoCloud.Marks>
					{WORDMARKS.map((mark) => (
						<Wordmark key={mark.name} {...mark} />
					))}
				</LogoCloud.Marks>
			</LogoCloud>
			<LogoCloud layout="spread" muted>
				<LogoCloud.Label>Trusted by on-call teams at</LogoCloud.Label>
				<LogoCloud.Marks>
					{WORDMARKS.map((mark) => (
						<Wordmark key={mark.name} {...mark} />
					))}
				</LogoCloud.Marks>
			</LogoCloud>
		</div>
	),
	grids: () => (
		<div mix={vstack({ gap: 12, align: "stretch" })}>
			<LogoCloud layout="grid" muted>
				<LogoCloud.Marks>
					{SIX.map((mark) => (
						<Wordmark key={mark.name} {...mark} />
					))}
				</LogoCloud.Marks>
			</LogoCloud>
			<LogoCloud layout="ruled" muted>
				<LogoCloud.Marks>
					{SIX.map((mark) => (
						<Wordmark key={mark.name} {...mark} />
					))}
				</LogoCloud.Marks>
			</LogoCloud>
		</div>
	),
	tiles: () => (
		<LogoCloud layout="tiles">
			<LogoCloud.Label>Trusted by on-call teams at</LogoCloud.Label>
			<LogoCloud.Marks>
				{SIX.map((mark) => (
					<Wordmark key={mark.name} {...mark} />
				))}
			</LogoCloud.Marks>
		</LogoCloud>
	),
	marquee: () => (
		<LogoCloud layout="marquee" muted>
			<LogoCloud.Marks>
				{SIX.map((mark) => (
					<Wordmark key={mark.name} {...mark} />
				))}
			</LogoCloud.Marks>
		</LogoCloud>
	),
} satisfies Stories;
