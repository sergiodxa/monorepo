/**
 * The material a post is read on, picked by its kind the way its room shelves it: an article
 * on ivory paper, a tutorial as a manual, a TIL on a ruled loose sheet, a note on a postcard, a
 * release on graph paper and a chapter on a book's page. Every one keeps the paper's dark ink.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, MixValue, RemixNode } from "remix/component";

import { bg, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { hstack, relative, vstack } from "@sdxc/u/layout";
import { overflow } from "@sdxc/u/overflow";
import { bleed, m, p } from "@sdxc/u/size";
import { font, text, textTransform, tracking, weight } from "@sdxc/u/typography";

import type { PublicTypePath } from "~/app/models/kinds";

/** Each paper a post can be written on. */
export type SheetMaterial = "paper" | "manual" | "ruled" | "postcard" | "graph" | "page";

/**
 * The paper a kind's posts are written on, matching the object its room draws them as; an
 * article is plain ivory paper.
 */
export function sheetOf(typePath: PublicTypePath): SheetMaterial {
	switch (typePath) {
		case "tutorials":
			return "manual";
		case "til":
			return "ruled";
		case "notes":
			return "postcard";
		case "releases":
			return "graph";
		case "chapters":
			return "page";
		default:
			return "paper";
	}
}

/**
 * Hole punches down the binding edge and a red margin rule; the rules under the text sit at a
 * fixed pitch, so they read as the sheet's printing rather than as underlines of the prose.
 */
const RULED_BACKGROUND = [
	"radial-gradient(circle at 1.25rem 2rem, oklch(0.2 0 0 / 0.5) 0.36rem, transparent 0.4rem)",
	"radial-gradient(circle at 1.25rem 50%, oklch(0.2 0 0 / 0.5) 0.36rem, transparent 0.4rem)",
	"radial-gradient(circle at 1.25rem calc(100% - 2rem), oklch(0.2 0 0 / 0.5) 0.36rem, transparent 0.4rem)",
	"linear-gradient(90deg, transparent 0 2.75rem, var(--room-margin) 2.75rem calc(2.75rem + 1px), transparent calc(2.75rem + 1px))",
	"repeating-linear-gradient(180deg, transparent 0 1.75rem, var(--room-rule) 1.75rem calc(1.75rem + 1px))",
].join(", ");

/** Engineering paper: a fine blue grid with a heavier line every fifth square. */
const GRAPH_BACKGROUND = [
	"linear-gradient(oklch(0.62 0.09 240 / 0.22) 1px, transparent 1px) 0 0 / 5rem 5rem",
	"linear-gradient(90deg, oklch(0.62 0.09 240 / 0.22) 1px, transparent 1px) 0 0 / 5rem 5rem",
	"linear-gradient(oklch(0.62 0.09 240 / 0.1) 1px, transparent 1px) 0 0 / 1rem 1rem",
	"linear-gradient(90deg, oklch(0.62 0.09 240 / 0.1) 1px, transparent 1px) 0 0 / 1rem 1rem",
	"var(--room-paper)",
].join(", ");

/** The sheet's padding, wider on a wider screen without a breakpoint to cross. */
const SHEET_PADDING = "clamp(1.5rem, 5vw, 2.5rem)";

/**
 * How each material dresses the sheet: its ground, edge, margins and flow. A postcard flows as
 * a block so its stamp floats beside the message; every other sheet stacks its parts.
 */
