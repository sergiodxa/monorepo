/**
 * A book's landing, set as a printed page from `@sdxc/ui` landing patterns: the flat cover
 * beside the promise, the free chapter, the full contents, the flow the book teaches played
 * step by step, its code, the author, both packages at live prices, the questions, a last page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { ChevronDownIcon, KeyRoundIcon, MonitorIcon, ServerIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { combine, raw } from "@sdxc/u/general";
import { grid, hstack, vstack } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { m, p } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { text, weight } from "@sdxc/u/typography";
import { Accordion, Badge, Link, LinkButton } from "@sdxc/ui";
import {
	AuthorBand,
	CheckList,
	CheckRow,
	ClosingCta,
	CodeStage,
	Curriculum,
	FaqBand,
	FeatureBand,
	LandingHeader,
	LandingHero,
	LandingSection,
	PricingBand,
	SequenceDiagram,
} from "@sdxc/ui/landing";
import { landingCtaChrome } from "@sdxc/ui/styles";

import type { Book } from "~/config/books";
import type { Product } from "~/config/products";
import type { BookCopy } from "~/resources/content/books";

import SamplePage from "~/resources/views/book/sample-page";
import EmailForm from "~/resources/views/site/email-form";

/** Name of the container the contents band's two columns query. */
const CONTENTS_CONTAINER = "book-contents";

/** The glyph over each party of the flow, in the order the copy names them. */
const ACTOR_ICONS = [
	<MonitorIcon size={14} aria-hidden="true" />,
	<ServerIcon size={14} aria-hidden="true" />,
	<KeyRoundIcon size={14} aria-hidden="true" />,
];

/** One package's price as the page shows it, already formatted as currency. */
export interface PriceView {
	/** The list price. */
	price: string;
	/** The discounted price, when a launch campaign applies to this package. */
	discounted?: string;
}

export namespace BookLanding {
	/** The URLs the page links to, so the view never builds a path itself. */
	export interface Links {
		/** Where the sample form posts, when the book has a free chapter. */
		sample?: string;
		/** The upgrade page, when the book has an upgrade path. */
		upgrade?: string;
		/** The checkout URL for each package the book sells. */
		checkout: Partial<Record<Product, string>>;
	}

	export interface Props {
		book: Book;
		copy: BookCopy;
		/** Each package's formatted price. */
		prices: Partial<Record<Product, PriceView>>;
		/** The lowest price a reader can pay today, quoted on the hero's buy button. */
		from: string;
		links: Links;
	}
}

/** The price a reader pays: the struck list price beside the campaign's when one applies. */
function Price(handle: Handle<{ price: PriceView }>) {
	return () => {
		let { price } = handle.props;
		if (!price.discounted) return <>{price.price}</>;
		return (
			<span>
				<s mix={[fg("neutral.muted"), raw({ fontSize: "0.6em", marginInlineEnd: "0.25em" })]}>
					{price.price}
				</s>{" "}
				{price.discounted}
			</span>
		);
	};
}

/** The buy button and the underlined way into the free chapter, shared by hero and last page. */
function Actions(handle: Handle<{ from: string; sample: boolean }>) {
	return () => (
		<>
			<LinkButton href="#pricing" color="brand" mix={[landingCtaChrome()]}>
				Buy the book — from {handle.props.from}
			</LinkButton>
			{handle.props.sample && (
				<Link href="#sample" color="neutral" mix={[weight("medium")]}>
					Read a chapter free
				</Link>
			)}
		</>
	);
}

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

/** The free chapter: the offer and its email form beside the chapter's first page. */
function Sample(handle: Handle<{ copy: BookCopy; action: string }>) {
	return () => {
		let { action, copy } = handle.props;
		return (
			<FeatureBand id="sample" layout="split" ruled>
				<FeatureBand.Copy>
					<LandingHeader>
						<LandingHeader.Eyebrow>Free chapter</LandingHeader.Eyebrow>
						<LandingHeader.Title>{copy.sample.title}</LandingHeader.Title>
						{copy.sample.description ? (
							<LandingHeader.Description>{copy.sample.description}</LandingHeader.Description>
						) : null}
					</LandingHeader>
					<EmailForm
						action={action}
						submitLabel="Read the chapter"
						note="No spam. Unsubscribe anytime."
					/>
				</FeatureBand.Copy>
				<FeatureBand.Media>
					<SamplePage page={copy.sample.page} />
				</FeatureBand.Media>
			</FeatureBand>
		);
	};
}

