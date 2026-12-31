/**
 * The buttons that lead out of a landing band: the page's main call, alone and beside a second
 * destination, and the small link out of one section.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import Actions from "~/resources/components/actions";

export default {
	mainCall: () => (
		<Actions cta-href="/docs" cta-label="Read the docs">
			{null}
		</Actions>
	),
	twoDestinations: () => (
		<Actions
			cta-href="/docs"
			cta-label="Read the docs"
			alt-href="https://github.com/sergiodxa/monorepo"
			alt-label="Browse the source"
		>
			{null}
		</Actions>
	),
	small: () => (
		<Actions
			size="sm"
			cta-href="/docs/conventions/result-everywhere"
			cta-label="Read the conventions"
			alt-href="/pkg"
			alt-label="Browse the packages"
		>
			{null}
		</Actions>
	),
} satisfies Stories;
