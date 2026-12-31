/**
 * A page's title, summary and body as they read once marked up as one entry.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { EntryContent, EntrySummary, EntryTitle } from "~/resources/components/entry";

export default {
	usual: () => (
		<article>
			<h1>
				<EntryTitle href="/docs/sdxc/deploy">Deploy an app</EntryTitle>
			</h1>
			<p>
				<EntrySummary>Build, migrate and ship, behind one confirmation.</EntrySummary>
			</p>
			<EntryContent>
				<p>The command prints its plan first.</p>
				<p>Then it asks once.</p>
			</EntryContent>
		</article>
	),
} satisfies Stories;
