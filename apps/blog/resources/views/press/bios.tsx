/**
 * The press kit's biographies: one card per length, with its words counted and a button that
 * copies them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { bg, border, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { gap, grid, hstack, shrink } from "@sdxc/u/layout";
import { m, minIs, p } from "@sdxc/u/size";
import { leading, text } from "@sdxc/u/typography";
import { Badge, Heading } from "@sdxc/ui";

import type { PressKit } from "~/app/services/press-kit";

import { CopyButton } from "~/resources/components/copy-button";
import { Section } from "~/resources/views/press/section";

/** Counts a bio's words the way organizers' limits count them, on whitespace. */
function wordCount(value: string): number {
	return value.split(/\s+/).filter(Boolean).length;
}

/** One bio as a card: its length and use, a word count, the copy button, and the text. */
function BioCard(handle: Handle<{ bio: PressKit.Bio; labels: PressKit.Labels }>) {
	return () => {
		let { bio, labels } = handle.props;
		let textId = `bio-${bio.id}`;

		return (
			<article
				mix={[
					grid(),
					gap(3),
					p(5),
					rounded("lg"),
					border({ width: 1, color: "neutral" }),
					bg("neutral.bg-tint-hover"),
					minIs(0),
				]}
			>
				<div mix={[hstack({ gap: 3, align: "start", justify: "between" })]}>
					<div mix={[grid(), gap(1)]}>
						<Heading level={3} mix={[m(0), text("lg")]}>
							{bio.label}
						</Heading>
						<p mix={[m(0), text("sm"), fg("neutral.muted")]}>{bio.use}</p>
					</div>
					<div mix={[hstack({ gap: 1, align: "center" }), shrink(0)]}>
						<Badge variant="secondary">
							{wordCount(bio.text)} {labels.words}
						</Badge>
						<CopyButton target={textId} label={labels.copy} copiedLabel={labels.copied} />
					</div>
				</div>
				<div id={textId} mix={[grid(), gap(3), leading("relaxed")]}>
					{bio.text.split("\n\n").map((paragraph) => (
						<p mix={[m(0)]}>{paragraph}</p>
					))}
				</div>
			</article>
		);
	};
}

/** The same biography at every length a program or a form asks for, each ready to copy. */
export function Bios(
	handle: Handle<{ bios: ReadonlyArray<PressKit.Bio>; labels: PressKit.Labels }>,
) {
	return () => {
		let { bios, labels } = handle.props;
		return (
			<Section id="bios" title={labels.bios} note={labels.biosNote}>
				<div mix={[grid(), gap(4)]}>
					{bios.map((bio) => (
						<BioCard key={bio.id} bio={bio} labels={labels} />
					))}
				</div>
			</Section>
		);
	};
}
