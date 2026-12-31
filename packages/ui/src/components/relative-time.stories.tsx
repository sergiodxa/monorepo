/**
 * How long ago each event of a feed happened, and a release date set in the reader's own time zone.
 * Every story counts from the same moment, so the text stays the same on any day.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { fg } from "@sdxc/u/color";
import { hstack, vstack } from "@sdxc/u/layout";
import { fontSize } from "@sdxc/u/typography";

import { RelativeTime } from "./relative-time.js";

/** The moment every story counts from. */
const NOW = "2026-11-01T12:00:00Z";

/** The events in the feed, newest first. */
const EVENTS = [
	{ id: "e1", text: "checkout.acme.dev recovered", at: "2026-11-01T11:59:40Z" },
	{ id: "e2", text: "Ana Ruiz paused docs.acme.dev", at: "2026-11-01T11:46:00Z" },
	{ id: "e3", text: "Deploy 4f2c1a9 went live", at: "2026-11-01T07:15:00Z" },
	{ id: "e4", text: "Kenji Mori added a webhook", at: "2026-10-29T16:30:00Z" },
	{ id: "e5", text: "Status page published", at: "2026-10-12T09:00:00Z" },
];

export default {
	feed: () => (
		<ul mix={vstack({ gap: 2, align: "stretch" })} style={{ maxInlineSize: "26rem" }}>
			{EVENTS.map((event) => (
				<li key={event.id} mix={hstack({ gap: 3, justify: "between", align: "baseline" })}>
					<span>{event.text}</span>
					<RelativeTime
						date={event.at}
						now={NOW}
						locale="en"
						mix={[fg("neutral.muted"), fontSize("sm")]}
					/>
				</li>
			))}
		</ul>
	),
	languages: () => (
		<ul mix={vstack({ gap: 2, align: "start" })}>
			{["en", "es", "ja", "ar"].map((locale) => (
				<li key={locale} lang={locale}>
					<RelativeTime date="2026-10-29T16:30:00Z" now={NOW} locale={locale} />
				</li>
			))}
		</ul>
	),
	inTheReadersZone: () => (
		<p mix={hstack({ gap: 2, align: "baseline" })}>
			<span mix={fg("neutral.muted")}>Released</span>
			<RelativeTime date="2026-10-02T23:30:00Z" now={NOW} locale="en" local />
		</p>
	),
} satisfies Stories;
