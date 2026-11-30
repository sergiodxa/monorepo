/**
 * The personal pages: About (with a bookplate for a portrait and the site's colophon), Now
 * (what this month is for, dated and rewritten in place), and the reading settings, shown
 * with a specimen paragraph that takes every choice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { when } from "@sdxc/u/state";

import type { View } from "~/resources/views/demo-personal/hesper-vane/view";

import { formatDate } from "~/resources/views/demo-personal/hesper-vane/data";
import {
	Frame,
	inkLink,
	PageTitle,
	pageColumn,
	SectionHeading,
	siteHref,
	smallCaps,
} from "~/resources/views/demo-personal/hesper-vane/frame";
import { Prose } from "~/resources/views/demo-personal/hesper-vane/prose";
import { ReaderSettings } from "~/resources/views/demo-personal/hesper-vane/reader";
import { SERIF } from "~/resources/views/demo-personal/hesper-vane/theme";

/** When the Now page was last rewritten. */
const NOW_UPDATED = "2026-11-24";

namespace AboutPage {
	export interface Props {
		view: View;
	}
}

/** Who Hesper is, her bookplate, how to write to her, and how the site is made. */
export function AboutPage(handle: Handle<AboutPage.Props>) {
	return () => {
		let { view } = handle.props;
		return (
			<Frame prefs={view.prefs} current="about">
				<div mix={[pageColumn("60rem")]}>
					<PageTitle
						eyebrow="About"
						title="I write novels in instalments, and other things in between"
					/>
					<div
						mix={[
							raw({ display: "grid", gap: "3rem", alignItems: "start" }),
							media(
								"(min-width: 50rem)",
								raw({ gridTemplateColumns: "15rem minmax(0, 1fr)", gap: "4rem" }),
							),
						]}
					>
						<figure mix={[vstack({ gap: 3, align: "center" }), raw({ margin: "0" })]}>
							<div mix={[raw({ inlineSize: "min(15rem, 70vw)" })]}>
								<Bookplate />
							</div>
							<figcaption
								mix={[
									raw({
										fontSize: "0.875rem",
										fontStyle: "italic",
										color: "var(--hv-soft)",
										textAlign: "center",
									}),
								]}
							>
								My bookplate, cut in lino the winter I started Hollin. It is in every book on the
								desk.
							</figcaption>
						</figure>
						<Prose body="pages/about" prefs={view.prefs} setting="article" />
					</div>
				</div>
			</Frame>
		);
	};
}

/**
 * The bookplate that stands in for a portrait: a weir, a lantern and the words Ex Libris
 * inside a double rule, in the site's two inks.
 */
export function Bookplate() {
	return () => (
		<svg
			viewBox="0 0 240 300"
			role="img"
			aria-label="A bookplate: Ex Libris Hesper Vane, over a lantern hung above a weir"
			data-slot="hesper-vane-bookplate"
			mix={[
				raw({ display: "block", inlineSize: "100%", blockSize: "auto", color: "var(--hv-ink)" }),
			]}
		>
			<rect
				x="4"
				y="4"
				width="232"
				height="292"
				fill="var(--hv-paper)"
				stroke="currentColor"
				stroke-width="2"
			/>
			<rect
				x="12"
				y="12"
				width="216"
				height="276"
				fill="none"
				stroke="currentColor"
				stroke-width="0.75"
			/>
			<text
				x="120"
				y="52"
				text-anchor="middle"
				fill="currentColor"
				font-family={SERIF}
				font-size="15"
				letter-spacing="6"
			>
				EX LIBRIS
			</text>
			<g fill="none" stroke="currentColor" stroke-width="1.2">
				<path d="M40 196 L92 196 L92 204 L140 204 L140 212 L200 212" stroke-width="2" />
				{[222, 230, 238, 246].map((y) => (
					<path d={`M30 ${y} q 15 -3 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0`} stroke-width="0.8" />
				))}
				<path d="M120 76 L120 118" />
				<path d="M104 118 L136 118 L132 156 L108 156 Z" />
				<path d="M110 118 L114 108 L126 108 L130 118" />
			</g>
			<circle cx="120" cy="138" r="7" fill="var(--hv-accent)" />
			<circle cx="120" cy="138" r="18" fill="var(--hv-accent)" fill-opacity="0.12" />
			<text
				x="120"
				y="276"
				text-anchor="middle"
				fill="currentColor"
				font-family={SERIF}
				font-size="21"
				font-style="italic"
			>
				Hesper Vane
			</text>
		</svg>
	);
}

