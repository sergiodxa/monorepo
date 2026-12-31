/**
 * A guide with everything the docs vocabulary draws in it, and one with a long title, a deep trail
 * and a date that cannot be read.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { toRemix } from "@sdxc/markdown/remix";
import { unwrap } from "@sdxc/result";

import { readContent } from "~/app/services/content";
import { StoryBlock } from "~/app/test/stories";
import { DOCS_COMPONENTS } from "~/resources/components/markdown-components";
import GuideView from "~/resources/views/docs/guide";

const GUIDE = `
A cookie the browser holds can be read by anyone who holds the browser, so sign it: the server
then knows it wrote what comes back.

## Sign the cookie

Install the package, then create one cookie for the whole app:

\`\`\`typescript {% title="app/initializers/session.ts" %}
import { createCookie } from "remix/cookie";

export let session = createCookie("session", {
	secrets: [env.COOKIE_SECRET],
	httpOnly: true,
	sameSite: "lax",
});
\`\`\`

> [!WARNING]
> Keep the secret out of the repository. Anyone who has it can sign a cookie of their own.

## Rotate the secret

1. Put the new secret first in the list.
2. Deploy, and wait for the longest session to expire.
3. Remove the old one.

| Secret | Signs | Verifies |
| ------ | ----- | -------- |
| First  | Yes   | Yes      |
| Others | No    | Yes      |
`;

const LINKS = {
	href: "#guide",
	markdownHref: "#markdown",
	markdownUrl: "https://example.com/guide.md",
	sourceUrl: "https://example.com/source",
};

export default {
	usual: () => (
		<StoryBlock column>
			<GuideView
				{...LINKS}
				crumbs={[
					{ label: "Documentation", href: "#docs" },
					{ label: "Identity and security", href: "#identity" },
					{ label: "Keep a session in a signed cookie" },
				]}
				title="Keep a session in a signed cookie"
				description="Sign a cookie, read it back on every request and rotate its secret without signing anyone out."
				lastUpdated="2026-12-01"
				outcomes={[
					"Sign a cookie and read it back",
					"Refuse a cookie someone changed",
					"Rotate the secret while sessions last",
				]}
			>
				{toRemix(unwrap(readContent(GUIDE)), { components: DOCS_COMPONENTS })}
			</GuideView>
		</StoryBlock>
	),
	longTitle: () => (
		<StoryBlock column>
			<GuideView
				{...LINKS}
				crumbs={[
					{ label: "Packages", href: "#packages" },
					{ label: "@sdxc/catch-response-middleware", href: "#package" },
					{ label: "Guides", href: "#guides" },
					{ label: "Answer a request early from anywhere below a handler" },
				]}
				title="Answer a request early from anywhere below a handler, whatever the depth of the call"
				description="Throw a response where you find out, and let one middleware turn it into the answer."
				lastUpdated=""
				outcomes={[]}
			>
				<p>The middleware catches a thrown response and returns it.</p>
			</GuideView>
		</StoryBlock>
	),
} satisfies Stories;
