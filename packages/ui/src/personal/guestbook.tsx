/**
 * A guestbook or visitors' book laid open: one page to sign with a plain POST form and a
 * thank-you once signed, the facing page the signatures so far. It works with script off,
 * since signing is a form that posts and redirects back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { mergeMix, raw } from "@sdxc/u/general";
import { container } from "@sdxc/u/layout";

/** The container the book lays its pages out against. */
const CONTAINER_NAME = "ui-guestbook";

/** Book width from which the two pages lie side by side. */
const OPEN_WIDTH = "52rem";

/** The rule under each signature and between stacked pages. */
const RULE = "var(--ui-guestbook-rule-color, var(--ui-neutral-border))";

/**
 * Prop types for {@link Guestbook} and its compound parts.
 */
export namespace Guestbook {
	/**
	 * The custom properties the book reads, set on it through `mix` or `style`; each falls back
	 * to the default look.
	 */
	export interface CustomProperties {
		/** The pages' paper. */
		"--ui-guestbook-bg"?: string;
		/** The shadow in the gutter between two open pages. */
		"--ui-guestbook-gutter-color"?: string;
		/** The space inside each page. */
		"--ui-guestbook-padding"?: string;
		/** The rule under each signature and between stacked pages. */
		"--ui-guestbook-rule-color"?: string;
		/** The rule's style, such as `dashed`. */
		"--ui-guestbook-rule-style"?: string;
		/** The typeface messages are written in. */
		"--ui-guestbook-message-font-family"?: string;
		/** The typeface names are signed in, such as a handwriting face. */
		"--ui-guestbook-name-font-family"?: string;
		/** The signed names' colour. */
		"--ui-guestbook-name-fg"?: string;
		/** The thank-you's surface. */
		"--ui-guestbook-thanks-bg"?: string;
		/** The colour of the thank-you's leading edge. */
		"--ui-guestbook-thanks-edge-color"?: string;
	}

	/** Every native `<section>` attribute. */
	export interface Props extends TagProps<"section"> {}

	/** Every native `<div>` attribute. */
	export interface PageProps extends TagProps<"div"> {}

	/** Every native `<form>` attribute; `method` is `post` unless set. */
	export interface FormProps extends TagProps<"form"> {}

	/** Every native `<div>` attribute. */
	export interface ThanksProps extends TagProps<"div"> {}

	/** Every native `<ol>` attribute, plus the signatures and how each is drawn. */
	export interface EntriesProps<T> extends Omit<TagProps<"ol">, "children"> {
		items: readonly T[];
		/** Draws one signature as a {@link Guestbook.Entry}, in order. */
		children: (item: T, index: number) => RemixNode;
	}

	/** Every native `<li>` attribute. */
	export interface EntryProps extends TagProps<"li"> {}

	/** Every native `<p>` attribute. */
	export interface MessageProps extends TagProps<"p"> {}

	/** Every native `<p>` attribute; the first child is the name, the rest where and when. */
	export interface SignatureProps extends TagProps<"p"> {}
}

/**
 * Renders the book as a `<section>` of paper and a size container; its
 * {@link Guestbook.Page}s stack on a narrow column and lie open side by side from 52rem, with
 * a shadow down the gutter.
 *
 * @param handle Runtime handle carrying the host `<section>`'s props.
 * @returns The render function producing the book.
 * @example
 * <Guestbook aria-label="Guestbook">
 * 	<Guestbook.Page>
 * 		<h2>Sign the book</h2>
 * 		{signed ? <Guestbook.Thanks>Thank you for signing.</Guestbook.Thanks> : null}
 * 		<Guestbook.Form action="/guestbook">…fields…</Guestbook.Form>
 * 	</Guestbook.Page>
 * 	<Guestbook.Page>
 * 		<h2>Who came by</h2>
 * 		<Guestbook.Entries items={entries}>
 * 			{(entry) => (
 * 				<Guestbook.Entry>
 * 					<Guestbook.Message>{entry.message}</Guestbook.Message>
 * 					<Guestbook.Signature><span>{entry.name}</span><span>from {entry.from}</span></Guestbook.Signature>
 * 				</Guestbook.Entry>
 * 			)}
 * 		</Guestbook.Entries>
 * 	</Guestbook.Page>
 * </Guestbook>
 */
export function Guestbook(handle: Handle<Guestbook.Props>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<section
				data-slot="guestbook"
				{...rest}
				mix={mergeMix(
					[
						container(CONTAINER_NAME),
						raw({ boxSizing: "border-box", inlineSize: "100%" }),
						raw({
							backgroundColor: "var(--ui-guestbook-bg, var(--ui-neutral-bg-tint))",
							boxShadow:
								"0 0 0 1px var(--ui-neutral-border), 0 24px 40px -28px color-mix(in oklch, black 55%, transparent)",
						}),
					],
					mix,
				)}
			>
				<div
					data-slot="guestbook-pages"
					mix={[
						raw({
							display: "grid",
							blockSize: "100%",
							[`@container ${CONTAINER_NAME} (min-width: ${OPEN_WIDTH})`]: {
								gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
								backgroundImage:
									"linear-gradient(90deg, transparent calc(50% - 1.5rem), var(--ui-guestbook-gutter-color, color-mix(in oklch, black 10%, transparent)) 50%, transparent calc(50% + 1.5rem))",
							},
						}),
					]}
				>
					{children}
				</div>
			</section>
		);
	};
}

/**
 * One page of the open book: the page to sign, or the page of signatures. A page after the
 * first sits under a rule while the pages stack.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the page.
 * @example <Guestbook.Page>…</Guestbook.Page>
 */
