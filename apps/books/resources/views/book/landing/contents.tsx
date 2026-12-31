/**
 * The book's table of contents, its header held at the start column beside the parts, so a reader
 * sees everything the book covers and how much of it an email unlocks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { combine, raw } from "@sdxc/u/general";
import { grid } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { m } from "@sdxc/u/size";
import { Curriculum, LandingHeader, LandingSection } from "@sdxc/ui/landing";

import type { BookCopy } from "~/resources/content/books";

/** Name of the container the contents band's two columns query. */
const CONTENTS_CONTAINER = "book-contents";

namespace Contents {
	export interface Props {
		copy: BookCopy["contents"];
	}
}

/**
 * Renders the band. Every entry opens on what it covers, and the free chapter's entries carry a
 * badge.
 *
 * @param handle Runtime handle carrying the table of contents and its lead.
 * @returns The render function producing the band.
 */
export default function Contents(handle: Handle<Contents.Props>) {
	return () => {
		let { copy } = handle.props;

		return (
			<LandingSection id="contents" ruled>
				<div mix={[raw({ containerType: "inline-size", containerName: CONTENTS_CONTAINER })]}>
					<div
						mix={[
							grid(),
							combine([
								raw({ gap: "2.5rem", gridTemplateColumns: "minmax(0, 1fr)" }),
								at(
									"lg",
									CONTENTS_CONTAINER,
									raw({
										gap: "4rem",
										gridTemplateColumns: "minmax(0, 1fr) minmax(0, 2fr)",
										alignItems: "start",
									}),
								),
							]),
						]}
					>
						<LandingHeader
							mix={[
								combine([
									raw({ "--ui-landing-header-end": "0" }),
									at(
										"lg",
										CONTENTS_CONTAINER,
										raw({ position: "sticky", insetBlockStart: "6rem" }),
									),
								]),
							]}
						>
							<LandingHeader.Eyebrow>Contents</LandingHeader.Eyebrow>
							<LandingHeader.Title>{copy.title}</LandingHeader.Title>
							{copy.description ? (
								<LandingHeader.Description>{copy.description}</LandingHeader.Description>
							) : null}
						</LandingHeader>
						<Curriculum layout="stack">
							<Curriculum.Parts>
								{copy.parts.map((part) => (
									<Curriculum.Part>
										<Curriculum.PartHeader>
											<Curriculum.PartTitle>{part.title}</Curriculum.PartTitle>
											<Curriculum.PartMeta>
												{part.free ? "Free chapter" : sectionsLabel(part.lessons.length)}
											</Curriculum.PartMeta>
										</Curriculum.PartHeader>
										<Curriculum.Lessons>
											{part.lessons.map((lesson) => (
												<Curriculum.Lesson expandable>
													<Curriculum.Row>
														<Curriculum.Number>{lesson.number}</Curriculum.Number>
														<Curriculum.Title>
															{lesson.title}
															{part.free ? <Curriculum.Badge>Free</Curriculum.Badge> : null}
														</Curriculum.Title>
													</Curriculum.Row>
													<Curriculum.Body>
														<p mix={[m(0), fg("neutral")]}>{lesson.summary}</p>
													</Curriculum.Body>
												</Curriculum.Lesson>
											))}
										</Curriculum.Lessons>
									</Curriculum.Part>
								))}
							</Curriculum.Parts>
						</Curriculum>
					</div>
				</div>
			</LandingSection>
		);
	};
}

/** How many entries a part holds, or nothing for a part that is a single entry. */
function sectionsLabel(count: number): string | undefined {
	if (count < 2) return undefined;
	return `${count} sections`;
}
