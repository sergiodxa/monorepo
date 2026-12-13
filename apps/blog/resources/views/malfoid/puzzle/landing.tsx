/**
 * Malfoid Puzzle's landing at `/apps/malfoid/puzzle`, in English or Argentine Spanish: the
 * illustration leads, then the game shown in real iPhone screenshots, its three boards, the
 * gallery, a handful of its 60 scenes, privacy, and the App Store call.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle } from "remix/component";

import { ArrowDownIcon } from "@sdxc/icons";
import { bg, border, borderEdge, fg } from "@sdxc/u/color";
import { rounded, shadow } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { gap, grid, gridTemplate, hstack, items, repeat, vstack } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { is, m, maxIs, mbs, mi, p, pbs, pi } from "@sdxc/u/size";
import { font, leading, text, weight } from "@sdxc/u/typography";
import { Badge, Heading, HeadingScope, Link, LinkButton } from "@sdxc/ui";
import {
	CheckList,
	CheckRow,
	ClosingCta,
	LandingHeader,
	LandingHero,
	LandingSection,
} from "@sdxc/ui/landing";
import { landingCtaChrome } from "@sdxc/ui/styles";

import type { PageLocale } from "~/app/services/page-locale";
import type { PuzzleArtwork, PuzzleCopy, PuzzleLevel } from "~/resources/content/malfoid/puzzle";

import { puzzleAppStoreUrl } from "~/config/malfoid-puzzle";
import { PUZZLE_COPY } from "~/resources/content/malfoid/puzzle";
import { MalfoidPuzzleLayout } from "~/resources/layouts/malfoid-puzzle";
import { inLocale } from "~/resources/views/malfoid/parts";
import {
	PUZZLE_ASSETS,
	PuzzleAppStoreCall,
	PuzzleArt,
	PuzzlePhone,
} from "~/resources/views/malfoid/puzzle/parts";
import routes from "~/routes/web";

/** Types used by the landing's renderer. */
export namespace MalfoidPuzzleLandingView {
	/** Data required to render the page. */
	export interface Model {
		locale: PageLocale;
	}
}

/** Props every band receives: the page's words. */
interface BandProps {
	t: PuzzleCopy;
}

/** The illustrations the scenes band shows, a seasonal spread of the 60. */
const SCENES: ReadonlyArray<PuzzleArtwork> = [
	"greenhouse-garden",
	"christmas-hot-cocoa",
	"weather-seasons-frosty-window",
	"matsuri-goldfish-scoop",
	"new-year-midnight-wish",
	"christmas-gift",
];

/**
 * Lays a band's heavy content out only as it nears the viewport, holding its place with an
 * estimated height so the scrollbar stays still.
 */
function nearView(height: number) {
	return raw({ contentVisibility: "auto", containIntrinsicSize: `auto ${height}px` });
}

/**
 * The page, band by band, in the reader's language.
 *
 * @returns View function rendering the landing.
 */
export function MalfoidPuzzleLandingView() {
	return ({ model, assets }: { model: MalfoidPuzzleLandingView.Model; assets: DocumentAssets }) => {
		let t = PUZZLE_COPY[model.locale];
		return (
			<MalfoidPuzzleLayout
				assets={assets}
				copy={t}
				title={t.meta.title}
				description={t.meta.description}
				path={routes.malfoidPuzzle.landing.href()}
			>
				<MalfoidPuzzleLandingContent locale={model.locale} />
			</MalfoidPuzzleLayout>
		);
	};
}

/**
 * The landing's `main`, every band in order, apart from the document so a browser test can
 * mount the page's content alone and measure it.
 *
 * @param handle Runtime handle carrying the page's language, English by default.
 * @returns The render function producing the bands.
 */
export function MalfoidPuzzleLandingContent(handle: Handle<{ locale?: PageLocale }>) {
	return () => {
		let t = PUZZLE_COPY[handle.props.locale ?? "en"];
		return (
			<main>
				<HeadingScope>
					<Hero t={t} />
					<Play t={t} />
					<Art t={t} />
					<Scenes t={t} />
					<Details t={t} />
					<Privacy t={t} />
					<Availability t={t} />
				</HeadingScope>
			</main>
		);
	};
}

