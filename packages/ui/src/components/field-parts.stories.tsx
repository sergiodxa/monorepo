/**
 * A field an app builds from the shared parts: the label, prefix, description and error arrange
 * themselves around a plain input.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import {
	FieldDescription,
	FieldErrorMessage,
	FieldLabel,
	FieldPrefix,
	FieldScope,
	wireField,
} from "./field-parts.js";

/** What the slug field takes: its name, its first value and the parts around it. */
interface SlugFieldProps {
	name: string;
	defaultValue?: string;
	children: RemixNode;
}

/** A slug input wired to whichever parts it is given. */
function SlugField(handle: Handle<SlugFieldProps>) {
	return () => {
		let { children, defaultValue, name } = handle.props;
		let field = wireField(handle, { slot: "slug-field", name, children });
		let { color, ...control } = field.control;

		return (
			<FieldScope context={field.context} mix={css({ maxInlineSize: "24rem" })}>
				{field.arrange(
					<input
						{...control}
						data-color={color}
						name={name}
						defaultValue={defaultValue}
						mix={css({
							flex: "1",
							minInlineSize: 0,
							padding: "0.5rem 0.75rem",
							font: "inherit",
							color: "var(--ui-neutral-fg-emphasis)",
							background: "transparent",
							border: "1px solid var(--ui-neutral-border)",
							borderRadius: "0.375rem",
							'&[data-color="danger"]': { borderColor: "var(--ui-danger-border)" },
						})}
					/>,
				)}
			</FieldScope>
		);
	};
}

export default {
	withAPrefix: () => (
		<SlugField name="slug" defaultValue="acme-design">
			<FieldLabel>Workspace address</FieldLabel>
			<FieldPrefix>acme.dev/</FieldPrefix>
			<FieldDescription>Lowercase letters, numbers and dashes.</FieldDescription>
		</SlugField>
	),
	invalid: () => (
		<SlugField name="taken-slug" defaultValue="Acme Design">
			<FieldLabel>Workspace address</FieldLabel>
			<FieldPrefix>acme.dev/</FieldPrefix>
			<FieldErrorMessage>Use lowercase letters, numbers and dashes.</FieldErrorMessage>
		</SlugField>
	),
} satisfies Stories;
