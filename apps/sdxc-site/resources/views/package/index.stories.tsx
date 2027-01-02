/**
 * The list of packages by group, with a long name and a long description among them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { PackageEntry } from "~/app/services/packages";

import { StoryBlock } from "~/app/test/stories";
import PackagesView from "~/resources/views/package/index";

/** A package with nothing but what the list draws. */
function entry(directory: string, description: string): PackageEntry {
	return {
		directory,
		name: `@sdxc/${directory}`,
		description,
		license: "MIT",
		standalone: true,
		frameworkFree: true,
		subpaths: ["."],
		internalDependencies: [],
		externalDependencies: [],
		peers: [],
		deprecated: null,
	};
}

export default {
	usual: () => (
		<StoryBlock column>
			<PackagesView
				description="Every package, by the problem it solves."
				groups={[
					{
						title: "Foundations",
						packages: [
							entry("result", "Success and failure as values."),
							entry("dates", "Calendar days, ranges and time zones without a library of locales."),
						],
					},
					{
						title: "HTTP",
						packages: [
							entry(
								"catch-response-middleware",
								"Answers a request early from anywhere below a handler, by catching the response it throws and running everything after it as usual.",
							),
						],
					},
				]}
			/>
		</StoryBlock>
	),
} satisfies Stories;
