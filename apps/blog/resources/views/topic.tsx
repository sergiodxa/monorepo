/**
 * View for a topic page, which every kind's listing and every author's topic share: the
 * title, the Markdown description, the subscribe line naming the topic's three feeds, and an
 * `h-feed` of the posts its query found, each drawn the way its kind's own listing draws it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle } from "remix/component";

import { formatParts, parseDate } from "@sdxc/dates";
import { iife } from "@sdxc/iife";
import { toRemix } from "@sdxc/markdown/remix";
import { mf } from "@sdxc/microformats/ui";
import { isFailure } from "@sdxc/result";
import { bg, border, fg } from "@sdxc/u/color";
import { rounded, transition } from "@sdxc/u/effects";
import { listStyle, raw } from "@sdxc/u/general";
import { gap, grid, gridTemplate, hstack, items } from "@sdxc/u/layout";
import { m, maxIs, mbs, minIs, mis, p, pbe } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { translateY } from "@sdxc/u/transform";
import {
	font,
	leading,
	nowrap,
	overflowWrap,
	tabularNums,
	text,
	textDecoration,
	weight,
} from "@sdxc/u/typography";
import { Badge, Heading, Link, Typeset } from "@sdxc/ui";

import type { BookmarksViewModel } from "~/app/http/view-models/bookmarks";
import type { GlossaryViewModel } from "~/app/http/view-models/glossary";
import type { TopicViewModel } from "~/app/http/view-models/topic";

import { LISTING_ENTRIES, socialCardVersion } from "~/app/services/social-card";
import { ActivityRow } from "~/resources/components/activity-row";
import { LooseSheet, Manual, PaperDocument, Postcard } from "~/resources/components/house/objects";
import { InlinePost } from "~/resources/components/inline-post";
import { entryPrefetch } from "~/resources/components/prefetch-hints";
import { BlogLayout } from "~/resources/layouts/blog";

/**
 * Formats a row's date for compact list display, read on the UTC calendar so the day shown is
 * the same wherever the page renders; an unparseable value yields an empty string.
 */
function formatDate(value: string) {
	let parsed = parseDate(value);
	if (isFailure(parsed)) return "";
	return formatParts(parsed.data, {
		locale: "en",
		timeZone: "UTC",
		month: "short",
		day: "2-digit",
		year: "2-digit",
	})
		.map((part) => part.value)
		.join("");
}

/**
 * The machine-readable instant for `<time datetime>`, which carries the `dt-published` a
 * microformats parser reads; `undefined` for an unparseable value, omitting it.
 */
function isoDate(value: string) {
	let parsed = parseDate(value);
	if (isFailure(parsed)) return undefined;
	return parsed.data.toISOString();
}

