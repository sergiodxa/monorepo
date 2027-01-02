/**
 * Delta's comment box: the shared rich-text field with GitHub-style references, suggesting
 * the repository's issues and pull requests after `#` and its people after `@`, so what it
 * highlights as typed is what the posted comment links.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type {
	RichTextFieldProps,
	RichTextPerson,
	RichTextReference,
} from "~/resources/views/demo-apps/rich-text-field";

import { RichTextField } from "~/resources/views/demo-apps/rich-text-field";

import { REPOSITORY } from "./data";
import { COPY } from "./labels";
import { allIssues } from "./records";
import { PEOPLE } from "./seed/people";
import { PULLS } from "./seed/pulls";

/** Every issue and pull request as seeded, newest number first, with its kind and state. */
function referenceItems(): RichTextReference[] {
	let issues = allIssues({ records: new Map(), comments: [] }, 0).map((issue) => ({
		number: issue.number,
		title: issue.title,
		detail: COPY.references.issue(issue.state),
	}));
	let pulls = PULLS.map((pull) => ({
		number: pull.number,
		title: pull.title,
		detail: COPY.references.pull(pull.state),
	}));
	return [...issues, ...pulls].sort((a, b) => b.number - a.number);
}

/** The org's members as `@` suggests them. */
function people(): RichTextPerson[] {
	return PEOPLE.map((person) => ({
		handle: person.handle,
		name: person.name,
		detail: person.role,
	}));
}

namespace CommentBox {
	export interface Props {
		/** The editable element's id, which a `<label for>` names. */
		id?: string;
		name: string;
		"aria-label": string;
		placeholder?: string;
		required?: boolean;
	}
}

/** The rich-text field's props for a comment box, every one plain data for the browser. */
function fieldProps(id: string, props: CommentBox.Props): RichTextFieldProps {
	return {
		id,
		name: props.name,
		"aria-label": props["aria-label"],
		placeholder: props.placeholder,
		required: props.required,
		variant: "field",
		toolbar: true,
		mentions: people(),
		mentionsLabel: COPY.references.people,
		references: { repository: REPOSITORY, items: referenceItems() },
		referencesLabel: COPY.references.menu,
	};
}

/**
 * A comment field posting Markdown under `name`, with the formatting toolbar and the
 * repository's references; a form refuses an empty `required` one unless its submitter
 * skips validation, as Close issue does.
 */
export function CommentBox(handle: Handle<CommentBox.Props>) {
	let id = handle.props.id ?? `delta-comment-${handle.id}`;
	return () => <RichTextField {...fieldProps(id, handle.props)} />;
}

/**
 * A comment box's empty slot for a form the page copies from a template: the diff island
 * renders the field into each copy from the props the slot carries as JSON.
 */
export function CommentBoxSlot(handle: Handle<CommentBox.Props>) {
	return () => (
		<div data-delta-draft-field={JSON.stringify(fieldProps("delta-line-comment", handle.props))} />
	);
}
