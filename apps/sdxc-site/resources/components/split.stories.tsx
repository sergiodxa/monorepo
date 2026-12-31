/**
 * Copy beside a picture: both halves even, and one half given more room than the other.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { Fence } from "~/resources/components/markdown-blocks";
import { ProseHeading, ProseLink, ProseList, ProseParagraph } from "~/resources/components/prose";
import Split, { SplitCopy, SplitMedia } from "~/resources/components/split";

/** The copy every split here sets beside its code. */
function copy() {
	return (
		<SplitCopy>
			<ProseHeading level={2}>Failures are values</ProseHeading>
			<ProseParagraph>
				Every fallible function answers with a result, as{" "}
				<ProseLink href="/docs/conventions/result-everywhere">the convention</ProseLink> says.
			</ProseParagraph>
			<ProseList>
				<li>Nothing throws for a reason you can plan for</li>
				<li>The type names what can go wrong, so a check you forgot is a type error</li>
			</ProseList>
		</SplitCopy>
	);
}

/** The code on the other half. */
function media() {
	return (
		<SplitMedia>
			<Fence
				language="ts"
				title="app/services/feed.ts"
				content={
					"let feed = await readFeed(url);\nif (isFailure(feed)) return badRequest();\n\nreturn ok(feed.data);"
				}
			>
				{null}
			</Fence>
		</SplitMedia>
	);
}

export default {
	even: () => (
		<Split>
			{copy()}
			{media()}
		</Split>
	),
	leansOnCopy: () => (
		<Split lean="copy">
			{copy()}
			{media()}
		</Split>
	),
	leansOnMedia: () => (
		<Split lean="media">
			{copy()}
			{media()}
		</Split>
	),
} satisfies Stories;
