/**
 * The headings of a guide beside its text, or before it on a phone, and folded into a bar over it.
 * Scroll, and the marker and the ring follow the section being read.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import { bg, fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

import { StoryPage } from "../test/story-page.js";

import { TableOfContents } from "./table-of-contents.js";

/** The guide's sections, each tall enough to scroll past. */
const SECTIONS = [
	{
		id: "install",
		text: "Install the CLI",
		level: 2,
		body: "Install the command line with your package manager. It needs Node 22 or later and runs on macOS, Linux and Windows.",
	},
	{
		id: "login",
		text: "Log in",
		level: 2,
		body: "Run the login command and approve the request in your browser. The CLI stores a session for this machine only.",
	},
	{
		id: "token",
		text: "Use a token in CI",
		level: 3,
		body: "On a CI runner there is no browser, so create an access token in Settings and expose it as an environment variable.",
	},
	{
		id: "monitor",
		text: "Add a monitor",
		level: 2,
		body: "Point a monitor at the URL you care about. The first check runs from three regions within a minute.",
	},
	{
		id: "next",
		text: "Next steps",
		level: 2,
		body: "Choose who gets alerted, then publish a status page so customers see what you see.",
	},
];

/** The headings alone, which is all the list takes. */
const ITEMS: TableOfContents.Item[] = SECTIONS.map(({ id, text: heading, level }) => ({
	id,
	text: heading,
	level,
}));

/** The guide both lists point into. */
function Guide() {
	return () => (
		<article mix={[vstack({ gap: 4, align: "stretch" }), css({ maxInlineSize: "32rem" })]}>
			{SECTIONS.map((section) => (
				<section key={section.id} mix={vstack({ gap: 2, align: "stretch" })}>
					{section.level === 3 ? (
						<h3
							id={section.id}
							mix={[
								m(0),
								text("base"),
								weight("semibold"),
								css({ scrollMarginBlockStart: "4rem" }),
							]}
						>
							{section.text}
						</h3>
					) : (
						<h2
							id={section.id}
							mix={[m(0), text("lg"), weight("semibold"), css({ scrollMarginBlockStart: "4rem" })]}
						>
							{section.text}
						</h2>
					)}
					<p mix={[m(0), fg("neutral"), css({ minBlockSize: "18rem" })]}>{section.body}</p>
				</section>
			))}
		</article>
	);
}

export default {
	rail: () => (
		<div
			mix={css({
				display: "flex",
				gap: "2rem",
				alignItems: "start",
				"@media (max-width: 40rem)": { flexDirection: "column-reverse" },
			})}
		>
			<div mix={css({ flex: "1 1 0" })}>
				<Guide />
			</div>
			<div
				mix={css({
					flex: "0 0 13rem",
					"@media (min-width: 40rem)": { position: "sticky", insetBlockStart: "1.5rem" },
					"@media (max-width: 40rem)": { flex: "none" },
				})}
			>
				<TableOfContents items={ITEMS} label="On this page" />
			</div>
		</div>
	),
	bar: () => (
		<StoryPage>
			<div
				mix={[
					bg(),
					css({
						position: "sticky",
						insetBlockStart: "0",
						zIndex: "1",
						display: "flex",
						paddingInlineEnd: "0.75rem",
						borderBlockEnd: "1px solid var(--ui-neutral-border)",
					}),
				]}
			>
				<TableOfContents items={ITEMS} label="On this page" layout="bar" />
			</div>
			<div mix={css({ padding: "1.5rem 0.75rem" })}>
				<Guide />
			</div>
		</StoryPage>
	),
} satisfies Stories;
