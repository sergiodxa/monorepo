/**
 * A blog's sign-up form as composable parts: an email field and a submit button that sit side
 * by side when the form has room and stack on a narrow one, measured from the form's own width
 * so it fits a sidebar and a page column alike. It posts, so the address never lands in a URL.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { mergeMix, raw } from "@sdxc/u/general";
import { flex, gap, items } from "@sdxc/u/layout";

import { Button } from "../components/button.js";
import { Input } from "../components/input.js";
import { Label } from "../components/label.js";
import { fieldStackLayout } from "../styles/field-stack-layout.js";

/**
 * The field's preferred width. With the button beside it, the pair wraps onto two lines once
 * the form is narrower than about 30rem, and each line then fills the form.
 */
const FIELD_BASIS = "22rem";

/** Prop types for {@link NewsletterForm} and its compound parts. */
export namespace NewsletterForm {
	/** Every native `<form>` attribute except `method`, with the sign-up address required. */
	export interface Props extends Omit<TagProps<"form">, "method" | "action"> {
		/** The blog's sign-up address, which the form posts to. */
		action: string;
	}

	/** What a form shares with its parts. */
	export interface Context {
		/** The email control's `id`, which its label points at. */
		inputId: string;
	}

	/** Every native `<div>` attribute; holds the label over its control. */
	export interface FieldProps extends TagProps<"div"> {}

	/** Every native `<label>` attribute; its children are the field's visible label. */
	export interface LabelProps extends Label.Props {}

	/**
	 * Every native `<input>` attribute but `type`, which stays `email`; `name` and
	 * `placeholder` have sign-up defaults.
	 */
	export interface InputProps extends Omit<TagProps<"input">, "type" | "role"> {
		/** The focus ring's colour role. */
		color?: Input.Color;
	}

	/** Every native `<button>` attribute; its children are the button's label. */
	export interface SubmitProps extends Button.Props {}
}

/**
 * Renders a `method="post"` form laying out its parts in a wrapping row: the
 * {@link NewsletterForm.Field} fills the row beside the {@link NewsletterForm.Submit}, and
 * once the pair no longer fits, the button drops below and spans the form. The server answers
 * the post with its own confirmation page, so the form works with script off.
 *
 * @param handle Runtime handle carrying the form's props.
 * @returns The render function producing the form.
 * @example
 * <NewsletterForm action="/subscribe">
 * 	<NewsletterForm.Field>
 * 		<NewsletterForm.Label>Email address</NewsletterForm.Label>
 * 		<NewsletterForm.Input />
 * 	</NewsletterForm.Field>
 * 	<NewsletterForm.Submit>Subscribe</NewsletterForm.Submit>
 * </NewsletterForm>
 */
export function NewsletterForm(handle: Handle<NewsletterForm.Props, NewsletterForm.Context>) {
	let inputId = `${handle.id}-email`;
	return () => {
		let { mix, ...rest } = handle.props;
		handle.context.set({ inputId });
		return (
			<form
				data-slot="newsletter-form"
				{...rest}
				method="post"
				mix={mergeMix([flex(), items("end"), gap(2), raw({ flexWrap: "wrap" })], mix)}
			/>
		);
	};
}

/**
 * The label and its control stacked, taking the row's free width beside the button down to
 * a shared minimum, past which the row wraps.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the field.
 * @example
 * <NewsletterForm.Field>
 * 	<NewsletterForm.Label>Email address</NewsletterForm.Label>
 * 	<NewsletterForm.Input />
 * </NewsletterForm.Field>
 */
NewsletterForm.Field = function NewsletterFormField(handle: Handle<NewsletterForm.FieldProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="newsletter-form-field"
				{...rest}
				mix={mergeMix(
					[fieldStackLayout(), raw({ flex: `999 1 ${FIELD_BASIS}`, minInlineSize: 0 })],
					mix,
				)}
			/>
		);
	};
};

/**
 * The field's visible label, tied to the form's email control; inside a
 * {@link NewsletterForm} it points at the form's control whatever `htmlFor` says.
 *
 * @param handle Runtime handle carrying the host `<label>`'s props.
 * @returns The render function producing the label.
 * @example <NewsletterForm.Label>Get the monthly letter</NewsletterForm.Label>
 */
NewsletterForm.Label = function NewsletterFormLabel(handle: Handle<NewsletterForm.LabelProps>) {
	return () => {
		let context = handle.context.get(NewsletterForm) as NewsletterForm.Context | undefined;
		return <Label data-slot="newsletter-form-label" htmlFor={context?.inputId} {...handle.props} />;
	};
};

/**
 * The required email control the form posts, named `email` and filled in by the browser's
 * saved address; set `name` or `placeholder` to change either. Inside a {@link NewsletterForm}
 * its `id` is the one the form's label points at.
 *
 * @param handle Runtime handle carrying the host `<input>`'s props.
 * @returns The render function producing the control.
 * @example <NewsletterForm.Input />
 * @example <NewsletterForm.Input name="address" placeholder="name@site.com" />
 */
NewsletterForm.Input = function NewsletterFormInput(handle: Handle<NewsletterForm.InputProps>) {
	return () => {
		let {
			id,
			name = "email",
			placeholder = "you@example.com",
			autoComplete = "email",
			required = true,
			...rest
		} = handle.props;
		let context = handle.context.get(NewsletterForm) as NewsletterForm.Context | undefined;
		return (
			<Input
				data-slot="newsletter-form-input"
				{...rest}
				id={context?.inputId ?? id}
				name={name}
				placeholder={placeholder}
				autoComplete={autoComplete}
				required={required}
				type="email"
			/>
		);
	};
};

/**
 * The form's submit button in the brand colour, growing to fill its line once it wraps below
 * the field.
 *
 * @param handle Runtime handle carrying the host `<button>`'s props.
 * @returns The render function producing the button.
 * @example <NewsletterForm.Submit>Subscribe</NewsletterForm.Submit>
 */
NewsletterForm.Submit = function NewsletterFormSubmit(handle: Handle<NewsletterForm.SubmitProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<Button
				data-slot="newsletter-form-submit"
				color="brand"
				{...rest}
				type="submit"
				mix={mergeMix([raw({ flex: "1 0 auto" })], mix)}
			/>
		);
	};
};