/**
 * The book's table of contents, its header held at the start column beside the parts.
 * Every entry opens on what it covers, and the free chapter's entries carry a badge, so a
 * reader sees how much of the book an email unlocks.
 */
function Contents(handle: Handle<{ copy: BookCopy }>) {
	return () => {
		let { contents } = handle.props.copy;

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
							<LandingHeader.Title>{contents.title}</LandingHeader.Title>
							{contents.description ? (
								<LandingHeader.Description>{contents.description}</LandingHeader.Description>
							) : null}
						</LandingHeader>
						<Curriculum layout="stack">
							<Curriculum.Parts>
								{contents.parts.map((part) => (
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

/**
 * The flow the book teaches, played as one sign-in message by message between the browser,
 * the app and the server, with the chapter's own code lines, beside what the flow guarantees.
 */
function Flow(handle: Handle<{ copy: BookCopy }>) {
	return () => {
		let { diagram, ...flow } = handle.props.copy.flow;
		return (
			<FeatureBand id="flow" layout="split" lean="media" ruled>
				<FeatureBand.Copy>
					<LandingHeader>
						<LandingHeader.Eyebrow>How it works</LandingHeader.Eyebrow>
						<LandingHeader.Title>{flow.title}</LandingHeader.Title>
						{flow.description ? (
							<LandingHeader.Description>{flow.description}</LandingHeader.Description>
						) : null}
					</LandingHeader>
					<ul>
						{flow.guarantees.map((line) => (
							<li>{line}</li>
						))}
					</ul>
				</FeatureBand.Copy>
				<FeatureBand.Media>
					<SequenceDiagram
						aria-label={diagram.label}
						pauseLabel="Pause the sign-in"
						actors={diagram.actors.map((name, index) => ({ name, icon: ACTOR_ICONS[index] }))}
						messages={diagram.messages}
					>
						<SequenceDiagram.Outcome>{diagram.outcome}</SequenceDiagram.Outcome>
						<SequenceDiagram.Footnote>{diagram.footnote}</SequenceDiagram.Footnote>
					</SequenceDiagram>
				</FeatureBand.Media>
			</FeatureBand>
		);
	};
}

/** What the book holds, as claims beside the chapter's own code in tabs. */
function Inside(handle: Handle<{ copy: BookCopy; pages: number }>) {
	return () => {
		let { inside } = handle.props.copy;
		return (
			<FeatureBand id="inside" layout="split" lean="media" ruled>
				<FeatureBand.Copy>
					<LandingHeader>
						<LandingHeader.Eyebrow>What’s inside</LandingHeader.Eyebrow>
						<LandingHeader.Title>{inside.title(handle.props.pages)}</LandingHeader.Title>
						{inside.description ? (
							<LandingHeader.Description>{inside.description}</LandingHeader.Description>
						) : null}
					</LandingHeader>
					<dl mix={[m(0), vstack({ gap: 4, align: "stretch" })]}>
						{inside.claims.map((claim) => (
							<div mix={[vstack({ gap: 1, align: "stretch" })]}>
								<dt mix={[weight("semibold"), fg("neutral.emphasis")]}>{claim.title}</dt>
								<dd mix={[m(0), fg("neutral")]}>{claim.body}</dd>
							</div>
						))}
					</dl>
				</FeatureBand.Copy>
				<FeatureBand.Media>
					<CodeStage variant="code" name="book-inside-code">
						<CodeStage.Header>
							<CodeStage.Tabs>
								{inside.samples.map((sample, index) => (
									<CodeStage.Tab value={String(index)} defaultChecked={index === 0}>
										{sample.label}
									</CodeStage.Tab>
								))}
							</CodeStage.Tabs>
						</CodeStage.Header>
						<CodeStage.Panels>
							{inside.samples.map((sample, index) => (
								<CodeStage.Panel value={String(index)} language={sample.language}>
									{sample.code}
								</CodeStage.Panel>
							))}
						</CodeStage.Panels>
					</CodeStage>
				</FeatureBand.Media>
			</FeatureBand>
		);
	};
}

/**
 * The author band, with the portrait in its own colours, set whole at the foot of its plate
 * so a square picture fills the band's 3:4 frame uncropped.
 */
function Author(handle: Handle<{ copy: BookCopy }>) {
	return () => {
		let { author } = handle.props.copy;
		return (
			<AuthorBand id="author" ruled>
				<AuthorBand.Portrait>
					<img
						src={author.photo}
						alt={`Portrait of ${author.name}`}
						mix={[
							raw({
								display: "block",
								inlineSize: "100%",
								blockSize: "100%",
								objectFit: "contain",
								objectPosition: "50% 100%",
								paddingBlockStart: "12%",
								backgroundColor: "var(--ui-neutral-bg-tint-hover)",
							}),
						]}
					/>
				</AuthorBand.Portrait>
				<AuthorBand.Copy>
					<LandingHeader>
						<LandingHeader.Eyebrow>About the author</LandingHeader.Eyebrow>
						<LandingHeader.Title>{author.title}</LandingHeader.Title>
						<LandingHeader.Description>{author.bio}</LandingHeader.Description>
					</LandingHeader>
					<ul
						mix={[
							m(0),
							p(0),
							raw({
								listStyle: "none",
								borderBlockStart: "1px solid var(--ui-landing-hairline)",
							}),
							when(
								"& > li",
								raw({
									paddingBlock: "0.75rem",
									borderBlockEnd: "1px solid var(--ui-landing-hairline)",
								}),
							),
							fg("neutral"),
						]}
					>
						{author.credentials.map((line) => (
							<li>{line}</li>
						))}
					</ul>
					<AuthorBand.Byline>
						<AuthorBand.Name>{author.name}</AuthorBand.Name>
						<AuthorBand.JobTitle>{author.jobTitle}</AuthorBand.JobTitle>
						<AuthorBand.Social>
							{author.links.map((link) => (
								<AuthorBand.SocialLink href={link.href} aria-label={link.label} title={link.label}>
									{link.icon}
								</AuthorBand.SocialLink>
							))}
						</AuthorBand.Social>
					</AuthorBand.Byline>
				</AuthorBand.Copy>
			</AuthorBand>
		);
	};
}

/** Both packages at their live prices, the flagship first and in ink, then the upgrade path. */
function Pricing(handle: Handle<BookLanding.Props>) {
	return () => {
		let { book, copy, links, prices } = handle.props;
		let [flagship] = book.packages;

		return (
			<PricingBand id="pricing" ruled columns={2}>
				<LandingHeader>
					<LandingHeader.Eyebrow>Pricing</LandingHeader.Eyebrow>
					<LandingHeader.Title>{copy.pricing.title}</LandingHeader.Title>
					<LandingHeader.Description>
						{copy.pricing.description}
						{links.upgrade && (
							<>
								{" "}
								{copy.upgrade.title}{" "}
								<Link href={links.upgrade} color="neutral">
									{copy.upgrade.description}
								</Link>
							</>
						)}
					</LandingHeader.Description>
				</LandingHeader>
				<PricingBand.Plans>
					{book.packages.map((product) => {
						let pkg = copy.packages[product];
						let price = prices[product];
						let href = links.checkout[product];
						if (!pkg || !price || !href) return null;
						let featured = product === flagship;

						return (
							<PricingBand.Plan featured={featured}>
								<PricingBand.PlanHeader>
									<PricingBand.Name>{pkg.name}</PricingBand.Name>
									{price.discounted ? <Badge color="brand">Launch price</Badge> : null}
								</PricingBand.PlanHeader>
								<PricingBand.Price>
									<Price price={price} />
									<PricingBand.Period>one-time</PricingBand.Period>
								</PricingBand.Price>
								<PricingBand.Description>{pkg.description}</PricingBand.Description>
								<CheckList>
									{pkg.features.map((feature) => (
										<CheckRow>{feature}</CheckRow>
									))}
								</CheckList>
								<PricingBand.Action>
									<div mix={[grid()]}>
										<LinkButton
											href={href}
											color={featured ? "brand" : "neutral"}
											variant={featured ? undefined : "surface"}
											mix={[landingCtaChrome()]}
										>
											{pkg.action}
										</LinkButton>
									</div>
								</PricingBand.Action>
							</PricingBand.Plan>
						);
					})}
				</PricingBand.Plans>
			</PricingBand>
		);
	};
}

/** The questions, split into two exclusive accordions that sit side by side on a wide page. */
function Questions(handle: Handle<{ copy: BookCopy }>) {
	return () => {
		let { faq } = handle.props.copy;
		let half = Math.ceil(faq.length / 2);
		let columns = [faq.slice(0, half), faq.slice(half)];

		return (
			<FaqBand id="faq" ruled columns={2}>
				<LandingHeader>
					<LandingHeader.Eyebrow>Questions</LandingHeader.Eyebrow>
					<LandingHeader.Title>What readers ask first</LandingHeader.Title>
				</LandingHeader>
				<FaqBand.Questions>
					{columns.map((column) => (
						<Accordion>
							{column.map(([question, answer]) => (
								<Accordion.Item name="book-faq">
									<Accordion.Trigger>
										{question}
										<ChevronDownIcon data-slot="icon" aria-hidden="true" />
									</Accordion.Trigger>
									<Accordion.Content>
										<p>{answer}</p>
									</Accordion.Content>
								</Accordion.Item>
							))}
						</Accordion>
					))}
				</FaqBand.Questions>
			</FaqBand>
		);
	};
}

/**
 * Renders the landing's `<main>`. The hero carries the only `h1`; every band titles at
 * `h2` and its cards at `h3`, so the outline follows the bands in order.
 *
 * @param handle Runtime handle carrying the book, its copy, prices and links.
 * @returns The render function producing the page's main content.
 */
export default function BookLanding(handle: Handle<BookLanding.Props>) {
	return () => {
		let { book, copy, from, links } = handle.props;
		let Cover = copy.Cover;
		let hasSample = Boolean(links.sample);
		let note: RemixNode = `${book.pages} pages · PDF and EPUB · one payment, yours to keep`;

		return (
			<main>
				<LandingHero layout="split" id="top" tone="plain" entrance>
					<LandingHero.Header>
						<LandingHeader.Eyebrow variant="mono">{copy.hero.eyebrow}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{copy.hero.title}</LandingHeader.Title>
						{copy.hero.description ? (
							<LandingHeader.Description>{copy.hero.description}</LandingHeader.Description>
						) : null}
						<LandingHeader.Actions>
							<Actions from={from} sample={hasSample} />
						</LandingHeader.Actions>
						<LandingHeader.Note>{note}</LandingHeader.Note>
						{copy.quote ? (
							<LandingHeader.Proof>
								<QuoteLine quote={copy.quote} />
							</LandingHeader.Proof>
						) : null}
					</LandingHero.Header>
					<LandingHero.Media>
						<Cover />
					</LandingHero.Media>
				</LandingHero>
				{links.sample && <Sample copy={copy} action={links.sample} />}
				<Contents copy={copy} />
				<Flow copy={copy} />
				<Inside copy={copy} pages={book.pages} />
				<Author copy={copy} />
				<Pricing {...handle.props} />
				<Questions copy={copy} />
				<ClosingCta tone="plain" ruled>
					<LandingHeader layout="center">
						<LandingHeader.Eyebrow>The last page</LandingHeader.Eyebrow>
						<LandingHeader.Title>{copy.closing.title}</LandingHeader.Title>
						<LandingHeader.Description>{copy.closing.description}</LandingHeader.Description>
						<LandingHeader.Actions>
							<Actions from={from} sample={hasSample} />
						</LandingHeader.Actions>
					</LandingHeader>
				</ClosingCta>
			</main>
		);
	};
}
