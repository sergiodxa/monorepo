/**
 * A package's API page around a short reference, and around one with a long name and a signature
 * wider than a phone.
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
import PackageApiView from "~/resources/views/package/api";

const REFERENCE = `
### \`success(data)\`

Creates a successful result holding \`data\`.

\`\`\`typescript
export function success<Data, Failure extends Error = never>(data: Data): Result<Data, Failure>;
\`\`\`

### \`isFailure(result)\`

Whether the result is a failure, which narrows its type.
`;

const LINKS = {
	packageHref: "#package",
	title: "API reference",
	href: "#api",
	markdownHref: "#markdown",
	markdownUrl: "https://example.com/api.md",
	sourceUrl: "https://example.com/source",
};

export default {
	usual: () => (
		<StoryBlock column>
			<PackageApiView
				{...LINKS}
				name="@sdxc/result"
				description="Every export of @sdxc/result, with its signature."
			>
				{toRemix(unwrap(readContent(REFERENCE)), { components: DOCS_COMPONENTS })}
			</PackageApiView>
		</StoryBlock>
	),
	longName: () => (
		<StoryBlock column>
			<PackageApiView
				{...LINKS}
				name="@sdxc/catch-response-middleware"
				description="Every export of @sdxc/catch-response-middleware, with its signature."
			>
				<p>The package has one export, the middleware.</p>
			</PackageApiView>
		</StoryBlock>
	),
} satisfies Stories;