/**
 * The first viewport: the headline as the `h1`, the promise, the App Store call, and the
 * library illustration at full measure. The panorama fills wide screens and its 3:2 crop
 * keeps Malfoid large on a phone; it loads eagerly, as the page's largest paint.
 *
 * @param handle Runtime handle carrying the page's words.
 * @returns The render function producing the hero.
 */
function Hero(handle: Handle<BandProps>) {
	return () => {
		let { t } = handle.props;
		let hero = `${PUZZLE_ASSETS}/hero`;
		return (
			<LandingHero id="top" tone="plain">
				<LandingHero.Header layout="center">
					<LandingHeader.Eyebrow>{t.hero.eyebrow}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t.hero.title}</LandingHeader.Title>
					<LandingHeader.Description>{t.hero.description}</LandingHeader.Description>
					<LandingHeader.Actions>
						<span
							mix={[
								hstack({ gap: 3, align: "center", justify: "center" }),
								raw({ flexWrap: "wrap" }),
							]}
						>
							<PuzzleAppStoreCall copy={t} />
							<LinkButton href="#play" variant="surface" mix={[landingCtaChrome()]}>
								{t.hero.howItPlays}
								<ArrowDownIcon size={16} aria-hidden="true" />
							</LinkButton>
						</span>
					</LandingHeader.Actions>
					<LandingHeader.Note>{t.promise}</LandingHeader.Note>
				</LandingHero.Header>
				<LandingHero.Media mix={[pbs(2)]}>
					<figure
						mix={[
							m(0),
							vstack({ gap: 3, align: "stretch" }),
							maxIs("72rem"),
							mi("auto"),
							is("full"),
						]}
					>
						<picture mix={[raw({ display: "block" })]}>
							<source
								media="(min-width: 48rem)"
								srcSet={`${hero}/wide-960.webp 960w, ${hero}/wide-1600.webp 1600w, ${hero}/wide-2400.webp 2400w`}
								sizes="(min-width: 72rem) 72rem, 100vw"
								width={2400}
								height={1029}
							/>
							<img
								src={`${hero}/crop-1200.webp`}
								srcSet={`${hero}/crop-640.webp 640w, ${hero}/crop-1200.webp 1200w`}
								sizes="100vw"
								alt={t.hero.heroAlt}
								width={1200}
								height={800}
								loading="eager"
								fetchpriority="high"
								decoding="async"
								mix={[
									raw({ display: "block", blockSize: "auto" }),
									is("full"),
									rounded("xl"),
									shadow("stage"),
								]}
							/>
						</picture>
						<figcaption mix={[text("xs"), fg("neutral.muted"), raw({ textAlign: "center" })]}>
							{t.hero.heroCaption}
						</figcaption>
					</figure>
				</LandingHero.Media>
			</LandingHero>
		);
	};
}

/**
 * How it plays: one sentence on the rule beside two real boards, then the three difficulties,
 * each drawn as its own board with the black gap in the corner, and the hints.
 *
 * @param handle Runtime handle carrying the page's words.
 * @returns The render function producing the band.
 */
