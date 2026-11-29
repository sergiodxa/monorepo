/**
 * Live preview for the shared field parts. A custom control gets the same caption,
 * description and addon wiring `TextField` has by resolving it with `wireField()` and
 * publishing it through `FieldScope`, so the example builds one around a native `<input>`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import {
	FieldDescription,
	FieldLabel,
	FieldPrefix,
	FieldScope,
	wireField,
} from "@sdxc/ui/field-parts";
import { css } from "remix/component";

/** The source the page shows, matching the markup below apart from the preview's own sizing. */
const FIELD_PARTS_CODE = `function SlugField(handle: Handle<{ name: string; children: RemixNode }>) {
	return () => {
		let field = wireField(handle, {
			slot: "slug-field",
			name: handle.props.name,
			children: handle.props.children,
		});
		let { color, ...control } = field.control;

		return (
			<FieldScope context={field.context}>
				{field.arrange(
					<input {...control} data-color={color} name={handle.props.name} />,
				)}
			</FieldScope>
		);
	};
}

<SlugField name="slug">
	<FieldLabel>Workspace address</FieldLabel>
	<FieldPrefix>sdxc.dev/</FieldPrefix>
	<FieldDescription>Lowercase letters, numbers and dashes.</FieldDescription>
</SlugField>`;

/** Props of the preview's custom field: the control's `name` and the parts to wire to it. */
interface SlugFieldProps {
	name: string;
	defaultValue?: string;
	children: RemixNode;
}

/**
 * A labelled slug input built from the shared parts: `wireField()` hands the native
 * `<input>` its id and `aria-*` links, and `arrange()` joins the prefix to it.
 *
 * @param handle Runtime handle carrying the control's name, value and parts.
 * @returns The render function producing the field.
 */
function SlugField(handle: Handle<SlugFieldProps>) {
	return () => {
		let field = wireField(handle, {
			slot: "slug-field",
			name: handle.props.name,
			children: handle.props.children,
		});
		let { color, ...control } = field.control;

		return (
			<FieldScope context={field.context} mix={css({ inlineSize: "100%", maxInlineSize: "24rem" })}>
				{field.arrange(
					<input
						{...control}
						data-color={color}
						name={handle.props.name}
						defaultValue={handle.props.defaultValue}
						mix={css({
							flex: "1",
							minInlineSize: "0",
							paddingBlock: "0.5rem",
							paddingInline: "0.75rem",
							font: "inherit",
							color: "var(--ui-neutral-fg)",
							background: "var(--ui-neutral-bg)",
							border: "1px solid var(--ui-neutral-border)",
							borderRadius: "0.375rem",
						})}
					/>,
				)}
			</FieldScope>
		);
	};
}

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: FIELD_PARTS_CODE,
	render: () => (
		<SlugField name="slug" defaultValue="acme-design">
			<FieldLabel>Workspace address</FieldLabel>
			<FieldPrefix>sdxc.dev/</FieldPrefix>
			<FieldDescription>Lowercase letters, numbers and dashes.</FieldDescription>
		</SlugField>
	),
};
