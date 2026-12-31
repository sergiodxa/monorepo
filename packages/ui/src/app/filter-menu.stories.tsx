/**
 * A branch picker with two tabs of links, and a label picker with a checkbox for each label.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { GitBranchIcon } from "@sdxc/icons";

import { FilterMenu } from "./filter-menu.js";

/** The repository's branches, newest work first. */
const BRANCHES = [
	"main",
	"fix/tokenizer-offsets",
	"feat/incremental-parse",
	"feat/lsp-hover",
	"chore/bump-vite",
	"release/2.4",
	"release/2.3",
	"perf/arena-allocator",
	"docs/grammar-reference",
];

/** The repository's release tags, newest first. */
const TAGS = ["v2.4.1", "v2.4.0", "v2.3.2", "v2.3.1", "v2.3.0", "v2.2.0"];

/** A ref's address. */
function refHref(ref: string): string {
	return `/acme/delta/tree/${ref}`;
}

/** The repository's labels, with the two this issue carries selected. */
const LABELS: FilterMenu.Item[] = [
	{
		value: "bug",
		label: "bug",
		description: "Something isn't working",
		color: "#d73a4a",
		selected: true,
	},
	{
		value: "parser",
		label: "area: parser",
		description: "Tokenizer, grammar and AST",
		color: "#5319e7",
		selected: true,
	},
	{
		value: "enhancement",
		label: "enhancement",
		description: "New feature or request",
		color: "#a2eeef",
	},
	{
		value: "good-first-issue",
		label: "good first issue",
		description: "Good for newcomers",
		color: "#7057ff",
	},
	{
		value: "needs-triage",
		label: "needs triage",
		description: "Waiting on a maintainer to sort it",
		color: "#fbca04",
	},
	{
		value: "performance",
		label: "performance",
		description: "Slower or heavier than it should be",
		color: "#0e8a16",
	},
	{
		value: "docs",
		label: "documentation",
		description: "Improvements or additions to the docs",
		color: "#0075ca",
	},
	{
		value: "wontfix",
		label: "wontfix",
		description: "This will not be worked on",
		color: "#e4e669",
	},
];

/** Branches and tags to go to, in two tabs. */
function BranchPicker() {
	return () => (
		<FilterMenu id="ref-picker">
			<FilterMenu.Trigger>
				<GitBranchIcon size={16} aria-hidden="true" /> main
			</FilterMenu.Trigger>
			<FilterMenu.Popover>
				<FilterMenu.Title>Switch branches/tags</FilterMenu.Title>
				<FilterMenu.List
					mode="navigate"
					tabs
					groups={[
						{
							label: "Branches",
							items: BRANCHES.map((branch) => ({
								value: branch,
								label: branch,
								href: refHref(branch),
								badge: branch === "main" ? "default" : undefined,
								selected: branch === "main",
							})),
						},
						{
							label: "Tags",
							items: TAGS.map((tag) => ({ value: tag, label: tag, href: refHref(tag) })),
						},
					]}
					filterAction="/acme/delta/branches"
					labels={{
						filter: "Find a branch…",
						empty: "Nothing to show",
						more: "{count} more",
						save: "Save",
						tabs: "Ref type",
					}}
				/>
				<FilterMenu.Footer>
					<a href="/acme/delta/branches">View all branches</a>
				</FilterMenu.Footer>
			</FilterMenu.Popover>
		</FilterMenu>
	);
}

/** Labels to check, several at once. */
function LabelPicker() {
	return () => (
		<FilterMenu id="issue-labels">
			<FilterMenu.Trigger>Labels</FilterMenu.Trigger>
			<FilterMenu.Popover>
				<FilterMenu.Title>Apply labels to this issue</FilterMenu.Title>
				<FilterMenu.List
					mode="multiple"
					name="label"
					action="/acme/delta/issues/231/labels"
					groups={[{ label: "Labels", items: LABELS }]}
					labels={{
						filter: "Filter labels",
						empty: "No labels match",
						more: "{count} more",
						save: "Save",
					}}
				/>
			</FilterMenu.Popover>
		</FilterMenu>
	);
}

export default {
	branchPicker: () => <BranchPicker />,
	labelPicker: () => <LabelPicker />,
	branchPickerOpen: () => (
		<div data-story-press="button">
			<BranchPicker />
		</div>
	),
	labelPickerOpen: () => (
		<div data-story-press="button">
			<LabelPicker />
		</div>
	),
} satisfies Stories;
