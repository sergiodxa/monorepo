/**
 * Related objects from across a personal collection, each a label linking to the object with
 * the owner's reason for keeping them together, so a visitor wanders from a film to a record
 * to a key. A list with nothing in it renders nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { mergeMix, raw, vars } from "@sdxc/u/general";
import { motionSafe } from "@sdxc/u/responsive";

/**
 * Prop types for {@link CrossRefs} and its compound parts.
 */
export namespace CrossRefs {
	/**
	 * The custom properties the list reads, set on it through `mix` or `style`; each falls back
	 * to the default look.
	 */
	export interface CustomProperties {
		/** The narrowest a label gets before the list drops a column. */
		"--ui-cross-refs-min"?: string;
		/** The space between labels. */
		"--ui-cross-refs-gap"?: string;
		/** A label's paper. */
		"--ui-cross-refs-item-bg"?: string;
		/** A label's border colour, which turns brand under the pointer. */
		"--ui-cross-refs-item-border-color"?: string;
		/** The kind's chip; set it per item to key each collection by colour. */
		"--ui-cross-refs-kind-color"?: string;
		/** The kind's typeface. */
		"--ui-cross-refs-kind-font-family"?: string;
		/** The title's typeface. */
		"--ui-cross-refs-title-font-family"?: string;
		/** The reason's typeface. */
		"--ui-cross-refs-reason-font-family"?: string;
	}

	/** Every native `<ul>` attribute, plus the related objects and how each is drawn. */
	export interface Props<T> extends Omit<TagProps<"ul">, "children"> {
		items: readonly T[];
		/** Draws one related object as a {@link CrossRefs.Item}, in order. */
		children: (item: T, index: number) => RemixNode;
		/** Degrees every other label leans, the rest leaning back, as if pinned up. @default 0 */
		tilt?: number;
	}

	/** Every native `<a>` attribute; `href` is the related object's page. */
	export type ItemProps = TagProps<"a"> & { href: string };

	/** Every native `<span>` attribute; names the collection, such as `No. 0412 · Records`. */
	export interface KindProps extends TagProps<"span"> {}

	/** Every native `<span>` attribute. */
	export interface TitleProps extends TagProps<"span"> {}

	/** Every native `<span>` attribute; why the two belong together. */
	export interface ReasonProps extends TagProps<"span"> {}
}

/**
 * Renders the related objects as a `<ul>` of labels, as many across as fit at
 * `--ui-cross-refs-min`, each drawn by `children`; with no items it renders nothing, so a page
 * can always write it. With `tilt`, labels lean alternately and straighten under the pointer.
 *
 * @param handle Runtime handle carrying the host `<ul>`'s props.
 * @returns The render function producing the list, or nothing for an empty one.
 * @example
 * <CrossRefs items={related} aria-labelledby="kept-near" tilt={1}>
 * 	{(ref) => (
 * 		<CrossRefs.Item href={ref.href}>
 * 			<CrossRefs.Kind>{ref.number} · {ref.collection}</CrossRefs.Kind>
 * 			<CrossRefs.Title>{ref.title}</CrossRefs.Title>
 * 			<CrossRefs.Reason>{ref.because}</CrossRefs.Reason>
 * 		</CrossRefs.Item>
 * 	)}
 * </CrossRefs>
 */
export function CrossRefs<T>(handle: Handle<CrossRefs.Props<T>>) {
	return () => {
		let { children, items, mix, tilt = 0, ...rest } = handle.props;
		if (items.length === 0) return null;
		return (
			<ul
				data-slot="cross-refs"
				{...rest}
				mix={mergeMix(
					[
						vars({ "ui-cross-refs-tilt": `${tilt}deg` }),
						raw({
							listStyle: "none",
							margin: 0,
							padding: 0,
							display: "grid",
							gap: "var(--ui-cross-refs-gap, 1rem)",
							gridTemplateColumns:
								"repeat(auto-fill, minmax(min(100%, var(--ui-cross-refs-min, 15rem)), 1fr))",
							"& > li": { display: "flex", rotate: "var(--ui-cross-refs-tilt)" },
							"& > li:nth-child(even)": {
								rotate: "calc(var(--ui-cross-refs-tilt) * -1.2)",
							},
							"& > li:is(:hover, :focus-within)": { rotate: "0deg" },
						}),
						motionSafe(raw({ "& > li": { transition: "rotate 240ms ease-out" } })),
					],
					mix,
				)}
			>
				{items.map((item, index) => (
					<li>{children(item, index)}</li>
				))}
			</ul>
		);
	};
}

