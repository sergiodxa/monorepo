/**
 * A post's place in a series, built from parts: an eyebrow with the reader's progress, the
 * series name, every part in order with the one being read marked and unlinked, and the next
 * part as the way on. A `<details>` disclosure folds the parts and works with script off.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { fg } from "@sdxc/u/color";
import { mergeMix, raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { focusVisible, hover, when } from "@sdxc/u/state";
import { leading, text, weight } from "@sdxc/u/typography";

/**
 * Prop types for {@link SeriesNav} and its compound parts.
 */
export namespace SeriesNav {
	/** What the box shares with its parts. */
	export interface Context {
		/** The id {@link SeriesNav.Title} takes, which names the landmark. */
		titleId: string;
		/** The part being read, counted from one. */
		current?: number;
		total?: number;
	}

	/**
	 * The custom properties the box reads, set on it through `mix` or `style`; each falls back
	 * to the default look.
	 */
	export interface CustomProperties {
		/** The box's surface. */
		"--ui-series-nav-bg"?: string;
		/** The box's border as a shorthand, such as `none` or `2px solid currentColor`. */
		"--ui-series-nav-border"?: string;
		/** The box's corner radius. */
		"--ui-series-nav-radius"?: string;
		/** The eyebrow's text colour. */
		"--ui-series-nav-label-fg"?: string;
		/** The eyebrow's typeface. */
		"--ui-series-nav-label-font-family"?: string;
		/** The eyebrow's text transform; `uppercase` by default. */
		"--ui-series-nav-label-text-transform"?: string;
		/** The eyebrow's letter spacing. */
		"--ui-series-nav-label-letter-spacing"?: string;
		/** The series name's typeface. */
		"--ui-series-nav-title-font-family"?: string;
		/** The series name's size. */
		"--ui-series-nav-title-font-size"?: string;
		/** The series name's weight. */
		"--ui-series-nav-title-font-weight"?: string;
		/** The typeface of each part's number. */
		"--ui-series-nav-number-font-family"?: string;
		/** The current part's title colour. */
		"--ui-series-nav-current-fg"?: string;
		/** The current part's number colour. */
		"--ui-series-nav-current-marker-fg"?: string;
	}

	/**
	 * Every native `<nav>` attribute, plus where the reader is; the landmark is named by
	 * {@link SeriesNav.Title}, or by `aria-label` when the box has no title.
	 */
	export interface Props extends TagProps<"nav"> {
		/** The part being read, counted from one, which {@link SeriesNav.Progress} states. */
		current?: number;
		/** How many parts the series has. */
		total?: number;
	}

	/** Every native `<span>` attribute. */
	export interface HeaderProps extends TagProps<"span"> {}

	/** Every native `<span>` attribute. */
	export interface LabelProps extends TagProps<"span"> {}

	/** Every native `<span>` attribute, plus how the position reads. */
	export interface ProgressProps extends Omit<TagProps<"span">, "children"> {
		/**
		 * Writes the position from the current part and the total.
		 *
		 * @default (part, total) => `Part ${part} of ${total}`
		 */
		children?: (part: number, total: number) => RemixNode;
	}

	/** Every native `<span>` attribute, plus the series' own page. */
	export interface TitleProps extends TagProps<"span"> {
		/** The series' page, which turns the name into a link. */
		href?: string;
	}

	/** Every native `<ol>` attribute. */
	export interface PartsProps extends TagProps<"ol"> {}

	/** Every native `<li>` attribute, plus the part's address and whether it is being read. */
	export interface PartProps extends TagProps<"li"> {
		href: string;
		/** The part being read, which the list marks with `aria-current` and leaves unlinked. */
		current?: boolean;
	}

	/** Every native `<span>` attribute. */
	export interface CurrentLabelProps extends TagProps<"span"> {}

	/** Every native `<a>` attribute, with the next part's address. */
	export type NextProps = TagProps<"a"> & { href: string };

	/** Every native `<p>` attribute. */
	export interface LastProps extends TagProps<"p"> {}

