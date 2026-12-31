/**
 * A sentence out of a package's own documentation, with the code spans it was written
 * with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import ReferenceProse from "~/resources/components/reference-prose";

export default {
	plain: () => (
		<p>
			<ReferenceProse>Reads the feed at a URL.</ReferenceProse>
		</p>
	),
	withCode: () => (
		<p>
			<ReferenceProse>
				{"Answers with a `Result`, so check it with `isFailure` before reading `data`."}
			</ReferenceProse>
		</p>
	),
} satisfies Stories;