/**
 * One related object as a label that is wholly a link: its {@link CrossRefs.Kind}, its
 * {@link CrossRefs.Title} and the {@link CrossRefs.Reason}, stacked on paper, its border
 * turning brand under the pointer and ringed on focus.
 *
 * @param handle Runtime handle carrying the host `<a>`'s props.
 * @returns The render function producing the label.
 * @example <CrossRefs.Item href="/films/night-ferry">…</CrossRefs.Item>
 */
CrossRefs.Item = function CrossRefsItem(handle: Handle<CrossRefs.ItemProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<a
				data-slot="cross-refs-item"
				{...rest}
				mix={mergeMix(
					[
						raw({
							flex: "1",
							display: "flex",
							flexDirection: "column",
							gap: "0.375rem",
							padding: "0.875rem 1rem 1rem",
							backgroundColor: "var(--ui-cross-refs-item-bg, var(--ui-surface-raised, Canvas))",
							border: "1px solid var(--ui-cross-refs-item-border-color, var(--ui-neutral-border))",
							color: "var(--ui-neutral-fg)",
							textDecoration: "none",
							boxShadow: "0 10px 18px -16px color-mix(in oklch, black 60%, transparent)",
							"&:hover": { borderColor: "var(--ui-brand-border, var(--ui-brand-fg))" },
							"&:focus-visible": {
								outline: "2px solid var(--ui-brand-ring)",
								outlineOffset: "2px",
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
 * The collection the object comes from, in small monospaced capitals led by a chip in
 * `--ui-cross-refs-kind-color`.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the kind.
 * @example <CrossRefs.Kind>No. 0412 · Records</CrossRefs.Kind>
 */
CrossRefs.Kind = function CrossRefsKind(handle: Handle<CrossRefs.KindProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="cross-refs-kind"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "flex",
							alignItems: "center",
							gap: "0.5rem",
							fontFamily:
								"var(--ui-cross-refs-kind-font-family, var(--ui-font-mono, ui-monospace, monospace))",
							fontSize: "0.6875rem",
							letterSpacing: "0.06em",
							textTransform: "uppercase",
							color: "var(--ui-neutral-fg-muted)",
							"&::before": {
								content: '""',
								flex: "none",
								inlineSize: "0.65rem",
								blockSize: "0.65rem",
								backgroundColor: "var(--ui-cross-refs-kind-color, var(--ui-brand-bg-solid))",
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
 * The related object's name, in the emphasis colour and the title typeface.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the title.
 * @example <CrossRefs.Title>Saudade for machines</CrossRefs.Title>
 */
CrossRefs.Title = function CrossRefsTitle(handle: Handle<CrossRefs.TitleProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="cross-refs-title"
				{...rest}
				mix={mergeMix(
					[
						raw({
							fontFamily: "var(--ui-cross-refs-title-font-family, inherit)",
							fontSize: "1.0625rem",
							fontWeight: 600,
							lineHeight: 1.25,
							color: "var(--ui-neutral-fg-emphasis)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Why the two objects belong together, in the owner's voice, set in italic.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the reason.
 * @example <CrossRefs.Reason>Both were recorded on the same foggy morning.</CrossRefs.Reason>
 */
CrossRefs.Reason = function CrossRefsReason(handle: Handle<CrossRefs.ReasonProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="cross-refs-reason"
				{...rest}
				mix={mergeMix(
					[
						raw({
							fontFamily: "var(--ui-cross-refs-reason-font-family, inherit)",
							fontStyle: "italic",
							lineHeight: 1.4,
							textWrap: "pretty",
						}),
					],
					mix,
				)}
			/>
		);
	};
};