function materialMix(material: SheetMaterial): MixValue<HTMLElement> {
	switch (material) {
		case "ruled":
			return [
				vstack({ gap: 4 }),
				raw({
					padding: SHEET_PADDING,
					paddingInlineStart: "clamp(3.75rem, 8vw, 4.5rem)",
					backgroundImage: RULED_BACKGROUND,
				}),
			];
		case "graph":
			return [vstack({ gap: 4 }), raw({ padding: SHEET_PADDING, background: GRAPH_BACKGROUND })];
		case "postcard":
			return raw({
				display: "flow-root",
				padding: SHEET_PADDING,
				outline: "1px dashed oklch(0.55 0.12 25 / 0.45)",
				outlineOffset: "-0.6rem",
				"& > * + *": { marginBlockStart: "1rem" },
			});
		case "page":
			return [
				vstack({ gap: 4 }),
				raw({
					paddingBlock: SHEET_PADDING,
					paddingInline: "clamp(1.5rem, 9vw, 4.5rem)",
					backgroundImage:
						"linear-gradient(90deg, oklch(0.3 0.02 60 / 0.14), transparent 2.5rem), linear-gradient(270deg, oklch(0.3 0.02 60 / 0.05), transparent 1rem)",
				}),
			];
		default:
			return [vstack({ gap: 4 }), raw({ padding: SHEET_PADDING })];
	}
}

/**
 * A post or a page on its paper. The sheet pins the light reading colors on its contents, so
 * headings, links and code keep dark ink on ivory whatever the reader's scheme; a tutorial gets
 * its manual's cover band and a note its stamp, both decoration a screen reader skips.
 *
 * @param material The paper, as `sheetOf` picks it for a post's kind.
 * @param stamp The postmark on a postcard, usually the note's date.
 * @param as `article` for a post, the default; `div` for a page whose own `<main>` it holds.
 */
export function Sheet(
	handle: Handle<{
		material: SheetMaterial;
		stamp?: string;
		as?: "article" | "div";
		mix?: MixValue<HTMLElement>;
		children: RemixNode;
	}>,
) {
	return () => {
		let { as = "article", children, material, mix, stamp } = handle.props;
		let sheet = [
			relative(),
			bleed(4),
			bg("var(--room-paper)"),
			fg("var(--room-ink)"),
			rounded("sm"),
			overflow("clip"),
			raw({ boxShadow: "var(--room-shadow)" }),
			materialMix(material),
			mix ?? [],
		];
		let contents = (
			<>
				{material === "manual" && <ManualBand />}
				{material === "postcard" && stamp && <PostcardStamp>{stamp}</PostcardStamp>}
				{children}
			</>
		);
		if (as === "div")
			return (
				<div data-surface="paper" mix={sheet}>
					{contents}
				</div>
			);
		return (
			<article data-surface="paper" mix={[sheet]}>
				{contents}
			</article>
		);
	};
}

/** The colored band across a manual's cover that names what kind of document it is. */
function ManualBand(_handle: Handle) {
	return () => (
		<div
			aria-hidden="true"
			mix={[
				hstack({ justify: "between", align: "center" }),
				p(2),
				bg("brand.solid"),
				fg("brand.on-solid"),
				font("sans"),
				text("xs"),
				textTransform("uppercase"),
				tracking("widest"),
				weight("semibold"),
				raw({
					paddingInline: SHEET_PADDING,
					marginInline: `calc(-1 * ${SHEET_PADDING})`,
					marginBlock: `calc(-1 * ${SHEET_PADDING}) 0.5rem`,
				}),
			]}
		>
			<span>Instruction manual</span>
			<span>Step by step</span>
		</div>
	);
}

/** A postcard's stamp in the corner, carrying the postmark the text wraps around. */
function PostcardStamp(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<div
			aria-hidden="true"
			mix={[
				vstack({ gap: 1, align: "center" }),
				p(2),
				m(0),
				font("hand"),
				text("xs"),
				fg("var(--room-ink-muted)"),
				raw({
					float: "inline-end",
					inlineSize: "5.5rem",
					marginInlineStart: "1rem",
					marginBlockEnd: "0.5rem",
					textAlign: "center",
					border: "1px dashed var(--room-ink-muted)",
					transform: "rotate(2deg)",
				}),
			]}
		>
			<span mix={[text("3xl")]}>✉️</span>
			{handle.props.children}
		</div>
	);
}
