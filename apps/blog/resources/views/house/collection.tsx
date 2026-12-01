/**
 * A collection topic's page in the room it belongs to: a notebook opened as a school folder
 * with its separators, a story as a book with its table of contents, a project as a blueprint
 * with its revisions, a series as numbered parts. The topic's feeds stay linked as on any
 * topic page, and every post keeps its one canonical URL.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle, RemixNode } from "remix/component";

import { toRemix } from "@sdxc/markdown/remix";
import { fg } from "@sdxc/u/color";
import { listStyle, raw } from "@sdxc/u/general";
import { gap, grid, hstack, vstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { m, maxIs, p, pbe, pbs } from "@sdxc/u/size";
import {
	font,
	leading,
	lineClamp,
	text,
	textDecoration,
	textTransform,
	tracking,
	weight,
} from "@sdxc/u/typography";
import { Badge, Link, LinkButton, Typeset } from "@sdxc/ui";
import { landingContainer } from "@sdxc/ui/styles";

import type { TopicViewModel } from "~/app/http/view-models/topic";
import type { CollectionPage } from "~/app/services/collections";
import type { House } from "~/app/services/house";

import { notebookSections } from "~/app/models/notebooks";
import { storyGenres } from "~/app/models/stories";
import { ROOMS } from "~/config/rooms";
import { BlueprintSheet, BookFace, ShelfLabel } from "~/resources/components/house/objects";
import { BlogLayout } from "~/resources/layouts/blog";
import { PostObject, shortDate } from "~/resources/views/house/room";

/** Type contracts of the collection page. */
export namespace CollectionView {
	/** The collection read beside the plain topic page it builds on. */
	export interface Model extends CollectionPage {
		page: TopicViewModel.Page;
	}
}

/**
 * Renders a collection in its room: the room's palette, a way back to the room, the
 * collection's own header, its body by type, and its feeds.
 */
export function CollectionView() {
	return ({ model, assets }: { model: CollectionView.Model; assets: DocumentAssets }) => {
		let room = ROOMS[model.collection.room];
		return (
			<BlogLayout
				assets={assets}
				title={model.page.title}
				description={model.page.summary}
				activePath={model.page.path}
				room={room.slug}
				wide
			>
				<main mix={[raw({ background: "var(--room-floor)" })]}>
					<div mix={[landingContainer(), vstack({ gap: 10 }), pbs(4), pbe(12)]}>
						<p mix={[m(0), font("sans"), text("sm"), fg("neutral.muted")]}>
							<a href={`/${room.slug}`} mix={[fg("neutral.muted")]}>
								{room.name}
							</a>{" "}
							› {collectionNoun(model.collection.type)}
						</p>
						<CollectionBody model={model} />
						<Feeds page={model.page} />
					</div>
				</main>
			</BlogLayout>
		);
	};
}

/** What a collection is called in its room's words. */
function collectionNoun(type: House.Collection["type"]): string {
	if (type === "notebook") return "Folder";
	if (type === "story") return "Book";
	if (type === "project") return "Blueprint";
	return "Series";
}

/** Picks the body for the collection's type. */
function CollectionBody(handle: Handle<{ model: CollectionView.Model }>) {
	return () => {
		let { model } = handle.props;
		let { collection } = model;
		if (collection.type === "notebook")
			return <NotebookBody model={model} collection={collection} />;
		if (collection.type === "story") return <StoryBody model={model} collection={collection} />;
		if (collection.type === "project") return <ProjectBody model={model} collection={collection} />;
		return <SeriesBody model={model} />;
	};
}

/** The collection's title and Markdown description, as every type heads its page. */
function Heading(handle: Handle<{ page: TopicViewModel.Page; eyebrow?: RemixNode }>) {
	return () => {
		let { eyebrow, page } = handle.props;
		return (
			<header mix={[vstack({ gap: 3 }), maxIs("46rem")]}>
				{eyebrow}
				<h1 mix={[m(0), font("serif"), text("5xl"), leading("tight"), weight("semibold")]}>
					{page.title}
				</h1>
				{page.description && (
					<Typeset preset="reading" mix={[text("lg")]}>
						{toRemix(page.description)}
					</Typeset>
				)}
			</header>
		);
	};
}

/**
 * A notebook opened like a school folder: its color along the edge, one separator per
 * section in the order the notebook lists them, each holding its sheets, and the sheets no
 * separator claims at the back.
 */
