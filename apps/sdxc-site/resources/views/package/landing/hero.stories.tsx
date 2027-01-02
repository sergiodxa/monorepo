/**
 * A package's hero with everything it can say, and one with no example, no group and peers to
 * install.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryBlock } from "~/app/test/stories";
import { Fence } from "~/resources/components/markdown-blocks";
import LandingHero from "~/resources/views/package/landing/hero";

const LINKS = {
	href: "#package",
	markdownHref: "#markdown",
	markdownUrl: "https://example.com/package.md",
	sourceUrl: "https://example.com/source",
	apiHref: "#api",
};

const CODE = `import { isFailure } from "@sdxc/result";

let feed = await readFeed(url);
if (isFailure(feed)) return badRequest();`;

export default {
	usual: () => (
		<StoryBlock>
			<LandingHero
				{...LINKS}
				group="Foundations"
				name="@sdxc/result"
				description="Success and failure as values, so a function's type says how it can go wrong."
				packages={["@sdxc/result"]}
				example={
					<Fence language="ts" content={CODE}>
						{null}
					</Fence>
				}
				start={{ title: "Handle a failure as a value", href: "#start" }}
				facts={["6 guides", "No dependencies", "Runs anywhere"]}
			/>
		</StoryBlock>
	),
	bare: () => (
		<StoryBlock>
			<LandingHero
				{...LINKS}
				name="@sdxc/catch-response-middleware"
				description="Answers a request early from anywhere below a handler, by catching the response it throws and running everything after it as usual."
				packages={["@sdxc/catch-response-middleware", "@remix-run/fetch-router"]}
				manager="pnpm"
				start={{ title: "Read the guides", href: "#guides" }}
				facts={["1 guide"]}
			/>
		</StoryBlock>
	),
	deprecated: () => (
		<StoryBlock>
			<LandingHero
				{...LINKS}
				name="@sdxc/lazy-frame"
				description="A frame that loads its page once the reader reaches it."
				packages={["@sdxc/lazy-frame"]}
				deprecated={{
					reason: "Remix loads frames lazily by itself.",
					replacement: '<Frame loading="lazy">',
					migration: { title: "Move to Remix's lazy frames", id: "move" },
				}}
				start={{ title: "Move to Remix's lazy frames", href: "#move" }}
				facts={[]}
			/>
		</StoryBlock>
	),
} satisfies Stories;
