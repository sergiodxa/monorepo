/**
 * The about page's opening: the portrait, the name and the greeting, the quick facts and the
 * links to the page's other language and to its Markdown twin.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { bg, border, fg } from "@sdxc/u/color";
import { rounded, shadow } from "@sdxc/u/effects";
import { flexWrap, gap, grid, gridTemplate, hstack, items, shrink } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { circle, fit, is, m, maxIs, minIs, pb, pi } from "@sdxc/u/size";
import {
	balance,
	leading,
	pretty,
	text,
	textTransform,
	tracking,
	weight,
} from "@sdxc/u/typography";
import { Heading, Link, LinkButton } from "@sdxc/ui";

import type { AboutPage } from "~/app/services/about-page";

import routes from "~/routes/web";

/** The page's URL in `locale`, which a shared link keeps regardless of the reader's browser. */
function pageHref(locale: string): string {
	return `${routes.about.href()}?lang=${locale}`;
}

/**
 * The hero: the portrait on a brand-tinted disc, then the name, tagline, greeting and quick
 * facts. The portrait comes first so it leads on a phone, and sits beside the text on wider
 * screens.
 */
export function Hero(handle: Handle<{ page: AboutPage }>) {
	return () => {
		let { page } = handle.props;
		let portrait = page.portrait;

		return (
			<header mix={[grid(), gap(6)]}>
				<div mix={[hstack({ gap: 4, justify: "end", align: "center" }), flexWrap("wrap")]}>
					<Link
						href={pageHref(page.otherLanguage.locale)}
						hreflang={page.otherLanguage.locale}
						lang={page.otherLanguage.locale}
						mix={[text("sm")]}
					>
						{page.otherLanguage.label}
					</Link>
					<Link href={`${routes.aboutMarkdown.href()}?lang=${page.locale}`} mix={[text("sm")]}>
						{page.labels.viewMarkdown}
					</Link>
				</div>

				<div
					mix={[
						grid(),
						gap(6),
						at("md", gridTemplate({ columns: "auto minmax(0, 1fr)" })),
						at("md", gap(10)),
						at("md", items("center")),
					]}
				>
					<img
						src={portrait.src}
						alt={portrait.alt}
						width={portrait.width}
						height={portrait.height}
						mix={[
							circle(),
							is(32),
							at("md", is(48)),
							bg("brand.tint"),
							border({ width: 4, color: "brand" }),
							shadow("lg"),
							fit("cover"),
						]}
					/>
					<div mix={[grid(), gap(3), minIs(0)]}>
						<p
							mix={[
								m(0),
								text("sm"),
								weight("semibold"),
								tracking("wide"),
								fg("brand.emphasis"),
								textTransform("uppercase"),
							]}
						>
							{page.title}
						</p>
						<Heading level={1} mix={[m(0), text("5xl"), tracking("tight"), balance()]}>
							Sergio Xalambrí
						</Heading>
						<p mix={[m(0), text("xl"), fg("neutral.muted"), balance()]}>{page.tagline}</p>
					</div>
				</div>

				<div mix={[grid(), gap(4), maxIs("65ch")]}>
					{page.intro.map((paragraph) => (
						<p mix={[m(0), text("lg"), leading("relaxed"), pretty()]}>{paragraph}</p>
					))}
				</div>

				<dl mix={[m(0), hstack({ gap: 2 }), flexWrap("wrap")]}>
					{page.facts.map((fact) => (
						<div
							key={fact.label}
							mix={[
								hstack({ gap: 2, align: "baseline" }),
								pi(3),
								pb(1),
								rounded("full"),
								border({ width: 1, color: "neutral" }),
								bg("neutral.bg-tint-hover"),
								text("sm"),
							]}
						>
							<dt mix={[shrink(0), fg("neutral.muted")]}>{fact.label}</dt>
							<dd mix={[m(0), weight("medium")]}>{fact.value}</dd>
						</div>
					))}
				</dl>

				<div mix={[hstack({ gap: 3, align: "center" }), flexWrap("wrap")]}>
					<LinkButton href={routes.articles.href()} color="brand">
						{page.labels.readPosts}
					</LinkButton>
					<LinkButton href={`${routes.press.index.href()}?lang=${page.locale}`} variant="outline">
						{page.labels.pressKit}
					</LinkButton>
				</div>
			</header>
		);
	};
}