/** A bookmark's address made absolute, since one saved without a scheme names a host. */
function absoluteHref(rawHref: string) {
	if (/^https?:\/\//.test(rawHref) || rawHref.startsWith("/")) return rawHref;
	return `https://${rawHref}`;
}

/** A date as the paper objects print it, such as "Dec 1, 2026"; empty when it does not parse. */
function printedDate(value: string) {
	let parsed = parseDate(value);
	if (isFailure(parsed)) return "";
	return formatParts(parsed.data, {
		locale: "en",
		timeZone: "UTC",
		month: "short",
		day: "numeric",
		year: "numeric",
	})
		.map((part) => part.value)
		.join("");
}

/** The slight angle each loose sheet or postcard lies at, so a stack never looks stamped out. */
const TILTS = [-1.2, 0.8, -0.4, 1];

/** A row that spans the listing's whole width, for posts drawn as text rather than as paper. */
const FULL_ROW = raw({ gridColumn: "1 / -1" });

/**
 * A post drawn as the paper its room shelves it on, inside an `h-entry` whose name, summary,
 * permalink and date the object marks up; one among the list's first entries also hints its
 * page for prefetching, as every listing link does.
 */
function PaperEntry(
	handle: Handle<{
		item: Extract<TopicViewModel.Item, { type: "page" } | { type: "activity" }>;
		index: number;
	}>,
) {
	return () => {
		let { index, item } = handle.props;
		let date = item.date ?? "";
		let datetime = isoDate(date);
		let tilt = TILTS[index % TILTS.length] ?? 0;
		let object = iife(() => {
			if (item.type === "page" && item.kind === "tutorial")
				return (
					<Manual
						href={item.href}
						title={item.label}
						summary={item.summary}
						number={index + 1}
						date={printedDate(date)}
						datetime={datetime}
					/>
				);
			if (item.type === "page")
				return (
					<PaperDocument
						href={item.href}
						title={item.label}
						summary={item.summary}
						label="Article"
						date={printedDate(date)}
						datetime={datetime}
					/>
				);
			if (item.kind === "note")
				return (
					<Postcard
						href={item.href}
						text={item.summary ?? item.label}
						date={printedDate(date)}
						datetime={datetime}
						tilt={tilt}
					/>
				);
			return (
				<LooseSheet
					href={item.href}
					title={item.inline?.title ?? item.label}
					summary={item.summary ?? ""}
					date={printedDate(date)}
					datetime={datetime}
					tilt={tilt}
				/>
			);
		});
		return (
			<li mix={[mf("h-entry"), grid()]}>
				{object}
				{entryPrefetch(index, item.href) === "render" && <link rel="prefetch" href={item.href} />}
			</li>
		);
	};
}

/**
 * A bookmark as an `h-entry` whose `u-bookmark-of` is the saved page and whose `p-summary` is
 * its description, ending with its date and an archive-snapshot link. The suffix is a native
 * anchor so the lone glyph renders free of the underline `@sdxc/ui`'s Link applies.
 */
function BookmarkRow(handle: Handle<{ item: BookmarksViewModel.Item }>) {
	return () => {
		let { item } = handle.props;
		return (
			<li
				mix={[
					mf("h-entry"),
					FULL_ROW,
					grid(),
					gridTemplate({ columns: "1fr auto" }),
					gap(3),
					items("baseline"),
					p(4),
					rounded("lg"),
					bg("neutral.tint"),
					border({ width: 1, color: "neutral" }),
				]}
			>
				<div mix={[grid(), gap(1), minIs(0)]}>
					<p mix={[m(0), text("lg"), fg("neutral.emphasis"), overflowWrap("anywhere")]}>
						<Link href={absoluteHref(item.href)} mix={[mf("u-bookmark-of", "p-name")]}>
							{item.label}
						</Link>
						{item.preview && (
							<Badge color="warning" variant="secondary" mix={[mis(2)]}>
								Preview
							</Badge>
						)}
					</p>
					{item.description ? (
						<p mix={[mf("p-summary"), m(0), text("base"), fg("neutral")]}>{item.description}</p>
					) : null}
				</div>
				<div mix={[hstack({ gap: 2, align: "center" }), nowrap()]}>
					<time
						datetime={isoDate(item.date)}
						mix={[mf("dt-published"), text("sm"), fg("neutral.muted"), tabularNums()]}
					>
						{formatDate(item.date)}
					</time>
					{item.suffixHref && item.suffixLabel && (
						<a
							href={absoluteHref(item.suffixHref)}
							aria-label={item.suffixAriaLabel}
							title={item.suffixTitle}
							mix={[text("sm"), leading("none"), fg("neutral.muted"), textDecoration("none")]}
						>
							{item.suffixLabel}
						</a>
					)}
				</div>
			</li>
		);
	};
}

/**
 * A glossary entry's term, linking to its own anchor, with its alias over the card's red rule,
 * then its definition written on the card's blue lines, one rule under each line of text.
 */
function GlossaryTerm(handle: Handle<{ entry: GlossaryViewModel.Entry }>) {
	return () => {
		let { entry } = handle.props;
		return (
			<>
				<dt
					mix={[
						m(0),
						pbe(2),
						font("serif"),
						text("xl"),
						weight("bold"),
						raw({ borderBottom: "1px solid var(--room-margin)" }),
					]}
				>
					<a href={`#${entry.slug}`} mix={[fg("inherit"), textDecoration("none")]}>
						{entry.term}
						{entry.title && (
							<small mix={[mis(2), text("sm"), weight("normal"), fg("var(--room-ink-muted)")]}>
								(aka {entry.title})
							</small>
						)}
					</a>
				</dt>
				<dd
					mix={[
						m(0),
						mbs(2),
						font("serif"),
						text("base"),
						leading("relaxed"),
						raw({
							backgroundImage:
								"repeating-linear-gradient(180deg, transparent 0 calc(1lh - 1px), var(--room-rule) calc(1lh - 1px) 1lh)",
						}),
					]}
				>
					{entry.definition}
				</dd>
			</>
		);
	};
}

/**
 * A glossary entry as an index card with an anchor id: a group inside the page's definition
 * list, or a list item holding its own when it sits among other kinds. The card a link points
 * at is pulled out of the box, lifted and ringed, so a reader arriving by its anchor finds it.
 */
function GlossaryEntry(handle: Handle<{ entry: GlossaryViewModel.Entry; inList?: boolean }>) {
	return () => {
		let { entry, inList } = handle.props;
		let card = [
			p(5),
			rounded("sm"),
			bg("var(--room-paper)"),
			fg("var(--room-ink)"),
			raw({ boxShadow: "var(--room-shadow)", scrollMarginBlock: "2rem" }),
			transition("box-shadow, transform", { duration: 160 }),
			when("&:target", [
				translateY(-1),
				raw({ boxShadow: "var(--room-shadow-lifted), 0 0 0 3px var(--ui-brand-ring)" }),
			]),
		];
		if (inList) {
			return (
				<li id={entry.slug} data-surface="paper" mix={[FULL_ROW, card]}>
					<dl mix={[m(0)]}>
						<GlossaryTerm entry={entry} />
					</dl>
				</li>
			);
		}
		return (
			<div id={entry.slug} data-surface="paper" mix={card}>
				<GlossaryTerm entry={entry} />
			</div>
		);
	};
}

/**
 * One row of a mixed list, picked by the kind of post it shows; a row among the list's first
 * entries prefetches the page it links to, while bookmarks and glossary cards link elsewhere.
 */
function TopicRow(handle: Handle<{ item: TopicViewModel.Item; index: number }>) {
	return () => {
		let { item, index } = handle.props;
		switch (item.type) {
			case "page":
				return <PaperEntry item={item} index={index} />;
			case "bookmark":
				return <BookmarkRow item={item.bookmark} />;
			case "entry":
				return <GlossaryEntry entry={item.entry} inList />;
			case "activity":
				if (item.kind === "note" || item.kind === "til")
					return <PaperEntry item={item} index={index} />;
				return (
					<ActivityRow
						kind={item.kind}
						kindLabel={item.kindLabel}
						href={item.href}
						date={item.date}
						prefetch={entryPrefetch(index, item.href)}
						description={item.description ?? undefined}
						inline={item.inline ? <InlinePost {...item.inline} /> : undefined}
						linkMix={item.inline ? [mf("u-url")] : undefined}
						mix={[mf("h-entry"), FULL_ROW]}
					>
						{item.label}
					</ActivityRow>
				);
		}
	};
}

/**
 * Creates the topic page renderer. The subscribe line sits under the description by the
 * description's own trailing margin, as close as the page's other paragraphs; glossary entries
 * alone render as definition cards, as the glossary always has.
 *
 * @returns A view function that renders from a topic page model.
 */
export function TopicView() {
	return ({ model, assets }: { model: TopicViewModel.Page; assets: DocumentAssets }) => {
		let listing = iife(() => {
			if (model.items.length === 0)
				return <p mix={[m(0), text("base"), fg("neutral")]}>{model.empty}</p>;
			if (model.entries)
				return (
					<dl
						mix={[
							m(0),
							grid(),
							gap(6),
							mbs(2),
							raw({ gridTemplateColumns: "repeat(auto-fill, minmax(min(17rem, 100%), 1fr))" }),
						]}
					>
						{model.items.map((item) =>
							item.type === "entry" ? <GlossaryEntry key={item.key} entry={item.entry} /> : null,
						)}
					</dl>
				);
			return (
				<ol
					mix={[
						m(0),
						p(0),
						listStyle("none"),
						grid(),
						gap(6),
						mbs(2),
						raw({ gridTemplateColumns: "repeat(auto-fill, minmax(min(17rem, 100%), 1fr))" }),
					]}
				>
					{model.items.map((item, index) => (
						<TopicRow key={item.key} item={item} index={index} />
					))}
				</ol>
			);
		});
		return (
			<BlogLayout
				assets={assets}
				title={model.title}
				description={model.summary}
				activePath={model.path}
				card={{
					path: model.path,
					version: socialCardVersion(
						model.title,
						model.summary,
						...model.items.slice(0, LISTING_ENTRIES).map((item) => item.key),
					),
				}}
			>
				<main mix={[mf("h-feed"), grid(), gap(4)]}>
					<Heading level={1} mix={[mf("p-name"), text("3xl")]}>
						{model.title}
					</Heading>
					<div mix={[grid()]}>
						{model.description ? (
							<Typeset preset="reading" mix={[maxIs("52ch"), fg("neutral")]}>
								{toRemix(model.description)}
							</Typeset>
						) : null}
						<p mix={[m(0), text("lg"), fg("neutral")]}>
							Subscribe to {model.subscribeTo} using <Link href={model.feeds.rss}>RSS</Link>,{" "}
							<Link href={model.feeds.atom}>Atom</Link>, or{" "}
							<Link href={model.feeds.json}>JSON Feed</Link>.
						</p>
					</div>
					{listing}
				</main>
			</BlogLayout>
		);
	};
}
