/**
 * The top of a package's page: its pitch beside an example, alone, and with the hub that follows
 * it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { LinkButton } from "@sdxc/ui";

import { Fence } from "~/resources/components/markdown-blocks";
import PackageHero from "~/resources/components/package-hero";

/** What every hero here shares. */
const PACKAGE = {
	href: "/pkg/result",
	manager: undefined,
	markdownHref: "/pkg/result.md",
	markdownUrl: "https://sdxc.dev/pkg/result.md",
	sourceUrl: "https://github.com/sergiodxa/monorepo",
};

/** The links under the pitch. */
function links() {
	return (
		<div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
			<LinkButton href="/docs/result" size="lg" color="brand">
				Handle a failure as a value
			</LinkButton>
			<LinkButton href="/pkg/result/api" size="lg" color="neutral" variant="outline">
				API reference
			</LinkButton>
		</div>
	);
}

export default {
	withExample: () => (
		<PackageHero
			{...PACKAGE}
			group="Foundations"
			name="@sdxc/result"
			description="Success and failure as values, so a function's type says how it can go wrong."
			packages={["@sdxc/result"]}
			example={
				<Fence
					language="ts"
					content={
						'import { isFailure } from "@sdxc/result";\n\nlet feed = await readFeed(url);\nif (isFailure(feed)) return badRequest();'
					}
				>
					{null}
				</Fence>
			}
		>
			{links()}
		</PackageHero>
	),
	alone: () => (
		<PackageHero
			{...PACKAGE}
			group={undefined}
			name="@sdxc/catch-response-middleware"
			description="A package with a long name, several peers to install beside it and no group of its own yet, whose pitch runs over more than one line."
			packages={["@sdxc/catch-response-middleware", "@remix-run/fetch-router", "@sdxc/result"]}
		>
			{links()}
		</PackageHero>
	),
	hub: () => (
		<PackageHero.Hub id="hub">
			<h2>Start here</h2>
			<p>The guides and references of the package follow its pitch.</p>
		</PackageHero.Hub>
	),
} satisfies Stories;
