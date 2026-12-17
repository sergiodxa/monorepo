/**
 * The client forms' description box: a labelled multi-line field that shows the enclosing
 * `Form`'s message for `description`, so a refused description says why beside the box the
 * way the single-line fields do.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { vstack } from "@sdxc/u/layout";
import { Description, FieldError, Form, Label, TextArea } from "@sdxc/ui";

import { splitField } from "~/resources/components/split-field";

/** Longest description the box accepts, matching the validator. */
const DESCRIPTION_MAX_LENGTH = 280;

namespace ClientDescriptionField {
	export interface Props {
		label: string;
		/** Says where people read the description. */
		help: string;
		placeholder: string;
		/** The stored description, when the client already has one. */
		defaultValue?: string;
	}
}

/** Renders the description box, marked invalid and described by its message when refused. */
export default function ClientDescriptionField(handle: Handle<ClientDescriptionField.Props>) {
	return () => {
		let { label, help, placeholder, defaultValue } = handle.props;
		let issue = handle.context.get(Form)?.getIssues("description")[0];

		return (
			<div mix={[vstack({ gap: "0.5rem" }), splitField()]}>
				<Label htmlFor="client-description">{label}</Label>
				<Description id="client-description-help" data-caption="">
					{help}
				</Description>
				<TextArea
					id="client-description"
					name="description"
					rows={3}
					maxLength={DESCRIPTION_MAX_LENGTH}
					defaultValue={defaultValue}
					placeholder={placeholder}
					aria-invalid={issue ? "true" : undefined}
					aria-describedby={
						issue ? "client-description-help client-description-error" : "client-description-help"
					}
				/>
				{issue && <FieldError id="client-description-error">{issue.message}</FieldError>}
			</div>
		);
	};
}
