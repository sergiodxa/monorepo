/**
 * A post's place in a series: "Part n of m", the series name, every part in order with the one
 * being read marked and unlinked, and the next part as the one link a reader most likely wants.
 * Set `collapsible` to fold the parts into a `<details>` that starts open and works script-off.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "remix/component";

import { fg } from "@sdxc/u/color";
import { listStyle, mergeMix, raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { focusVisible, hover, when } from "@sdxc/u/state";
import { leading, tabularNums, text, weight } from "@sdxc/u/typography";

/**
 * Prop types for {@link SeriesNav}.
 */
export namespace SeriesNav {
	/** One part of the series, in reading order. */
	export interface Part {
		title: string;
		href: string;
		/** The part being read, which the list marks with `aria-current` and leaves unlinked. */
		current?: boolean;
	}

	/** The part after the current one, handed to a `nextLabel` function. */
	export interface NextPart {
		title: string;
		href: string;
		/** Its position in `parts`, counted from zero. */
		index: number;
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

	/** Every native `<nav>` attribute, plus the series and its parts. */
	export interface Props extends Omit<TagProps<"nav">, "children" | "title"> {
		/** The series' name, which also names the navigation landmark. */
		title: string;
		/**
		 * Drawn in place of the eyebrow and the name, such as "Part 2 of 3 in <a>Sync</a>";
		 * `title` still names the landmark.
		 */
		header?: RemixNode;
		/** The series' own page, which turns the name into a link. */
		href?: string;
		parts: Part[];
		/** @default "Series" */
		label?: string;
		/**
		 * What the eyebrow says about the current part; omitted when no part is current.
		 *
		 * @default (part, total) => `Part ${part} of ${total}`
		 */
		progress?: (part: number, total: number) => string;
		/**
		 * Leads the link to the part after the current one; a function returns the link's whole
		 * text from that part, and `false` leaves the link out.
		 *
		 * @default "Next"
		 */
		nextLabel?: string | false | ((next: NextPart) => RemixNode);
		/** Shown in place of the next link when the current part is the last, such as "The end". */
		lastLabel?: RemixNode;
		/** Set after the current part's title in a quieter weight, such as "(you are here)". */
		currentLabel?: RemixNode;
		/** Folds the parts into a `<details>` opened by default, with the name as its summary. */
		collapsible?: boolean;
	}
}

/**
 * Renders the series as a `<nav>` named by its title: an eyebrow with the label and the
 * current part's position and the name (or the caller's `header`), a numbered list of parts
 * and a link to the next part.
 * Restyle the box through {@link SeriesNav.CustomProperties}.
 *
 * @param handle Runtime handle carrying the navigation's props.
 * @returns The render function producing the series box.
 * @example
 * <SeriesNav
 * 	title="Building a sync engine"
 * 	href="/series/sync"
 * 	parts={[
 * 		{ title: "The change log", href: "/sync-1" },
 * 		{ title: "Merging", href: "/sync-2", current: true },
 * 	]}
 * />
 */
export function SeriesNav(handle: Handle<SeriesNav.Props>) {
	return () => {
		let {
			title,
			header,
			href,
			parts,
			label = "Series",
			progress = defaultProgress,
			nextLabel = "Next",
			lastLabel,
			currentLabel,
			collapsible = false,
			mix,
			...rest
		} = handle.props;
		let titleId = `${handle.id}-title`;
		let index = parts.findIndex((part) => part.current);
		let next = index === -1 ? undefined : parts[index + 1];
		let eyebrow = index === -1 ? label : `${label} · ${progress(index + 1, parts.length)}`;

		let heading = header ?? (
			<span
				mix={[
					raw({
						display: "inline-flex",
						flexDirection: "column",
						alignItems: "flex-start",
						gap: "0.25rem",
						verticalAlign: "top",
					}),
				]}
			>
				<span
					data-slot="series-nav-label"
					mix={[
						text("xs"),
						weight("semibold"),
						raw({
							fontFamily: "var(--ui-series-nav-label-font-family, inherit)",
							letterSpacing:
								"var(--ui-series-nav-label-letter-spacing, var(--ui-tracking-wide, 0.025em))",
							textTransform: "var(--ui-series-nav-label-text-transform, uppercase)",
							color: "var(--ui-series-nav-label-fg, var(--ui-brand-fg))",
						}),
					]}
				>
					{eyebrow}
				</span>
				<span
					id={titleId}
					data-slot="series-nav-title"
					mix={[
						text("lg"),
						leading("tight"),
						fg("neutral.emphasis"),
						raw({
							fontWeight: "var(--ui-series-nav-title-font-weight, 700)",
							fontFamily: "var(--ui-series-nav-title-font-family, inherit)",
							fontSize: "var(--ui-series-nav-title-font-size, var(--ui-text-lg, 1.125rem))",
						}),
					]}
				>
					{href === undefined ? (
						title
					) : (
						<a href={href} mix={[quietLink()]}>
							{title}
						</a>
					)}
				</span>
			</span>
		);

		let list = (
			<ol
				data-slot="series-nav-parts"
				mix={[m(0), p(0), listStyle(), vstack({ gap: 1, align: "stretch" })]}
			>
				{parts.map((part, position) => (
					<li
						key={part.href}
						data-slot="series-nav-part"
						mix={[
							raw({
								display: "grid",
								gridTemplateColumns: "1.75rem minmax(0, 1fr)",
								columnGap: "0.5rem",
								alignItems: "baseline",
							}),
						]}
					>
						<span
							aria-hidden="true"
							data-slot="series-nav-number"
							mix={[
								text("sm"),
								tabularNums(),
								raw({ fontFamily: "var(--ui-series-nav-number-font-family, inherit)" }),
								part.current
									? raw({ color: "var(--ui-series-nav-current-marker-fg, var(--ui-brand-fg))" })
									: fg("neutral.muted"),
								part.current ? weight("bold") : null,
							]}
						>
							{position + 1}.
						</span>
						{part.current ? (
							<span
								aria-current="page"
								mix={[
									weight("semibold"),
									raw({ color: "var(--ui-series-nav-current-fg, var(--ui-neutral-fg-emphasis))" }),
									leading("snug"),
								]}
							>
								{part.title}
								{currentLabel === undefined ? null : (
									<>
										{" "}
										<span
											data-slot="series-nav-current-label"
											mix={[text("sm"), weight("normal"), fg("neutral.muted")]}
										>
											{currentLabel}
										</span>
									</>
								)}
							</span>
						) : (
							<a href={part.href} mix={[quietLink(), leading("snug")]}>
								{part.title}
							</a>
						)}
					</li>
				))}
			</ol>
		);

		let last = index !== -1 && index === parts.length - 1;
		let ending =
			last && lastLabel !== undefined ? (
				<p data-slot="series-nav-last" mix={[m(0), text("sm"), fg("neutral.muted")]}>
					{lastLabel}
				</p>
			) : null;

		let nextLink =
			next === undefined || nextLabel === false ? null : (
				<a
					href={next.href}
					data-slot="series-nav-next"
					mix={[
						text("sm"),
						weight("semibold"),
						fg("brand"),
						raw({ textDecoration: "none", textUnderlineOffset: "0.2em" }),
						hover(raw({ textDecoration: "underline" })),
						focusRing(),
					]}
				>
					{typeof nextLabel === "function" ? (
						nextLabel({ title: next.title, href: next.href, index: index + 1 })
					) : (
						<>
							{nextLabel}: {next.title} <span aria-hidden="true">→</span>
						</>
					)}
				</a>
			);

		return (
			<nav
				data-slot="series-nav"
				aria-labelledby={header === undefined ? titleId : undefined}
				aria-label={header === undefined ? undefined : title}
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
			>
				{collapsible ? (
					<details open data-slot="series-nav-details">
						<summary
							mix={[
								raw({ cursor: "pointer", marginBlockEnd: "0.75rem" }),
								when("&::marker", fg("neutral.muted")),
								focusRing(),
							]}
						>
							{heading}
						</summary>
						{list}
					</details>
				) : (
					<>
						{heading}
						{list}
					</>
				)}
				{nextLink}
				{ending}
			</nav>
		);
	};
}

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
