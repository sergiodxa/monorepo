/**
 * The search field bare, and over a list it narrows as you type, down to the state where nothing
 * matches.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, on } from "@remix-run/component";
import { vstack } from "@sdxc/u/layout";
import { is, maxIs } from "@sdxc/u/size";

import { Empty } from "../app/empty.js";

import { Item } from "./item.js";
import { Label } from "./label.js";
import { SearchField } from "./search-field.js";
import { Text } from "./text.js";

/** What the field searches. */
const PACKAGES = [
	{ name: "@sdxc/result", summary: "A Result type for fallible calls" },
	{ name: "@sdxc/dates", summary: "Plain date and time helpers" },
	{ name: "@sdxc/highlight", summary: "Server-side syntax highlighting" },
	{ name: "@sdxc/icons", summary: "Lucide icons as components" },
	{ name: "@sdxc/spec", summary: "Executable specifications" },
];

/** A package search that narrows its list with every keystroke and brings it back when cleared. */
export const PackageSearch = clientEntry(
	import.meta.url,
	function PackageSearch(handle: Handle<{ query?: string }>) {
		let initial = handle.props.query ?? "";
		let query = initial;

		/** Takes the live value, which a press on the clear button changes too. */
		function readQuery(event: Event) {
			let target = event.target;
			if (!(target instanceof HTMLInputElement)) return;
			query = target.value.trim().toLowerCase();
			void handle.update();
		}

		return () => {
			let matches = PACKAGES.filter(
				(entry) => entry.name.includes(query) || entry.summary.toLowerCase().includes(query),
			);

			return (
				<div mix={[vstack({ gap: 3, align: "stretch" }), is("full"), maxIs("24rem")]}>
					<SearchField>
						<Label htmlFor="package-search">Search packages</Label>
						<SearchField.Control>
							<SearchField.Input
								id="package-search"
								name="q"
								defaultValue={initial}
								placeholder="result, dates, icons…"
								mix={on<HTMLInputElement, "input">("input", readQuery)}
							/>
							<SearchField.Clear commandfor="package-search" aria-label="Clear the search" />
						</SearchField.Control>
					</SearchField>
					{matches.length === 0 ? (
						<Empty>
							<Empty.Title>No packages match</Empty.Title>
							<Empty.Description>Try a shorter term, or clear the field.</Empty.Description>
						</Empty>
					) : (
						<div mix={vstack({ gap: 1, align: "stretch" })}>
							{matches.map((entry) => (
								<Item key={entry.name}>
									<Item.Content>
										<Item.Title>{entry.name}</Item.Title>
										<Item.Description>{entry.summary}</Item.Description>
									</Item.Content>
								</Item>
							))}
						</div>
					)}
					<Text>
						{matches.length} of {PACKAGES.length} packages
					</Text>
				</div>
			);
		};
	},
);

export default {
	withoutVisibleLabel: () => (
		<SearchField aria-label="Search the Acme docs" style={{ maxInlineSize: "24rem" }}>
			<SearchField.Input
				name="q"
				aria-label="Search the Acme docs"
				placeholder="Billing, webhooks, SSO…"
			/>
		</SearchField>
	),
	narrowsAList: () => <PackageSearch />,
	noMatches: () => <PackageSearch query="graphql" />,
} satisfies Stories;
