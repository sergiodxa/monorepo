/**
 * Malfoid Puzzle's support page, in the game's own look: the answers to the questions players
 * ask, each a disclosure with an anchor of its own, then the support form. Each state the
 * controller reaches renders here, and every state but `sent` keeps the visitor's values.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Honeypot } from "@sdxc/honeypot";

import { ChevronDownIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { rounded, shadow } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { gap, grid, vstack } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { is, m, maxIs, mi, pbe, pbs, pi } from "@sdxc/u/size";
import { font, leading, overflowWrap, text, weight } from "@sdxc/u/typography";
import { Accordion, Form, Heading, HeadingScope } from "@sdxc/ui";

import type { PageLocale } from "~/app/services/page-locale";

import {
	MALFOID_PUZZLE_SUPPORT_LIMITS,
	MALFOID_PUZZLE_SUPPORT_MESSAGE_MIN,
	MALFOID_PUZZLE_SUPPORT_PLATFORMS,
	MALFOID_PUZZLE_SUPPORT_TOPICS,
} from "~/app/http/validators/malfoid-puzzle-support";
import { PUZZLE_COPY } from "~/resources/content/malfoid/puzzle";
import { MalfoidPuzzleLayout } from "~/resources/layouts/malfoid-puzzle";
import { SupportForm } from "~/resources/views/app-pages/support-form";
import { inLocale, StickerImage } from "~/resources/views/malfoid/parts";
import routes from "~/routes/web";

/** Types used by the support page's renderer. */
export namespace MalfoidPuzzleSupportView {
	/** Data required to render the page. */
	export interface Model {
		/** The state the controller reached, which picks the form's alert or the confirmation. */
		state: SupportForm.State;
		values: SupportForm.Values;
		/** Validation issues by field path, which the form hands each field by name. */
		issues: ReadonlyArray<Form.Issue>;
		/** Freshly issued trap fields; `sent` renders no form and needs none. */
		honeypot?: Honeypot.Fields;
		locale: PageLocale;
	}
}

/**
 * The page: the title and lead beside a puzzled Malfoid, every question as a disclosure
 * with an anchor support replies can link to, and the support form for anything else.
 *
 * @returns View function rendering the support page.
 */
export function MalfoidPuzzleSupportView() {
	return ({ model, assets }: { model: MalfoidPuzzleSupportView.Model; assets: DocumentAssets }) => {
		let { state, values, issues, honeypot } = model;
		let t = PUZZLE_COPY[model.locale];
		let s = t.support;
		let form = s.form;
		return (
			<MalfoidPuzzleLayout
				assets={assets}
				copy={t}
				title={t.meta.supportTitle}
				description={t.meta.supportDescription}
				path={routes.malfoidPuzzle.support.index.href()}
			>
				<main
					mix={[
						grid(),
						gap(10),
						pi(4),
						pbe(12),
						maxIs("46rem"),
						mi("auto"),
						is("full"),
						at("md", pi(6)),
					]}
				>
					<HeadingScope>
						<header
							mix={[
								grid(),
								gap(3),
								pbs(8),
								raw({ gridTemplateColumns: "minmax(0, 1fr) auto", alignItems: "center" }),
							]}
						>
							<div mix={[vstack({ gap: 3, align: "start" })]}>
								<p
									mix={[
										m(0),
										text("sm"),
										weight("semibold"),
										fg("brand"),
										raw({ textTransform: "uppercase", letterSpacing: "0.12em" }),
									]}
								>
									{s.eyebrow}
								</p>
								<Heading
									mix={[
										m(0),
										font("display"),
										text("4xl"),
										weight("semibold"),
										raw({ letterSpacing: "-0.02em", lineHeight: "1.1" }),
									]}
								>
									{s.title}
								</Heading>
							</div>
							<div
								mix={[
									raw({
										gridColumn: "2",
										gridRow: "1",
										alignSelf: "start",
										inlineSize: "clamp(5rem, 22vw, 7.5rem)",
										rotate: "-4deg",
										"@media (min-width: 48rem)": { gridRow: "1 / span 2" },
									}),
								]}
							>
								<StickerImage id="confused" sizes="120px" decorative eager />
							</div>
							<p
								mix={[
									m(0),
									leading("relaxed"),
									fg("neutral"),
									raw({ gridColumn: "1 / -1", "@media (min-width: 48rem)": { gridColumn: "1" } }),
								]}
							>
								{s.lead}
							</p>
						</header>

						<section aria-labelledby="questions" mix={[vstack({ gap: 4, align: "stretch" })]}>
							<Heading
								id="questions"
								mix={[m(0), font("display"), text("2xl"), weight("semibold")]}
							>
								{s.questionsTitle}
							</Heading>
							<HeadingScope>
								<Accordion
									mix={[vstack({ gap: 3, align: "stretch" }), raw({ borderBlockStartWidth: "0" })]}
								>
									{s.questions.map((item) => (
										<Accordion.Item
											key={item.id}
											id={item.id}
											mix={[
												pi(5),
												rounded("xl"),
												shadow("surface"),
												overflowWrap("break-word"),
												raw({ backgroundColor: "var(--app-card)" }),
											]}
										>
											<Accordion.Trigger>
												{item.question}
												<ChevronDownIcon data-slot="icon" aria-hidden="true" />
											</Accordion.Trigger>
											<Accordion.Content>
												{item.answer.map((paragraph) => (
													<p key={paragraph}>{paragraph}</p>
												))}
											</Accordion.Content>
										</Accordion.Item>
									))}
								</Accordion>
							</HeadingScope>
						</section>
					</HeadingScope>

					<SupportForm
						state={state}
						values={values}
						issues={issues}
						honeypot={honeypot}
						labels={form}
						topics={MALFOID_PUZZLE_SUPPORT_TOPICS.map(
							(topic) => [topic, form.topics[topic]] as const,
						)}
						platforms={MALFOID_PUZZLE_SUPPORT_PLATFORMS.map(
							(platform) => [platform, form.platforms[platform]] as const,
						)}
						limits={MALFOID_PUZZLE_SUPPORT_LIMITS}
						messageMin={MALFOID_PUZZLE_SUPPORT_MESSAGE_MIN}
						action={inLocale(routes.malfoidPuzzle.support.action.href(), t.locale)}
						againHref={inLocale(routes.malfoidPuzzle.support.index.href(), t.locale)}
						privacyHref={inLocale(routes.malfoidPuzzle.privacy.href(), t.locale)}
					/>
				</main>
			</MalfoidPuzzleLayout>
		);
	};
}
