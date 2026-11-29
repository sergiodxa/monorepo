/**
 * The curriculum, the page's centre: four counted figures in the headline's weight over
 * the six modules, two to a row, each listing its lessons with their running times and
 * marking the ones anyone may watch before enrolling.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { raw } from "@sdxc/u/general";
import { Curriculum, LandingHeader, LandingSection, StatStrip } from "@sdxc/ui/landing";

import {
	FREE_LESSONS,
	formatLength,
	LESSONS,
	MODULES,
	moduleMinutes,
	TOTAL_SECONDS,
} from "~/resources/views/demos/centered/data";
import { renderNearView } from "~/resources/views/demos/near-view";

/** The modules paired into rows of two, in teaching order. */
const ROWS = [MODULES.slice(0, 2), MODULES.slice(2, 4), MODULES.slice(4, 6)];

/**
 * Renders the band: header and figures, then three curricula of two modules each, so a
 * wide screen reads the course as a grid and a phone as one list.
 *
 * @returns The render function producing the band.
 */
export function CourseCurriculum() {
	return () => (
		<LandingSection id="curriculum" tone="tinted" mix={[renderNearView(1315, 2630)]}>
			<LandingHeader>
				<LandingHeader.Eyebrow>Curriculum</LandingHeader.Eyebrow>
				<LandingHeader.Title>Six modules, one skill at a time</LandingHeader.Title>
				<LandingHeader.Description>
					Each module builds on the last, and each ends in a piece you make before moving on.{" "}
					<strong>Lessons marked free play without an account.</strong>
				</LandingHeader.Description>
			</LandingHeader>
			<div mix={[raw({ display: "grid", gap: "3.5rem" })]}>
				<StatStrip size="display" variant="ruled">
					<StatStrip.Item>
						<StatStrip.Figure>
							<Figure>{LESSONS.length}</Figure>
						</StatStrip.Figure>
						<StatStrip.Label>Lessons</StatStrip.Label>
					</StatStrip.Item>
					<StatStrip.Item>
						<StatStrip.Figure>
							<Figure>{Math.round(TOTAL_SECONDS / 60)}</Figure>
						</StatStrip.Figure>
						<StatStrip.Label>Minutes on the wheel</StatStrip.Label>
					</StatStrip.Item>
					<StatStrip.Item>
						<StatStrip.Figure>
							<Figure>{FREE_LESSONS}</Figure>
						</StatStrip.Figure>
						<StatStrip.Label>Free previews</StatStrip.Label>
					</StatStrip.Item>
					<StatStrip.Item>
						<StatStrip.Figure>
							<Figure>{MODULES.length}</Figure>
						</StatStrip.Figure>
						<StatStrip.Label>Pieces you keep</StatStrip.Label>
					</StatStrip.Item>
				</StatStrip>
				{ROWS.map((row, rowIndex) => (
					<Curriculum key={rowIndex}>
						<Curriculum.Parts>
							{row.map((module, index) => {
								let number = rowIndex * 2 + index + 1;
								let lessons = LESSONS.filter((lesson) => lesson.module === number);
								let free = lessons.filter((lesson) => lesson.free).length;
								return (
									<Curriculum.Part key={module.title}>
										<Curriculum.PartHeader>
											<Curriculum.PartTitle>
												Module {number} · {module.title}
											</Curriculum.PartTitle>
											<Curriculum.PartMeta>
												{`${lessons.length} lessons · ${moduleMinutes(module)}${free > 0 ? ` · ${free} free` : ""}`}
											</Curriculum.PartMeta>
										</Curriculum.PartHeader>
										<Curriculum.Lessons>
											{lessons.map((lesson) => (
												<Curriculum.Lesson key={lesson.number}>
													<Curriculum.Row>
														<Curriculum.Number>
															{String(lesson.number).padStart(2, "0")}
														</Curriculum.Number>
														<Curriculum.Title>
															{lesson.title}
															{lesson.free ? (
																<Curriculum.Badge>Free preview</Curriculum.Badge>
															) : null}
														</Curriculum.Title>
														<Curriculum.Meta>{formatLength(lesson.seconds)}</Curriculum.Meta>
													</Curriculum.Row>
												</Curriculum.Lesson>
											))}
										</Curriculum.Lessons>
									</Curriculum.Part>
								);
							})}
						</Curriculum.Parts>
					</Curriculum>
				))}
			</div>
		</LandingSection>
	);
}

/**
 * A counted figure in the headline's weight and tracking, so the strip reads as part of the
 * band's display type.
 *
 * @param handle Runtime handle carrying the figure.
 * @returns The render function producing the figure.
 */
function Figure(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<span
			mix={[
				raw({
					fontWeight: "var(--ui-landing-display-weight)",
					letterSpacing: "var(--ui-landing-display-tracking)",
				}),
			]}
		>
			{handle.props.children}
		</span>
	);
}