	/** Every native `<details>` attribute; it starts open unless `open` is false. */
	export interface DisclosureProps extends TagProps<"details"> {}

	/** Every native `<summary>` attribute. */
	export interface SummaryProps extends TagProps<"summary"> {}
}

/**
 * Renders the box as a `<nav>` stacking whichever parts it holds, named by its
 * {@link SeriesNav.Title} through a generated id, and sharing `current` and `total` with
 * {@link SeriesNav.Progress}. Restyle it through {@link SeriesNav.CustomProperties}.
 *
 * @param handle Runtime handle carrying the navigation's props.
 * @returns The render function producing the series box.
 * @example
 * <SeriesNav current={2} total={3}>
 * 	<SeriesNav.Header>
 * 		<SeriesNav.Label>Series · <SeriesNav.Progress /></SeriesNav.Label>
 * 		<SeriesNav.Title href="/series/sync">Building a sync engine</SeriesNav.Title>
 * 	</SeriesNav.Header>
 * 	<SeriesNav.Parts>
 * 		<SeriesNav.Part href="/sync-1">The change log</SeriesNav.Part>
 * 		<SeriesNav.Part href="/sync-2" current>Merging</SeriesNav.Part>
 * 		<SeriesNav.Part href="/sync-3">Clocks</SeriesNav.Part>
 * 	</SeriesNav.Parts>
 * 	<SeriesNav.Next href="/sync-3">Next: Clocks →</SeriesNav.Next>
 * </SeriesNav>
 */