function NotebookBody(
	handle: Handle<{
		model: CollectionView.Model;
		collection: Extract<House.Collection, { type: "notebook" }>;
	}>,
) {
	return () => {
		let { collection, model } = handle.props;
		let sections = notebookSections(collection.topic.meta.sections);
		let named = new Set(sections);
		let loose = model.members.filter((post) => !post.section || !named.has(post.section));
		let groups = [
			...sections.map((section) => ({
				section,
				posts: model.members.filter((post) => post.section === section),
			})),
			{ section: sections.length > 0 ? "Loose sheets" : "Sheets", posts: loose },
		].filter((group) => group.posts.length > 0);
		return (
			<div
				mix={[
					vstack({ gap: 10 }),
					p(8),
					raw({
						borderInlineStart: `0.9rem solid var(--folder-${collection.topic.meta.color})`,
						borderRadius: "0.5rem",
						background: "color-mix(in oklch, var(--room-paper) 6%, transparent)",
					}),
				]}
			>
				<Heading
					page={model.page}
					eyebrow={
						collection.topic.meta.subject ? (
							<span mix={[font("hand"), text("2xl"), fg("neutral.muted")]}>
								{collection.topic.meta.subject}
							</span>
						) : undefined
					}
				/>
				{groups.length === 0 && (
					<p mix={[m(0), font("hand"), text("xl")]}>This folder is still empty.</p>
				)}
				{groups.map((group, index) => (
					<section
						key={group.section}
						aria-labelledby={`section-${String(index)}`}
						mix={[vstack({ gap: 4 })]}
					>
						<h2
							id={`section-${String(index)}`}
							mix={[
								m(0),
								p(2),
								font("hand"),
								text("xl"),
								raw({
									justifySelf: "start",
									alignSelf: "start",
									paddingInline: "1rem",
									color: "var(--room-ink)",
									background: `color-mix(in oklch, var(--folder-${collection.topic.meta.color}), white 55%)`,
									borderRadius: "0.5rem 0.5rem 0 0",
								}),
							]}
						>
							{group.section}
						</h2>
						<div
							mix={[
								grid(),
								gap(6),
								raw({ gridTemplateColumns: "repeat(auto-fill, minmax(min(17rem, 100%), 1fr))" }),
							]}
						>
							{group.posts.map((post, at) => (
								<PostObject key={post.id} post={post} index={at} />
							))}
						</div>
					</section>
				))}
			</div>
		);
	};
}

/**
 * A story as a book: the cover beside the synopsis, its genres, fandom and status, a way to
 * start at chapter one, and the table of contents in narrative order.
 */
function StoryBody(
	handle: Handle<{
		model: CollectionView.Model;
		collection: Extract<House.Collection, { type: "story" }>;
	}>,
) {
	return () => {
		let { collection, model } = handle.props;
		let { meta } = collection.topic;
		let genres = storyGenres(meta.genres);
		let first = model.contents[0];
		return (
			<div mix={[vstack({ gap: 10 })]}>
				<div
					mix={[
						grid(),
						gap(10),
						media(
							"(min-width: 48rem)",
							raw({
								gridTemplateColumns: "minmax(10rem, 16rem) minmax(0, 1fr)",
								alignItems: "start",
							}),
						),
					]}
				>
					<BookFace
						href={first?.href ?? model.page.path}
						title={collection.topic.title}
						cover={meta.cover}
						byline={meta.fandom}
						caption={`${String(model.contents.length)} chapters · ${meta.status}`}
					/>
					<div mix={[vstack({ gap: 5 })]}>
						<Heading page={model.page} />
						{meta.synopsis.trim() !== "" && (
							<div mix={[vstack({ gap: 3 }), maxIs("42rem")]}>
								{meta.synopsis
									.split(/\n{2,}/)
									.map((paragraph) => paragraph.trim())
									.filter(Boolean)
									.map((paragraph) => (
										<p key={paragraph} mix={[m(0), font("serif"), text("lg"), leading("relaxed")]}>
											{paragraph}
										</p>
									))}
							</div>
						)}
						<div mix={[hstack({ gap: 2 }), raw({ flexWrap: "wrap" })]}>
							{meta.fandom && <Badge variant="secondary">{meta.fandom}</Badge>}
							{genres.map((genre) => (
								<Badge key={genre} variant="secondary">
									{genre}
								</Badge>
							))}
							<Badge color={meta.status === "complete" ? "success" : "brand"} variant="secondary">
								{meta.status}
							</Badge>
						</div>
						{first && (
							<div>
								<LinkButton href={first.href}>Start reading</LinkButton>
							</div>
						)}
					</div>
				</div>
				<section aria-labelledby="contents" mix={[vstack({ gap: 4 }), maxIs("46rem")]}>
					<ShelfLabel id="contents">Contents</ShelfLabel>
					{model.contents.length === 0 ? (
						<p mix={[m(0), font("serif"), fg("neutral.muted")]}>No chapters published yet.</p>
					) : (
						<ol mix={[m(0), p(0), listStyle("none"), grid(), gap(2)]}>
							{model.contents.map((chapter) => (
								<li
									key={chapter.href}
									mix={[
										grid(),
										gap(3),
										raw({
											gridTemplateColumns: "3rem minmax(0, 1fr) auto",
											alignItems: "baseline",
											paddingBlock: "0.5rem",
											borderBottom: "1px dotted color-mix(in oklch, currentColor 30%, transparent)",
										}),
									]}
								>
									<span
										mix={[
											font("serif"),
											fg("neutral.muted"),
											raw({ fontVariantNumeric: "oldstyle-nums" }),
										]}
									>
										{chapter.number}
									</span>
									<a href={chapter.href} mix={[font("serif"), text("lg"), fg("neutral.emphasis")]}>
										{chapter.title}
									</a>
									<time
										dateTime={new Date(chapter.timestamp).toISOString()}
										mix={[font("sans"), text("xs"), fg("neutral.muted")]}
									>
										{shortDate(chapter.timestamp)}
									</time>
								</li>
							))}
						</ol>
					)}
				</section>
			</div>
		);
	};
}

