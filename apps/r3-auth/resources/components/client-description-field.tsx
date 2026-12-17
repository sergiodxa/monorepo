/**
 * The client forms' description box: a labelled multi-line field that shows the enclosing
 * `Form`'s message for `description`, so a refused description says why beside the box the
 * way the single-line fields do.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { block } from "@sdxc/u/layout";
import { mbe } from "@sdxc/u/size";
import { FieldError, Form, Label, TextArea } from "@sdxc/ui";

import { splitField } from "~/resources/components/split-field";

/** Longest description the box accepts, matching the validator. */
const DESCRIPTION_MAX_LENGTH = 280;

namespace ClientDescriptionField {
	export interface Props {
		label: string;
		placeholder: string;
		/** The stored description, when the client already has one. */
		defaultValue?: string;
	}
}

/** Renders the description box, marked invalid and described by its message when refused. */
export default function ClientDescriptionField(handle: Handle<ClientDescriptionField.Props>) {
	return () => {
		let { label, placeholder, defaultValue } = handle.props;
		let issue = handle.context.get(Form)?.getIssues("description")[0];

		return (
			<div mix={[splitField()]}>
				<Label htmlFor="client-description" mix={[block(), mbe(1.5)]}>
					{label}
				</Label>
				<TextArea
					id="client-description"
					name="description"
					rows={3}
					maxLength={DESCRIPTION_MAX_LENGTH}
					defaultValue={defaultValue}
					placeholder={placeholder}
					aria-invalid={issue ? "true" : undefined}
					aria-describedby={issue ? "client-description-error" : undefined}
				/>
				{issue && <FieldError id="client-description-error">{issue.message}</FieldError>}
			</div>
		);
	};
}
