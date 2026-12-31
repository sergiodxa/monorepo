/**
 * The landing: the whole catalog it sells, a catalog of one operation, and an operation whose name,
 * package and description are longer than any on sale, to see the table give way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { Operation } from "~/config/catalog";

import { OPERATIONS } from "~/config/catalog";
import HomeView from "~/resources/views/home";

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
	usual: () => <HomeView operations={OPERATIONS} />,
	oneOperation: () => <HomeView operations={OPERATIONS.slice(0, 1)} />,
	longOperation: () => <HomeView operations={[LONG_OPERATION, ...OPERATIONS.slice(0, 2)]} />,
} satisfies Stories;
