/**
 * The operations on sale: the whole catalog, a single operation, and one whose id, package and
 * description are longer than any on sale, to see the table give way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { Operation } from "~/config/catalog";

import { StorySection } from "~/app/test/stories";
import { OPERATIONS } from "~/config/catalog";
import Catalog from "~/resources/views/home/catalog";

/** An operation wider than its table on a phone. */
const LONG_OPERATION: Operation = {
	id: "microformats.representativeCard",
	title: "Find the representative card",
	description:
		"Read a page's HTML, find the h-card that speaks for whoever publishes it, and return the name, photo and every profile it claims.",
	package: "@sdxc/structured-headers",
	amount: "1250000",
	priceUsd: "$1.25",
	exampleInput: { html: "<p class='h-card'>Ada</p>" },
	exampleOutput: { name: "Ada" },
};

export default {
	usual: () => (
		<StorySection>
			<Catalog operations={OPERATIONS} />
		</StorySection>
	),
	oneOperation: () => (
		<StorySection>
			<Catalog operations={OPERATIONS.slice(0, 1)} />
		</StorySection>
	),
	longOperation: () => (
		<StorySection>
			<Catalog operations={[LONG_OPERATION, ...OPERATIONS.slice(0, 2)]} />
		</StorySection>
	),
} satisfies Stories;