Guestbook.Page = function GuestbookPage(handle: Handle<Guestbook.PageProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="guestbook-page"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "flex",
							flexDirection: "column",
							alignItems: "stretch",
							gap: "1.25rem",
							minInlineSize: 0,
							padding: "var(--ui-guestbook-padding, clamp(1.25rem, 5cqi, 3rem))",
							"& > :is(h1, h2, h3, h4, h5, h6)": { margin: 0 },
							"&:not(:first-child)": { borderBlockStart: `1px solid ${RULE}` },
							[`@container ${CONTAINER_NAME} (min-width: ${OPEN_WIDTH})`]: {
								"&:not(:first-child)": { borderBlockStart: "0" },
							},
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The signing form, a `<form method="post">` that stacks the fields written inside it, so a
 * signature posts and the server redirects back to the book.
 *
 * @param handle Runtime handle carrying the host `<form>`'s props.
 * @returns The render function producing the form.
 * @example
 * <Guestbook.Form action="/guestbook">
 * 	<TextField name="name" required><TextField.Label>Your name</TextField.Label></TextField>
 * 	<Button type="submit">Sign the book</Button>
 * </Guestbook.Form>
 */
Guestbook.Form = function GuestbookForm(handle: Handle<Guestbook.FormProps>) {
	return () => {
		let { method = "post", mix, ...rest } = handle.props;
		return (
			<form
				data-slot="guestbook-form"
				method={method}
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "grid",
							gap: "1.1rem",
							justifyItems: "stretch",
							"& > :is(button, [type='submit'])": { justifySelf: "start" },
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The thank-you shown once a visitor has signed, announced politely as a status and set on
 * a tinted surface with an accent edge. Render it in place of, or above, the form.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the thank-you.
 * @example <Guestbook.Thanks>Your line is in the book.</Guestbook.Thanks>
 */
Guestbook.Thanks = function GuestbookThanks(handle: Handle<Guestbook.ThanksProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="guestbook-thanks"
				role="status"
				{...rest}
				mix={mergeMix(
					[
						raw({
							padding: "1rem 1.125rem",
							borderInlineStart:
								"4px solid var(--ui-guestbook-thanks-edge-color, var(--ui-brand-bg-solid))",
							backgroundColor: "var(--ui-guestbook-thanks-bg, var(--ui-brand-bg-tint))",
							lineHeight: 1.5,
							"& > * + *": { marginBlockStart: "0.5rem" },
							"& > p": { marginBlock: "0" },
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The signatures as an `<ol>` in the order given, newest first when the caller sorts them so,
 * each drawn by `children` as a {@link Guestbook.Entry}.
 *
 * @param handle Runtime handle carrying the host `<ol>`'s props.
 * @returns The render function producing the list.
 * @example <Guestbook.Entries items={entries}>{(entry) => <Guestbook.Entry>…</Guestbook.Entry>}</Guestbook.Entries>
 */
Guestbook.Entries = function GuestbookEntries<T>(handle: Handle<Guestbook.EntriesProps<T>>) {
	return () => {
		let { children, items, mix, ...rest } = handle.props;
		return (
			<ol
				data-slot="guestbook-entries"
				{...rest}
				mix={mergeMix(
					[raw({ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: "1.25rem" })],
					mix,
				)}
			>
				{items.map((item, index) => children(item, index))}
			</ol>
		);
	};
};

/**
 * One signature as an `<li>`: a {@link Guestbook.Message} over its
 * {@link Guestbook.Signature}, ruled off from the next.
 *
 * @param handle Runtime handle carrying the host `<li>`'s props.
 * @returns The render function producing the entry.
 * @example <Guestbook.Entry>…</Guestbook.Entry>
 */
Guestbook.Entry = function GuestbookEntry(handle: Handle<Guestbook.EntryProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<li
				data-slot="guestbook-entry"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "grid",
							gap: "0.5rem",
							paddingBlockEnd: "1.25rem",
							borderBlockEnd: `1px var(--ui-guestbook-rule-style, dashed) ${RULE}`,
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * What the visitor wrote, in the message typeface with balanced wrapping.
 *
 * @param handle Runtime handle carrying the host `<p>`'s props.
 * @returns The render function producing the message.
 * @example <Guestbook.Message>Lovely house. The garden made me want to plant beans.</Guestbook.Message>
 */
Guestbook.Message = function GuestbookMessage(handle: Handle<Guestbook.MessageProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="guestbook-message"
				{...rest}
				mix={mergeMix(
					[
						raw({
							margin: 0,
							fontFamily: "var(--ui-guestbook-message-font-family, inherit)",
							fontSize: "1.0625rem",
							lineHeight: 1.55,
							textWrap: "pretty",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Who signed, as a wrapping line: the first child is the name, signed larger in the name
 * typeface, and the rest (where from, a `<time>`) follow in small muted text.
 *
 * @param handle Runtime handle carrying the host `<p>`'s props.
 * @returns The render function producing the signature.
 * @example
 * <Guestbook.Signature>
 * 	<span>Wren</span>
 * 	<span>from Bristol, <time datetime="2026-11-02">2 November</time></span>
 * </Guestbook.Signature>
 */
Guestbook.Signature = function GuestbookSignature(handle: Handle<Guestbook.SignatureProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="guestbook-signature"
				{...rest}
				mix={mergeMix(
					[
						raw({
							margin: 0,
							display: "flex",
							flexWrap: "wrap",
							alignItems: "baseline",
							gap: "0.25rem 0.75rem",
							fontSize: "0.875rem",
							color: "var(--ui-neutral-fg-muted)",
							"& > :first-child": {
								fontFamily: "var(--ui-guestbook-name-font-family, inherit)",
								fontSize: "1.25rem",
								fontWeight: 500,
								color: "var(--ui-guestbook-name-fg, var(--ui-neutral-fg-emphasis))",
							},
						}),
					],
					mix,
				)}
			/>
		);
	};
};
