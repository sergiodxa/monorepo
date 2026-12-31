/**
 * The landing's first viewport: the brand, what the product is in one line, and the three ways in,
 * set at the bottom left. It carries the `h1` and the entry's name, address and summary.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mf } from "@sdxc/microformats/ui";
import { raw } from "@sdxc/u/general";
import { flex, flexCol, flexWrap, gap, inlineFlex, items, justify } from "@sdxc/u/layout";
import { m, maxIs, mbs, minBs } from "@sdxc/u/size";
import { hover } from "@sdxc/u/state";
import { leading, weight } from "@sdxc/u/typography";

import { SITE_BRAND, SITE_ORIGIN, SITE_TAGLINE } from "~/config/site";
import { LINK } from "~/resources/views/home/styles";

/** Soft entrance for the hero (keyframes live in `colors.css`). */
const RISE = raw({ animation: "apis-rise 0.7s ease-out both" });

/** Primary hero CTA — ink fill. */
const CTA_PRIMARY = [
	inlineFlex(),
	items("center"),
	justify("center"),
	weight("semibold"),
	raw({
		padding: "0.7rem 1.15rem",
		borderRadius: "0.35rem",
		background: "var(--apis-ink)",
		color: "var(--apis-paper)",
		textDecoration: "none",
		transition: "transform 0.2s ease, background-color 0.2s ease",
	}),
	hover(
		raw({
			background: "var(--apis-accent-ink)",
			transform: "translateY(-1px)",
		}),
	),
];

/** Secondary hero CTA — ink outline. */
const CTA_SECONDARY = [
	inlineFlex(),
	items("center"),
	justify("center"),
	weight("semibold"),
	raw({
		padding: "0.7rem 1.15rem",
		borderRadius: "0.35rem",
		border: "1px solid var(--apis-ink)",
		color: "var(--apis-ink)",
		textDecoration: "none",
		background: "transparent",
		transition: "background-color 0.2s ease, transform 0.2s ease",
	}),
	hover(
		raw({
			background: "color-mix(in oklch, var(--apis-accent) 25%, transparent)",
			transform: "translateY(-1px)",
		}),
	),
];

/**
 * Renders the page's header, which rises into place as the page opens.
 *
 * @returns The render function producing the hero.
 */
export default function Hero() {
	return () => (
		<header
			mix={[
				flex(),
				flexCol(),
				justify("end"),
				gap(5),
				minBs("100dvh"),
				RISE,
				raw({
					padding: "clamp(1.5rem, 4vw, 3rem)",
					paddingBottom: "clamp(2.5rem, 8vh, 5rem)",
					boxSizing: "border-box",
				}),
			]}
		>
			<p
				mix={[
					m(0),
					weight("bold"),
					leading("none"),
					raw({
						fontSize: "clamp(2.75rem, 9vw, 5.5rem)",
						letterSpacing: "-0.04em",
						lineHeight: "0.95",
						color: "var(--apis-ink)",
					}),
				]}
			>
				<a
					href={SITE_ORIGIN}
					mix={[
						mf("u-url", "u-uid"),
						raw({ color: "inherit", textDecoration: "none" }),
						hover(raw({ color: "inherit" })),
					]}
				>
					{SITE_BRAND}
				</a>
			</p>
			<h1
				mix={[
					mf("p-name"),
					m(0),
					maxIs("22ch"),
					weight("medium"),
					raw({
						fontSize: "clamp(1.35rem, 3.2vw, 2rem)",
						letterSpacing: "-0.02em",
						lineHeight: "1.2",
						color: "var(--apis-ink-soft)",
						textWrap: "balance",
					}),
				]}
			>
				{SITE_TAGLINE}
			</h1>
			<p
				mix={[
					mf("p-summary"),
					m(0),
					maxIs("42rem"),
					raw({ fontSize: "1.05rem", color: "var(--apis-ink-soft)" }),
				]}
			>
				Install packages from npm for free. When an agent needs hosted execution — encode a QR,
				highlight source, parse a zone file — it pays per call with{" "}
				<a href="https://x402.org/" mix={LINK}>
					x402
				</a>
				.
			</p>
			<div mix={[flex(), flexWrap(), gap(3), mbs(2)]}>
				<a href="#mcp" mix={CTA_PRIMARY}>
					Connect MCP
				</a>
				<a href="#catalog" mix={CTA_SECONDARY}>
					Browse operations
				</a>
				<a href="/v1" mix={CTA_SECONDARY}>
					JSON catalog
				</a>
			</div>
		</header>
	);
}