function Play(handle: Handle<BandProps>) {
	return () => {
		let { t } = handle.props;
		return (
			<LandingSection id="play" mix={[nearView(1400)]}>
				<div
					mix={[
						grid(),
						gap(10),
						raw({ alignItems: "center" }),
						at("lg", gridTemplate({ columns: "minmax(0, 1fr) minmax(0, 1fr)" })),
					]}
				>
					<LandingHeader>
						<LandingHeader.Eyebrow>{t.play.eyebrow}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{t.play.title}</LandingHeader.Title>
						<LandingHeader.Description>{t.play.body}</LandingHeader.Description>
					</LandingHeader>
					<div
						mix={[
							grid(),
							gap(4),
							gridTemplate({ columns: repeat(2, "minmax(0, 1fr)") }),
							maxIs("30rem"),
							items("start"),
							mi("auto"),
							is("full"),
						]}
					>
						<PuzzlePhone
							screen="play-at-your-pace"
							copy={t}
							sizes="(min-width: 64rem) 240px, 45vw"
						/>
						<div mix={[mbs(12)]}>
							<PuzzlePhone
								screen="a-new-challenge"
								copy={t}
								sizes="(min-width: 64rem) 240px, 45vw"
							/>
						</div>
					</div>
				</div>

				<div mix={[vstack({ gap: 6, align: "stretch" }), pbs(16)]}>
					<Heading mix={[m(0), font("display"), text("2xl"), weight("semibold")]}>
						{t.play.levelsTitle}
					</Heading>
					<ul
						mix={[
							grid(),
							gap(4),
							m(0),
							p(0),
							raw({ listStyle: "none" }),
							at("md", gridTemplate({ columns: repeat(3, "minmax(0, 1fr)") })),
						]}
					>
						{t.play.levels.map((level, index) => (
							<li
								key={level.name}
								mix={[
									grid(),
									gap(4),
									p(5),
									rounded("xl"),
									shadow("surface"),
									raw({
										backgroundColor: "var(--app-card)",
										gridTemplateColumns: "minmax(0, 1fr) auto",
										alignItems: "end",
									}),
								]}
							>
								<div mix={[vstack({ gap: 2, align: "start" })]}>
									{index === 0 ? (
										<Badge color="brand" variant="outline">
											{t.play.defaultLevel}
										</Badge>
									) : null}
									<Heading mix={[m(0), font("display"), text("xl"), weight("semibold")]}>
										{level.name}
									</Heading>
									<p mix={[m(0), text("sm"), fg("neutral.muted")]}>
										{level.columns} × {level.rows}
									</p>
									<p mix={[m(0), text("sm"), leading("relaxed"), fg("neutral")]}>{level.body}</p>
								</div>
								<Board level={level} label={t.play.boardLabel(level.columns, level.rows)} />
							</li>
						))}
					</ul>
					<div
						mix={[
							grid(),
							gap(3),
							p(6),
							rounded("xl"),
							border({ width: 1, color: "brand" }),
							bg("brand.tint"),
							at("md", p(8)),
						]}
					>
						<Heading
							mix={[m(0), font("display"), text("2xl"), weight("semibold"), fg("brand.emphasis")]}
						>
							{t.play.hints.title}
						</Heading>
						<p mix={[m(0), leading("relaxed"), fg("neutral.emphasis"), maxIs("44rem")]}>
							{t.play.hints.body}
						</p>
						<p mix={[m(0), text("sm"), leading("relaxed"), fg("neutral"), maxIs("44rem")]}>
							{t.play.hints.record}
						</p>
					</div>
				</div>
			</LandingSection>
		);
	};
}

namespace Board {
	/** Props of a difficulty's board diagram. */
	export interface Props {
		level: PuzzleLevel;
		/** What the diagram shows, for a screen reader. */
		label: string;
	}
}

/**
 * A difficulty's board as a small diagram: its columns and rows of gold-edged tiles, the last
 * one the black gap, every tile the same size so the three boards compare at a glance.
 *
 * @param handle Runtime handle carrying the level and its label.
 * @returns The render function producing the diagram.
 */
function Board(handle: Handle<Board.Props>) {
	return () => {
		let { label, level } = handle.props;
		let count = level.columns * level.rows;
		return (
			<div
				role="img"
				aria-label={label}
				mix={[
					grid(),
					gap(0.5),
					p(1),
					rounded("sm"),
					border({ width: 1, color: "brand" }),
					gridTemplate({ columns: repeat(level.columns, "1.25rem") }),
				]}
			>
				{Array.from({ length: count }, (_, index) => (
					<span
						key={index}
						mix={[
							raw({ aspectRatio: "1" }),
							index === count - 1
								? raw({ backgroundColor: "var(--puzzle-gap)" })
								: bg("brand.tint"),
							index === count - 1 ? [] : border({ width: 1, color: "brand" }),
						]}
					/>
				))}
			</div>
		);
	};
}

