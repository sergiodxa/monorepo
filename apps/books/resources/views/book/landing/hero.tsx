/**
 * The landing's first band: the promise and its two actions beside the flat cover, with what one
 * payment buys and a reader's quote under them. It carries the page's only `h1`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { text, weight } from "@sdxc/u/typography";
import { LandingHeader, LandingHero } from "@sdxc/ui/landing";

import type { BookCopy } from "~/resources/content/books";

import Actions from "~/resources/views/book/landing/actions";

/** A reader's quote as a printed line under the hero's actions, with their photo. */
function QuoteLine(handle: Handle<{ quote: BookCopy.Quote }>) {
	return () => {
		let { quote } = handle.props;
		return (
			<figure
				mix={[
					m(0),
					hstack({ gap: 4, align: "start" }),
					raw({
						paddingBlockStart: "1.25rem",
						borderBlockStart: "1px solid var(--ui-landing-hairline)",
						maxInlineSize: "34rem",
					}),
				]}
			>
				<img
					src={quote.photo}
					alt=""
					width="44"
					height="44"
					mix={[
						raw({
							flexShrink: "0",
							inlineSize: "2.75rem",
							blockSize: "2.75rem",
							borderRadius: "50%",
						}),
					]}
				/>
				<div mix={[vstack({ gap: 1, align: "start" })]}>
					<blockquote
						mix={[
							m(0),
							text("base"),
							fg("neutral.emphasis"),
							raw({ fontStyle: "italic", textWrap: "pretty" }),
						]}
					>
						“{quote.quote}”
					</blockquote>
					<figcaption
						mix={[
							text("sm"),
							fg("neutral"),
							when("& a", raw({ color: "inherit", textUnderlineOffset: "0.2em" })),
						]}
					>
						<span mix={[weight("semibold"), fg("neutral.emphasis")]}>{quote.name}</span>,{" "}
						{quote.role}
					</figcaption>
				</div>
			</figure>
		);
	};
}

namespace Hero {
	export interface Props {
		copy: BookCopy["hero"];
		/** The drawn cover. */
		Cover: BookCopy["Cover"];
		/** A reader's quote, when the book has one. */
		quote?: BookCopy.Quote;
		/** How many pages the book has. */
		pages: number;
		/** The lowest price a reader can pay today, quoted on the buy button. */
		from: string;
		/** Whether the page has a free chapter to link to. */
		sample: boolean;
	}
}

/**
 * Renders the band, whose parts enter one after the other as the page opens.
 *
 * @param handle Runtime handle carrying the promise, the cover and the price.
 * @returns The render function producing the hero.
 */
export default function Hero(handle: Handle<Hero.Props>) {
	return () => {
		let { copy, Cover, from, pages, quote, sample } = handle.props;

		return (
			<LandingHero layout="split" id="top" tone="plain" entrance>
				<LandingHero.Header>
					<LandingHeader.Eyebrow variant="mono">{copy.eyebrow}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{copy.title}</LandingHeader.Title>
					{copy.description ? (
						<LandingHeader.Description>{copy.description}</LandingHeader.Description>
					) : null}
					<LandingHeader.Actions>
						<Actions from={from} sample={sample} />
					</LandingHeader.Actions>
					<LandingHeader.Note>{`${pages} pages · PDF and EPUB · one payment, yours to keep`}</LandingHeader.Note>
					{quote ? (
						<LandingHeader.Proof>
							<QuoteLine quote={quote} />
						</LandingHeader.Proof>
					) : null}
				</LandingHero.Header>
				<LandingHero.Media>
					<Cover />
				</LandingHero.Media>
			</LandingHero>
		);
	};
}
