/**
 * Island that finishes a {@link DocsNav} in the browser: the sidebar opens scrolled to the
 * current page, and an optional field filters its pages by title as the reader types. It renders
 * only the field, so the tree it acts on stays server HTML however many pages it holds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent, Handle } from "@remix-run/component";

import { clientEntry } from "@remix-run/component";

import { SearchField } from "../components/search-field.js";

import { docsNavTools } from "./mixins/docs-nav-tools.js";

/** Prop types for {@link DocsNavTools}. */
export namespace DocsNavTools {
	/** Plain data only, since the props cross into the browser with the island. */
	export type Props = {
		/**
		 * The title filter's field: its id and the id of the label naming it, the query
		 * parameter it submits as, its placeholder and the query the page was rendered for.
		 * Unset, the island draws no field and its form stays hidden, revealing the current
		 * page only.
		 */
		field?: {
			inputId: string;
			labelId: string;
			name: string;
			placeholder?: string;
			defaultValue: string;
		};
	};
}

/**
 * Renders the filter field inside a `GET` form on the current address, so before or without
 * script, Enter reloads the page filtered by the server. `DocsNav` and `DocsNav.FilterInput`
 * place it; load
 * `@sdxc/ui/docs/docs-nav-tools` in the browser entry to filter as the reader types.
 */
export const DocsNavTools: EntryComponent<DocsNavTools.Props> = clientEntry(
	"@sdxc/ui/docs/docs-nav-tools#DocsNavTools",
	function DocsNavTools(handle: Handle<DocsNavTools.Props>) {
		return () => {
			let { field } = handle.props;
			return (
				<form method="get" hidden={field ? undefined : true} mix={[docsNavTools()]}>
					{field ? (
						<SearchField aria-labelledby={field.labelId}>
							<SearchField.Input
								id={field.inputId}
								name={field.name}
								defaultValue={field.defaultValue}
								placeholder={field.placeholder}
								autocomplete="off"
							/>
						</SearchField>
					) : null}
				</form>
			);
		};
	},
);