/**
 * Making the art yours: the finished puzzle and the gallery in real screenshots, beside what
 * the gallery, Save, Share and the wallpaper each do.
 *
 * @param handle Runtime handle carrying the page's words.
 * @returns The render function producing the band.
 */
function Art(handle: Handle<BandProps>) {
	return () => {
		let { t } = handle.props;
		return (
			<LandingSection id="art" tone="tinted" inset mix={[nearView(1100)]}>
				<div
					mix={[
						grid(),
						gap(10),
						raw({ alignItems: "center" }),
						at("lg", gridTemplate({ columns: "minmax(0, 1fr) minmax(0, 1fr)" })),
					]}
				>
					<div
						mix={[
							grid(),
							gap(4),
							gridTemplate({ columns: repeat(2, "minmax(0, 1fr)") }),
							maxIs("30rem"),
							items("start"),
							mi("auto"),
							is("full"),
							at("lg", raw({ order: "-1" })),
						]}
					>
						<PuzzlePhone screen="unlock-the-art" copy={t} sizes="(min-width: 64rem) 240px, 45vw" />
						<div mix={[mbs(12)]}>
							<PuzzlePhone screen="your-gallery" copy={t} sizes="(min-width: 64rem) 240px, 45vw" />
						</div>
					</div>
					<div mix={[vstack({ gap: 8, align: "stretch" })]}>
						<LandingHeader>
							<LandingHeader.Eyebrow>{t.art.eyebrow}</LandingHeader.Eyebrow>
							<LandingHeader.Title>{t.art.title}</LandingHeader.Title>
							<LandingHeader.Description>{t.art.body}</LandingHeader.Description>
						</LandingHeader>
						<ul
							mix={[vstack({ gap: 5, align: "stretch" }), m(0), p(0), raw({ listStyle: "none" })]}
						>
							{t.art.points.map((point) => (
								<li
									key={point.title}
									mix={[
										vstack({ gap: 1, align: "start" }),
										pi(4),
										borderEdge("inline-start", { width: 2, color: "brand" }),
									]}
								>
									<Heading mix={[m(0), text("lg"), weight("semibold")]}>{point.title}</Heading>
									<p mix={[m(0), leading("relaxed"), fg("neutral")]}>{point.body}</p>
								</li>
							))}
						</ul>
					</div>
				</div>
			</LandingSection>
		);
	};
}

/**
 * A handful of the 60 illustrations, whole and unframed, so the art carries the band. They
 * load lazily as web derivatives; the full set stays in the app.
 *
 * @param handle Runtime handle carrying the page's words.
 * @returns The render function producing the band.
 */
function Scenes(handle: Handle<BandProps>) {
	return () => {
		let { t } = handle.props;
		return (
			<LandingSection id="scenes" mix={[nearView(900)]}>
				<LandingHeader layout="center">
					<LandingHeader.Eyebrow>{t.scenes.eyebrow}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t.scenes.title}</LandingHeader.Title>
					<LandingHeader.Description>{t.scenes.body}</LandingHeader.Description>
				</LandingHeader>
				<ul
					mix={[
						grid(),
						gap(3),
						m(0),
						p(0),
						pbs(10),
						raw({ listStyle: "none" }),
						gridTemplate({ columns: repeat(2, "minmax(0, 1fr)") }),
						at("md", gridTemplate({ columns: repeat(3, "minmax(0, 1fr)") })),
						at("xl", gridTemplate({ columns: repeat(6, "minmax(0, 1fr)") })),
					]}
				>
					{SCENES.map((art) => (
						<li key={art}>
							<PuzzleArt
								art={art}
								copy={t}
								sizes="(min-width: 80rem) 190px, (min-width: 48rem) 31vw, 48vw"
							/>
						</li>
					))}
				</ul>
			</LandingSection>
		);
	};
}

/**
 * Three small facts about how a session feels: pausing, where the settings live, and where
 * progress is kept.
 *
 * @param handle Runtime handle carrying the page's words.
 * @returns The render function producing the band.
 */
