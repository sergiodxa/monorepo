/**
 * What a list shows with nothing in it: the first visit, and a search that matched nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { FileTextIcon, SearchIcon } from "@sdxc/icons";

import { Button } from "../components/button.js";

import { Empty } from "./empty.js";

export default {
	firstVisit: () => (
		<Empty>
			<Empty.Icon>
				<FileTextIcon />
			</Empty.Icon>
			<Empty.Title>No invoices yet</Empty.Title>
			<Empty.Description>The invoices you send appear here.</Empty.Description>
			<Empty.Action>
				<Button>New invoice</Button>
			</Empty.Action>
		</Empty>
	),
	noMatches: () => (
		<Empty>
			<Empty.Icon>
				<SearchIcon />
			</Empty.Icon>
			<Empty.Title>No invoices match “northwind”</Empty.Title>
			<Empty.Action>
				<Button variant="outline" color="neutral">
					Clear the search
				</Button>
			</Empty.Action>
		</Empty>
	),
} satisfies Stories;
