/**
 * The components learning notes' annotation tags render as: highlighter strokes, pen circles,
 * hand-drawn underlines, red-ink corrections, margin notes, sticky notes and flashcards. Body
 * text keeps its reading face; handwriting is reserved for what the author wrote in the margins.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { m, p } from "@sdxc/u/size";
import { font, text, weight } from "@sdxc/u/typography";

/** The props a color-taking annotation receives, flattened from its tag's attributes. */
interface ColoredProps {
	color?: "yellow" | "green" | "pink" | "blue";
	children?: RemixNode;
}

/** The pen color a circle or underline draws with, by annotation color. */
function penOf(color: ColoredProps["color"]): string {
	if (color === "green") return "oklch(0.55 0.13 150)";
	if (color === "blue") return "oklch(0.5 0.13 255)";
	if (color === "pink") return "oklch(0.6 0.17 350)";
	return "var(--room-red-ink)";
}

/**
 * A highlighter stroke: slightly uneven edges, and the paper's ink on top so the words stay
 * readable in either scheme.
 */
export function Mark(handle: Handle<ColoredProps>) {
	return () => (
		<mark
			mix={[
				raw({
					color: "var(--room-ink)",
					background: `linear-gradient(100deg, transparent 0.2em, var(--room-highlight-${handle.props.color ?? "yellow"}) 0.3em, var(--room-highlight-${handle.props.color ?? "yellow"}) calc(100% - 0.3em), transparent calc(100% - 0.2em))`,
					paddingInline: "0.25em",
					borderRadius: "0.3em 0.15em",
					boxDecorationBreak: "clone",
					WebkitBoxDecorationBreak: "clone",
				}),
			]}
		>
			{handle.props.children}
		</mark>
	);
}

/** A word circled in pen, the ellipse drawn a little loose around it. */
export function Circle(handle: Handle<ColoredProps>) {
	return () => (
		<span
			mix={[
				raw({
					paddingInline: "0.3em",
					marginInline: "-0.1em",
					border: `2px solid ${penOf(handle.props.color)}`,
					borderRadius: "50% 45% 55% 48% / 60% 50% 55% 45%",
				}),
			]}
		>
			{handle.props.children}
		</span>
	);
}

/** A hand-drawn underline in the chosen pen, wavy so it reads as written rather than typeset. */
export function Underline(handle: Handle<ColoredProps>) {
	return () => (
		<span
			mix={[
				raw({
					textDecorationLine: "underline",
					textDecorationStyle: "wavy",
					textDecorationColor: penOf(handle.props.color),
					textDecorationThickness: "1.5px",
					textUnderlineOffset: "0.25em",
				}),
			]}
		>
			{handle.props.children}
		</span>
	);
}

/**
 * A correction in red ink: the old text struck through, the fix written beside it. Screen
 * readers hear both, marked as deleted and inserted.
 */
export function Correction(handle: Handle<{ was: string; children?: RemixNode }>) {
	return () => (
		<span>
			<del
				mix={[raw({ textDecorationColor: "var(--room-red-ink)", textDecorationThickness: "2px" })]}
			>
				{handle.props.was}
			</del>{" "}
			<ins mix={[font("hand"), raw({ color: "var(--room-red-ink)", textDecoration: "none" })]}>
				{handle.props.children}
			</ins>
		</span>
	);
}

/**
 * A note in the margin: on a wide page it floats into the space beside the column, and on a
 * narrow one it sits inline in parentheses-sized handwriting.
 */
export function Margin(handle: Handle<{ children?: RemixNode }>) {
	return () => (
		<small
			role="note"
			mix={[
				font("hand"),
				text("base"),
				raw({ color: "var(--room-red-ink)", marginInline: "0.25em" }),
				media(
					"(min-width: 80rem)",
					raw({
						float: "right",
						clear: "right",
						width: "12rem",
						marginInlineEnd: "-14rem",
						marginInlineStart: "1rem",
						transform: "rotate(-2deg)",
					}),
				),
			]}
		>
			{handle.props.children}
		</small>
	);
}

/** A sticky note stuck slightly askew on the page, in the chosen color. */
export function Sticky(handle: Handle<ColoredProps>) {
	return () => (
		<aside
			mix={[
				vstack({ gap: 2 }),
				p(4),
				font("hand"),
				text("lg"),
				raw({
					maxWidth: "22rem",
					color: "var(--room-ink)",
					background: `color-mix(in oklch, var(--room-highlight-${handle.props.color ?? "yellow"}), var(--room-paper) 35%)`,
					boxShadow: "0 1px 2px oklch(0 0 0 / 0.2), 0 10px 18px -10px oklch(0 0 0 / 0.35)",
					transform: "rotate(-1.2deg)",
					marginBlock: "1.5rem",
				}),
			]}
		>
			{handle.props.children}
		</aside>
	);
}

/**
 * A flashcard: the front is the question, and turning it over reveals the answer. It is a
 * native disclosure, so it works without JavaScript and with the keyboard.
 */
export function Flashcard(handle: Handle<{ front: string; children?: RemixNode }>) {
	return () => (
		<details
			mix={[
				p(4),
				raw({
					maxWidth: "28rem",
					color: "var(--room-ink)",
					background:
						"linear-gradient(180deg, transparent 0 2.4rem, var(--room-margin) 2.4rem calc(2.4rem + 1px), transparent calc(2.4rem + 1px)), var(--room-paper)",
					borderRadius: "0.3rem",
					boxShadow: "0 1px 2px oklch(0 0 0 / 0.2), 0 10px 20px -12px oklch(0 0 0 / 0.4)",
					marginBlock: "1.5rem",
				}),
			]}
		>
			<summary mix={[font("serif"), weight("semibold"), raw({ cursor: "pointer" })]}>
				{handle.props.front}
			</summary>
			<div mix={[m(0), raw({ paddingTop: "1rem" })]}>{handle.props.children}</div>
		</details>
	);
}

/** Every annotation component by its tag's name, for `toRemix`'s `components`. */
export const ANNOTATION_COMPONENTS = {
	mark: Mark,
	circle: Circle,
	underline: Underline,
	correction: Correction,
	margin: Margin,
	sticky: Sticky,
	flashcard: Flashcard,
};