export function SeriesNav(handle: Handle<SeriesNav.Props, SeriesNav.Context>) {
	return () => {
		let { current, total, mix, ...rest } = handle.props;
		let titleId = `${handle.id}-title`;
		handle.context.set({ titleId, current, total });
		return (
			<nav
				data-slot="series-nav"
				aria-labelledby={rest["aria-label"] === undefined ? titleId : undefined}
				{...rest}
				mix={mergeMix(
					[
						vstack({ gap: 3, align: "stretch" }),
						p(4, 5),
						raw({
							borderRadius: "var(--ui-series-nav-radius, var(--ui-radius-lg, 0.5rem))",
							backgroundColor: "var(--ui-series-nav-bg, var(--ui-neutral-bg-tint))",
							border: "var(--ui-series-nav-border, 1px solid var(--ui-neutral-border))",
						}),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * Stacks the eyebrow over the series name, tight enough to read as one heading.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the header.
 * @example <SeriesNav.Header><SeriesNav.Label>Series</SeriesNav.Label><SeriesNav.Title>Sync</SeriesNav.Title></SeriesNav.Header>
 */
SeriesNav.Header = function SeriesNavHeader(handle: Handle<SeriesNav.HeaderProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="series-nav-header"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "inline-flex",
							flexDirection: "column",
							alignItems: "flex-start",
							gap: "0.25rem",
							verticalAlign: "top",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The eyebrow: a small upper-case line in the brand colour, such as "Series · Part 2 of 3".
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the eyebrow.
 * @example <SeriesNav.Label>Series · <SeriesNav.Progress /></SeriesNav.Label>
 */
SeriesNav.Label = function SeriesNavLabel(handle: Handle<SeriesNav.LabelProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="series-nav-label"
				{...rest}
				mix={mergeMix(
					[
						text("xs"),
						weight("semibold"),
						raw({
							fontFamily: "var(--ui-series-nav-label-font-family, inherit)",
							letterSpacing:
								"var(--ui-series-nav-label-letter-spacing, var(--ui-tracking-wide, 0.025em))",
							textTransform: "var(--ui-series-nav-label-text-transform, uppercase)",
							color: "var(--ui-series-nav-label-fg, var(--ui-brand-fg))",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The reader's position, "Part n of m", from the box's `current` and `total`; it draws nothing
 * until both are known.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the position.
 * @example <SeriesNav.Progress />
 * @example <SeriesNav.Progress>{(part, total) => `Parte ${part} de ${total}`}</SeriesNav.Progress>
 */
SeriesNav.Progress = function SeriesNavProgress(handle: Handle<SeriesNav.ProgressProps>) {
	return () => {
		let { children, ...rest } = handle.props;
		let write = typeof children === "function" ? children : defaultProgress;
		let series = handle.context.get(SeriesNav) as SeriesNav.Context | undefined;
		if (series?.current === undefined || series.total === undefined) return null;
		return (
			<span data-slot="series-nav-progress" {...rest}>
				{write(series.current, series.total)}
			</span>
		);
	};
};

/**
 * The series' name, a link to the series' page when given an `href`; it carries the id that
 * names the box's landmark.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the name.
 * @example <SeriesNav.Title href="/series/sync">Building a sync engine</SeriesNav.Title>
 */
SeriesNav.Title = function SeriesNavTitle(handle: Handle<SeriesNav.TitleProps>) {
	return () => {
		let { children, href, mix, ...rest } = handle.props;
		let series = handle.context.get(SeriesNav) as SeriesNav.Context | undefined;
		return (
			<span
				id={series?.titleId}
				data-slot="series-nav-title"
				{...rest}
				mix={mergeMix(
					[
						text("lg"),
						leading("tight"),
						fg("neutral.emphasis"),
						raw({
							fontWeight: "var(--ui-series-nav-title-font-weight, 700)",
							fontFamily: "var(--ui-series-nav-title-font-family, inherit)",
							fontSize: "var(--ui-series-nav-title-font-size, var(--ui-text-lg, 1.125rem))",
						}),
					],
					mix,
				)}
			>
				{href === undefined ? (
					children
				) : (
					<a href={href} mix={[quietLink()]}>
						{children}
					</a>
				)}
			</span>
		);
	};
};

/**
 * The parts in reading order as a numbered list; the numbers are the list's own markers, so
 * a screen reader hears each part's position.
 *
 * @param handle Runtime handle carrying the list's props.
 * @returns The render function producing the list.
 * @example <SeriesNav.Parts>{parts}</SeriesNav.Parts>
 */
SeriesNav.Parts = function SeriesNavParts(handle: Handle<SeriesNav.PartsProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<ol
				data-slot="series-nav-parts"
				{...rest}
				mix={mergeMix(
					[
						m(0),
						p(0),
						vstack({ gap: 1, align: "stretch" }),
						raw({ listStyle: "decimal", paddingInlineStart: "1.75rem" }),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * One part: a link that reads as text until hovered, or, for the part being read, its title
 * marked `aria-current="page"` and unlinked, with its number in the brand colour.
 *
 * @param handle Runtime handle carrying the list item's props.
 * @returns The render function producing the part.
 * @example <SeriesNav.Part href="/sync-2" current>Merging</SeriesNav.Part>
 */
SeriesNav.Part = function SeriesNavPart(handle: Handle<SeriesNav.PartProps>) {
	return () => {
		let { children, current = false, href, mix, ...rest } = handle.props;
		return (
			<li
				data-slot="series-nav-part"
				{...rest}
				data-current={current ? "" : undefined}
				mix={mergeMix(
					[
						raw({ paddingInlineStart: "0.5rem" }),
						when(
							"&::marker",
							raw({
								fontFamily: "var(--ui-series-nav-number-font-family, inherit)",
								fontSize: "var(--ui-text-sm, 0.875rem)",
								fontVariantNumeric: "tabular-nums",
								color: "var(--ui-neutral-fg-muted)",
							}),
						),
						when(
							"&[data-current]::marker",
							raw({
								fontWeight: "700",
								color: "var(--ui-series-nav-current-marker-fg, var(--ui-brand-fg))",
							}),
						),
					],
					mix,
				)}
			>
				{current ? (
					<span
						aria-current="page"
						mix={[
							weight("semibold"),
							raw({ color: "var(--ui-series-nav-current-fg, var(--ui-neutral-fg-emphasis))" }),
							leading("snug"),
						]}
					>
						{children}
					</span>
				) : (
					<a href={href} mix={[quietLink(), leading("snug")]}>
						{children}
					</a>
				)}
			</li>
		);
	};
};

/**
 * A quieter note after the current part's title, such as "(you are here)".
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the note.
 * @example <SeriesNav.Part href="/sync-2" current>Merging <SeriesNav.CurrentLabel>(you are here)</SeriesNav.CurrentLabel></SeriesNav.Part>
 */
SeriesNav.CurrentLabel = function SeriesNavCurrentLabel(
	handle: Handle<SeriesNav.CurrentLabelProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="series-nav-current-label"
				{...rest}
				mix={mergeMix([text("sm"), weight("normal"), fg("neutral.muted")], mix)}
			/>
		);
	};
};

/**
 * The link to the part after the current one, in the brand colour: the one link a reader
 * most likely wants.
 *
 * @param handle Runtime handle carrying the link's props.
 * @returns The render function producing the link.
 * @example <SeriesNav.Next href="/sync-3">Next: Clocks <span aria-hidden="true">→</span></SeriesNav.Next>
 */
SeriesNav.Next = function SeriesNavNext(handle: Handle<SeriesNav.NextProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<a
				data-slot="series-nav-next"
				{...rest}
				mix={mergeMix(
					[
						text("sm"),
						weight("semibold"),
						fg("brand"),
						raw({ textDecoration: "none", textUnderlineOffset: "0.2em" }),
						hover(raw({ textDecoration: "underline" })),
						focusRing(),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * A closing line for the last part, where there is no next one, such as "The end".
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the line.
 * @example <SeriesNav.Last>The end of the series</SeriesNav.Last>
 */
SeriesNav.Last = function SeriesNavLast(handle: Handle<SeriesNav.LastProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="series-nav-last"
				{...rest}
				mix={mergeMix([m(0), text("sm"), fg("neutral.muted")], mix)}
			/>
		);
	};
};

/**
 * Folds what follows its {@link SeriesNav.Summary} into a native `<details>` that starts
 * open, so a long series can be closed with script off.
 *
 * @param handle Runtime handle carrying the `<details>`'s props.
 * @returns The render function producing the disclosure.
 * @example
 * <SeriesNav.Disclosure>
 * 	<SeriesNav.Summary><SeriesNav.Title>Sync</SeriesNav.Title></SeriesNav.Summary>
 * 	<SeriesNav.Parts>{parts}</SeriesNav.Parts>
 * </SeriesNav.Disclosure>
 */
SeriesNav.Disclosure = function SeriesNavDisclosure(handle: Handle<SeriesNav.DisclosureProps>) {
	return () => <details data-slot="series-nav-details" open {...handle.props} />;
};

/**
 * The disclosure's always-visible line, usually holding the header, with a muted marker.
 *
 * @param handle Runtime handle carrying the `<summary>`'s props.
 * @returns The render function producing the summary.
 * @example <SeriesNav.Summary><SeriesNav.Header>…</SeriesNav.Header></SeriesNav.Summary>
 */
SeriesNav.Summary = function SeriesNavSummary(handle: Handle<SeriesNav.SummaryProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<summary
				data-slot="series-nav-summary"
				{...rest}
				mix={mergeMix(
					[
						raw({ cursor: "pointer", marginBlockEnd: "0.75rem" }),
						when("&::marker", fg("neutral.muted")),
						focusRing(),
					],
					mix,
				)}
			/>
		);
	};
};

/** Counts parts from one, as readers do. */
function defaultProgress(part: number, total: number): string {
	return `Part ${part} of ${total}`;
}

/** A link that reads as text until hovered, so the list stays calm while still clickable. */
function quietLink() {
	return [
		fg("neutral.emphasis"),
		raw({ textDecoration: "none", textUnderlineOffset: "0.2em" }),
		hover([fg("brand"), raw({ textDecoration: "underline" })]),
		focusRing(),
	];
}

/** The brand ring every focusable part of the box shows to a keyboard. */
function focusRing() {
	return focusVisible(raw({ outline: "2px solid var(--ui-brand-ring)", outlineOffset: "2px" }));
}
