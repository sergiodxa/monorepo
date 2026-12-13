/**
 * Malfoid Puzzle's privacy policy in the game's own look: the policy's Markdown on a card over
 * the dark ground, in the reading rhythm, with a link to the same policy as Markdown.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Markdown } from "@sdxc/markdown";

import { toRemix } from "@sdxc/markdown/remix";
import { fg } from "@sdxc/u/color";
import { rounded, shadow } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { flexWrap, gap, grid, hstack } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { is, m, maxIs, mi, minIs, p, pbe, pbs, pi } from "@sdxc/u/size";
import { font, overflowWrap, text, weight } from "@sdxc/u/typography";
import { Link, Typeset } from "@sdxc/ui";

import type { PageLocale } from "~/app/services/page-locale";

import { PUZZLE_COPY } from "~/resources/content/malfoid/puzzle";
import { MalfoidPuzzleLayout } from "~/resources/layouts/malfoid-puzzle";
import { inLocale, StickerImage } from "~/resources/views/malfoid/parts";
import routes from "~/routes/web";

/** Types used by the privacy page's renderer. */
export namespace MalfoidPuzzlePrivacyView {
	/** Data required to render the page. */
	export interface Model {
		title: string;
		description: string;
		/** The policy's body, parsed from its Markdown source. */
		document: Markdown.Document;
		/** The language the policy is written in. English by default. */
		locale?: PageLocale;
	}
}

/**
 * The policy page: the title in the display serif, then the body on a card at a measure that
 * keeps lines short.
 *
 * @returns View function rendering the policy.
 */
export function MalfoidPuzzlePrivacyView() {
	return ({ model, assets }: { model: MalfoidPuzzlePrivacyView.Model; assets: DocumentAssets }) => {
		let locale = model.locale ?? "en";
		let t = PUZZLE_COPY[locale];
		return (
			<MalfoidPuzzleLayout
				assets={assets}
				copy={t}
				title={model.title}
				description={model.description}
				path={routes.malfoidPuzzle.privacy.href()}
			>
				<main
					mix={[
						grid(),
						gap(6),
						pi(4),
						pbe(12),
						maxIs("46rem"),
						mi("auto"),
						is("full"),
						at("md", pi(6)),
					]}
				>
					<header
						mix={[
							grid(),
							gap(3),
							pbs(8),
							raw({ gridTemplateColumns: "minmax(0, 1fr) auto", alignItems: "center" }),
						]}
					>
						<h1
							mix={[
								m(0),
								font("display"),
								text("4xl"),
								weight("semibold"),
								raw({ letterSpacing: "-0.02em", lineHeight: "1.1" }),
								overflowWrap("break-word"),
							]}
						>
							{model.title}
						</h1>
						<div
							mix={[
								raw({
									gridColumn: "2",
									gridRow: "1",
									alignSelf: "start",
									inlineSize: "clamp(5rem, 22vw, 7.5rem)",
									rotate: "4deg",
									"@media (min-width: 48rem)": { gridRow: "1 / span 2" },
								}),
							]}
						>
							<StickerImage id="under-blanket" sizes="120px" decorative eager />
						</div>
						<p
							mix={[
								m(0),
								hstack({ gap: 4, align: "center" }),
								flexWrap("wrap"),
								text("sm"),
								raw({ gridColumn: "1 / -1", "@media (min-width: 48rem)": { gridColumn: "1" } }),
							]}
						>
							<span mix={[fg("neutral")]}>{t.privacyPage.forLine}</span>
							<Link href={inLocale(routes.malfoidPuzzle.privacyMarkdown.href(), locale)}>
								{t.privacyPage.viewMarkdown}
							</Link>
						</p>
					</header>
					<article
						mix={[
							p(5),
							rounded("xl"),
							shadow("surface"),
							minIs(0),
							overflowWrap("break-word"),
							raw({ backgroundColor: "var(--app-card)" }),
							at("md", p(8)),
						]}
					>
						<Typeset preset="reading">{toRemix(model.document)}</Typeset>
					</article>
				</main>
			</MalfoidPuzzleLayout>
		);
	};
}