function Details(handle: Handle<BandProps>) {
	return () => (
		<LandingSection id="details" spacing="compact">
			<ul
				mix={[
					grid(),
					gap(8),
					m(0),
					p(0),
					raw({ listStyle: "none" }),
					at("md", gridTemplate({ columns: repeat(3, "minmax(0, 1fr)") })),
				]}
			>
				{handle.props.t.details.map((detail) => (
					<li key={detail.title} mix={[vstack({ gap: 2, align: "start" })]}>
						<span
							aria-hidden="true"
							mix={[
								rounded("full"),
								raw({
									inlineSize: "2.5rem",
									blockSize: "0.25rem",
									backgroundColor: "var(--puzzle-gold-line)",
								}),
							]}
						/>
						<Heading mix={[m(0), font("display"), text("xl"), weight("semibold"), pbs(2)]}>
							{detail.title}
						</Heading>
						<p mix={[m(0), leading("relaxed"), fg("neutral")]}>{detail.body}</p>
					</li>
				))}
			</ul>
		</LandingSection>
	);
}

/**
 * Privacy as plain facts on a card, with the full policy one link away.
 *
 * @param handle Runtime handle carrying the page's words.
 * @returns The render function producing the band.
 */
function Privacy(handle: Handle<BandProps>) {
	return () => {
		let { t } = handle.props;
		return (
			<LandingSection id="privacy" mix={[nearView(480)]}>
				<div
					mix={[
						grid(),
						gap(8),
						raw({ alignItems: "center" }),
						at("lg", gridTemplate({ columns: repeat(2, "minmax(0, 1fr)") })),
					]}
				>
					<LandingHeader>
						<LandingHeader.Eyebrow>{t.privacy.eyebrow}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{t.privacy.title}</LandingHeader.Title>
						<LandingHeader.Description>
							<Link href={inLocale(routes.malfoidPuzzle.privacy.href(), t.locale)}>
								{t.privacy.link}
							</Link>
						</LandingHeader.Description>
					</LandingHeader>
					<div
						mix={[
							p(6),
							rounded("xl"),
							shadow("surface"),
							raw({ backgroundColor: "var(--app-card)" }),
							at("md", p(8)),
						]}
					>
						<CheckList>
							{t.privacy.facts.map((fact) => (
								<CheckRow key={fact}>{fact}</CheckRow>
							))}
						</CheckList>
					</div>
				</div>
			</LandingSection>
		);
	};
}

/**
 * The closing call: whether the game can be downloaded yet, what it runs on, and the support
 * and privacy pages the listing links to.
 *
 * @param handle Runtime handle carrying the page's words.
 * @returns The render function producing the band.
 */
function Availability(handle: Handle<BandProps>) {
	return () => {
		let { t } = handle.props;
		let live = puzzleAppStoreUrl() !== null;
		return (
			<ClosingCta id="download" spacing="compact" tone="tinted" inset>
				<LandingHeader layout="center">
					<LandingHeader.Eyebrow>
						<img
							src={`${PUZZLE_ASSETS}/branding/icon-384.webp`}
							alt=""
							width={96}
							height={96}
							loading="lazy"
							decoding="async"
							mix={[raw({ display: "block" }), mi("auto"), rounded("xl"), shadow("stage")]}
						/>
					</LandingHeader.Eyebrow>
					<LandingHeader.Title>{live ? t.closing.liveTitle : t.closing.title}</LandingHeader.Title>
					<LandingHeader.Description>
						{live ? t.closing.liveDescription : t.closing.description} {t.closing.requirements}
					</LandingHeader.Description>
					<LandingHeader.Actions>
						<span mix={[vstack({ gap: 4, align: "center" })]}>
							<PuzzleAppStoreCall copy={t} />
							<span mix={[hstack({ gap: 5, align: "center" }), text("sm")]}>
								<Link href={inLocale(routes.malfoidPuzzle.support.index.href(), t.locale)}>
									{t.closing.support}
								</Link>
								<Link href={inLocale(routes.malfoidPuzzle.privacy.href(), t.locale)}>
									{t.closing.privacy}
								</Link>
							</span>
						</span>
					</LandingHeader.Actions>
				</LandingHeader>
			</ClosingCta>
		);
	};
}