/**
 * A project as its blueprint pinned up with links to its repository and site, then its
 * revisions (releases) and everything else written about it.
 */
function ProjectBody(
	handle: Handle<{
		model: CollectionView.Model;
		collection: Extract<House.Collection, { type: "project" }>;
	}>,
) {
	return () => {
		let { collection, model } = handle.props;
		let { meta } = collection.topic;
		let releases = model.members.filter((post) => post.kind === "release");
		let writing = model.members.filter((post) => post.kind !== "release");
		return (
			<div mix={[vstack({ gap: 10 })]}>
				<Heading page={model.page} />
				<div mix={[hstack({ gap: 4 }), raw({ flexWrap: "wrap" }), font("sans"), text("sm")]}>
					{meta.repository && <Link href={meta.repository}>Repository</Link>}
					{meta.website && <Link href={meta.website}>Website</Link>}
				</div>
				<div mix={[maxIs("40rem")]}>
					<BlueprintSheet
						href={model.page.path}
						title={collection.topic.title}
						description={model.page.summary}
						kind={meta.kind}
						status={meta.status}
						revisions={releases.length}
					/>
				</div>
				{writing.length > 0 && (
					<section aria-labelledby="writing" mix={[vstack({ gap: 4 })]}>
						<ShelfLabel id="writing">Notes and writing</ShelfLabel>
						<div
							mix={[
								grid(),
								gap(6),
								raw({ gridTemplateColumns: "repeat(auto-fill, minmax(min(17rem, 100%), 1fr))" }),
							]}
						>
							{writing.map((post, index) => (
								<PostObject key={post.id} post={post} index={index} />
							))}
						</div>
					</section>
				)}
				{releases.length > 0 && (
					<section aria-labelledby="revisions" mix={[vstack({ gap: 4 })]}>
						<ShelfLabel id="revisions">Revisions</ShelfLabel>
						<ol mix={[m(0), p(0), listStyle("none"), grid(), gap(2), font("mono"), text("sm")]}>
							{releases.map((post) => (
								<li key={post.id} mix={[hstack({ gap: 4, align: "baseline" })]}>
									<span mix={[fg("neutral.muted"), raw({ minWidth: "7rem" })]}>
										{shortDate(post.timestamp)}
									</span>
									<a href={post.href} mix={[fg("neutral.emphasis")]}>
										{post.title}
									</a>
								</li>
							))}
						</ol>
					</section>
				)}
			</div>
		);
	};
}

/** A series as its parts in reading order, each numbered, titled and summarized. */
function SeriesBody(handle: Handle<{ model: CollectionView.Model }>) {
	return () => {
		let { model } = handle.props;
		return (
			<div mix={[vstack({ gap: 8 })]}>
				<Heading page={model.page} />
				<ol mix={[m(0), p(0), listStyle("none"), grid(), gap(5), maxIs("46rem")]}>
					{model.members.map((post, index) => (
						<li
							key={post.id}
							mix={[grid(), gap(4), raw({ gridTemplateColumns: "4rem minmax(0, 1fr)" })]}
						>
							<span
								mix={[
									font("sans"),
									text("xs"),
									textTransform("uppercase"),
									tracking("widest"),
									fg("neutral.muted"),
									raw({ paddingTop: "0.4rem" }),
								]}
							>
								Part {String(index + 1)}
							</span>
							<a
								href={post.href}
								mix={[vstack({ gap: 1 }), textDecoration("none"), fg("neutral.emphasis")]}
							>
								<span mix={[font("serif"), text("xl"), weight("semibold")]}>{post.title}</span>
								<span mix={[font("serif"), text("sm"), lineClamp(2), fg("neutral.muted")]}>
									{post.summary}
								</span>
							</a>
						</li>
					))}
				</ol>
			</div>
		);
	};
}

/** The collection's feeds, which follow its query exactly like any topic's. */
function Feeds(handle: Handle<{ page: TopicViewModel.Page }>) {
	return () => {
		let { feeds } = handle.props.page;
		return (
			<p mix={[m(0), font("sans"), text("sm"), fg("neutral.muted")]}>
				Follow this collection with <Link href={feeds.rss}>RSS</Link>,{" "}
				<Link href={feeds.atom}>Atom</Link>, or <Link href={feeds.json}>JSON Feed</Link>.
			</p>
		);
	};
}
