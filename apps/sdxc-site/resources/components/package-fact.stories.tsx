/**
 * One fact about a package: a term with one value, and with enough of them to wrap.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import PackageFact from "~/resources/components/package-fact";

export default {
	oneValue: () => (
		<dl>
			<PackageFact label="License">MIT</PackageFact>
		</dl>
	),
	manyValues: () => (
		<dl>
			<PackageFact label="Runs on">
				{["Cloudflare Workers", "Bun", "Deno", "Node", "Chromium", "Firefox", "Safari"].map(
					(name) => (
						<span key={name}>{name}</span>
					),
				)}
			</PackageFact>
		</dl>
	),
} satisfies Stories;