namespace NowPage {
	export interface Props {
		view: View;
	}
}

/** What this month is for, in a few labelled lines, with the date it was last rewritten. */
export function NowPage(handle: Handle<NowPage.Props>) {
	return () => {
		let { view } = handle.props;
		let rows = [
			{
				label: "Writing",
				text: "Chapter Seven of The Weir at Hollin, “The Apron”, due on 11 December. It is the first chapter set entirely on the ice, and the hardest yet.",
			},
			{
				label: "Reading",
				text: "The Weather in the House, a chapter at bedtime. The Ninth Wave, suspiciously. Small Engines, for the chapter on mending bicycles.",
			},
			{
				label: "Making",
				text: "Setting the Ledger of Returns in eight-point type for the Hollin Almanac. I have run out of lower-case e.",
			},
			{
				label: "Learning",
				text: "Plain Bob Major on the tower’s eight bells. I can ring it if nobody talks to me.",
			},
			{
				label: "Not doing",
				text: "Social media, until the thaw. Letters are answered on Sundays.",
			},
		];
		return (
			<Frame prefs={view.prefs}>
				<div mix={[pageColumn("48rem")]}>
					<PageTitle
						eyebrow={`Now · rewritten ${formatDate(NOW_UPDATED)}`}
						title="What this winter is for"
						dek="A page I rewrite when things change, rather than a post. The old versions are not kept; that is rather the point."
					/>
					<dl
						data-slot="hesper-vane-now"
						mix={[
							raw({ margin: "0", display: "grid", borderBlockStart: "1px solid var(--hv-rule)" }),
							when(
								"& > div",
								raw({
									display: "grid",
									gap: "0.375rem",
									paddingBlock: "1.375rem",
									borderBlockEnd: "1px solid var(--hv-rule)",
								}),
							),
							media(
								"(min-width: 40rem)",
								when("& > div", raw({ gridTemplateColumns: "8rem minmax(0, 1fr)", gap: "2rem" })),
							),
							when("& dt", [
								smallCaps(),
								raw({ color: "var(--hv-accent)", paddingBlockStart: "0.125rem" }),
							]),
							when(
								"& dd",
								raw({ margin: "0", fontSize: "1.1875rem", lineHeight: "1.6", textWrap: "pretty" }),
							),
						]}
					>
						{rows.map((row) => (
							<div>
								<dt>{row.label}</dt>
								<dd>{row.text}</dd>
							</div>
						))}
					</dl>
					<p
						mix={[raw({ marginBlockStart: "2rem", fontStyle: "italic", color: "var(--hv-soft)" })]}
					>
						A now page is an idea from the small web: one page that says what you are doing these
						days.{" "}
						<a href={siteHref("about")} mix={[inkLink()]}>
							More about me
						</a>
						.
					</p>
				</div>
			</Frame>
		);
	};
}

namespace SettingsPage {
	export interface Props {
		view: View;
	}
}

/** The reading settings on their own page, beside a specimen that shows the current choice. */
export function SettingsPage(handle: Handle<SettingsPage.Props>) {
	return () => {
		let { view } = handle.props;
		return (
			<Frame prefs={view.prefs}>
				<div mix={[pageColumn("60rem")]}>
					<PageTitle
						eyebrow="Reading settings"
						title="Set the page the way you read"
						dek="Size, line length, paper and face. They apply to every chapter, story and essay, and the paper to the whole house."
					/>
					<div
						mix={[
							raw({ display: "grid", gap: "3rem" }),
							media(
								"(min-width: 54rem)",
								raw({ gridTemplateColumns: "19rem minmax(0, 1fr)", gap: "3.5rem" }),
							),
						]}
					>
						<ReaderSettings
							prefs={view.prefs}
							action={siteHref("settings")}
							saved={view.saved === "reader"}
						/>
						<section aria-labelledby="hv-specimen">
							<SectionHeading id="hv-specimen">Specimen</SectionHeading>
							<Prose body="pages/specimen" prefs={view.prefs} />
						</section>
					</div>
				</div>
			</Frame>
		);
	};
}
