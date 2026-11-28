/**
 * A blog's sign-up form: an email field and a submit button that sit side by side when the
 * form has room and stack on a narrow one, measured from the form's own width so it fits a
 * sidebar and a page column alike. It posts, so the address never lands in a URL.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "remix/component";

import { mergeMix, raw } from "@sdxc/u/general";
import { flex, gap, items } from "@sdxc/u/layout";

import { Button } from "../components/button.js";
import { TextField } from "../components/text-field.js";

/**
 * The field's preferred width. With the button beside it, the pair wraps onto two lines once
 * the form is narrower than about 30rem, and each line then fills the form.
 */
const FIELD_BASIS = "22rem";

/** Prop types for {@link NewsletterForm}. */
export namespace NewsletterForm {
	/** Every native `<form>` attribute except `method` and `children`, plus the sign-up copy. */
	export interface Props extends Omit<TagProps<"form">, "method" | "action" | "children"> {
		/** The blog's sign-up address, which the form posts to. */
		action: string;
		/** The field's visible label. @default "Email address" */
		label?: string;
		/** The button's label. @default "Subscribe" */
		submitLabel?: string;
		/** @default "you@example.com" */
		placeholder?: string;
		/** The field's name in the posted body. @default "email" */
		name?: string;
	}
}

/**
 * Renders a `method="post"` form whose required email field fills the row beside its button;
 * once the pair no longer fits, the button drops below and spans the form. The server answers
 * the post with its own confirmation page, so the form works with script off.
 *
 * @example
 * <NewsletterForm action="/subscribe" />
 * @example
 * <NewsletterForm action="/subscribe" label="Get the monthly letter" submitLabel="Send it to me" />
 */
export function NewsletterForm(handle: Handle<NewsletterForm.Props>) {
	return () => {
		let {
			action,
			label = "Email address",
			submitLabel = "Subscribe",
			placeholder = "you@example.com",
			name = "email",
			mix,
			...rest
		} = handle.props;
		return (
			<form
				data-slot="newsletter-form"
				{...rest}
				method="post"
				action={action}
				mix={mergeMix([flex(), items("end"), gap(2), raw({ flexWrap: "wrap" })], mix)}
			>
				<TextField
					label={label}
					type="email"
					name={name}
					autoComplete="email"
					placeholder={placeholder}
					required
					mix={[raw({ flex: `999 1 ${FIELD_BASIS}`, minInlineSize: 0 })]}
				/>
				<Button type="submit" color="brand" mix={[raw({ flex: "1 0 auto" })]}>
					{submitLabel}
				</Button>
			</form>
		);
	};
}
