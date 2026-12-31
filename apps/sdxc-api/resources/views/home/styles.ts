/**
 * The looks the landing's sections share: the section and its heading and lead, inline names, links
 * and code samples, so every section of the page keeps one voice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { flex, flexCol, gap } from "@sdxc/u/layout";
import { overflowX } from "@sdxc/u/overflow";
import { m, maxIs } from "@sdxc/u/size";
import { hover } from "@sdxc/u/state";
import { font, textDecoration, weight } from "@sdxc/u/typography";

/** Soft entrance for content sections under the hero. */
const SECTION_RISE = raw({ animation: "apis-rise 0.6s ease-out 0.08s both" });

/** Content section stack under the hero. */
export const SECTION = [flex(), flexCol(), gap(4), SECTION_RISE];

/** Section chapter title. */
export const SECTION_HEADING = [
	m(0),
	weight("semibold"),
	raw({
		fontSize: "clamp(1.5rem, 3vw, 1.85rem)",
		letterSpacing: "-0.03em",
	}),
];

/** Section lead paragraph. */
export const SECTION_LEAD = [
	m(0),
	maxIs("40rem"),
	raw({ color: "var(--apis-ink-soft)", fontSize: "1.05rem" }),
];

/** Mono chip for inline path and flag names. */
export const INLINE_CODE = [
	font("mono"),
	raw({
		fontSize: "0.88em",
		padding: "0.1em 0.35em",
		borderRadius: "0.25rem",
		background: "color-mix(in oklch, var(--apis-accent) 18%, var(--apis-paper))",
	}),
];

/** Underlined accent link used in body copy and the footer. */
export const LINK = [
	raw({ color: "var(--apis-accent-ink)", textUnderlineOffset: "0.15em" }),
	textDecoration("underline"),
	hover(raw({ color: "var(--apis-ink)" })),
];

/** Dark mono sample block. */
export const PRE = [
	m(0),
	overflowX("auto"),
	font("mono"),
	raw({
		padding: "1rem 1.1rem",
		background: "var(--apis-code-bg)",
		color: "var(--apis-code-fg)",
		fontSize: "0.82rem",
		lineHeight: "1.55",
		borderRadius: "0.35rem",
	}),
];
