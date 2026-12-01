/**
 * A room of the house: its sign, then its shelves of objects — documents on the Study's desk,
 * blueprints in the Workshop, folders in the Schoolroom, books in the Library, cases in the
 * Screening Room, discs in the Music Room. Every object is a link to real content, and each
 * shelf appears only when it holds something.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle, RemixNode } from "remix/component";

import { formatDate } from "@sdxc/dates";
import { fg } from "@sdxc/u/color";
import { transition } from "@sdxc/u/effects";
import { listStyle, raw } from "@sdxc/u/general";
import { absolute, gap, grid, hstack, relative, vstack } from "@sdxc/u/layout";
import { m, maxIs, p, pbe, pbs, pi } from "@sdxc/u/size";
import { has } from "@sdxc/u/state";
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
import { Link } from "@sdxc/ui";
import { landingContainer } from "@sdxc/ui/styles";

import type { House } from "~/app/services/house";
import type { Shelves } from "~/app/services/shelves";
import type { RoomDefinition } from "~/config/rooms";

import { notebookSections } from "~/app/models/notebooks";
import { storyGenres } from "~/app/models/stories";
import { kindLabel } from "~/app/services/house";
import {
	ArchiveBox,
	BlueprintSheet,
	BookFace,
	IndexCard,
	JewelCase,
	LooseSheet,
	Manual,
	MediaCase,
	PaperDocument,
	Postcard,
	SchoolFolder,
	ShelfLabel,
} from "~/resources/components/house/objects";
import { BlogLayout } from "~/resources/layouts/blog";
import routes from "~/routes/web";

/** Type contracts of the room page. */
export namespace RoomView {
	/** Everything one room shows, read from the house by the rooms controller. */
	export interface Model {
		room: RoomDefinition;
		/** The posts the room shows, newest first. */
		posts: Array<House.Post>;
		/** The collections the room shelves, by title. */
		collections: Array<House.Collection>;
		shelves: Shelves;
	}
}

/**
 * The page of one room: its sign over the room's floor, then the shelves its view composes.
 * The room's scope re-themes the page, so every component on it wears the room's palette.
 */
export function RoomView() {
	return ({ model, assets }: { model: RoomView.Model; assets: DocumentAssets }) => (
		<BlogLayout
			assets={assets}
			title={model.room.name}
			description={model.room.purpose}
			activePath={`/${model.room.slug}`}
			room={model.room.slug}
			wide
		>
			<main mix={[relative()]}>
				<div mix={[landingContainer(), vstack({ gap: 12 }), pbs(4), pbe(12)]}>
					<RoomSign room={model.room} />
					<RoomBody model={model} />
				</div>
			</main>
		</BlogLayout>
	);
}

/** The room's sign: its name set large, what it holds underneath, the way a door is lettered. */
export function RoomSign(handle: Handle<{ room: Pick<RoomDefinition, "name" | "purpose"> }>) {
	return () => (
		<header mix={[vstack({ gap: 3 }), maxIs("48rem")]}>
			<p
				mix={[
					m(0),
					font("sans"),
					text("xs"),
					textTransform("uppercase"),
					tracking("widest"),
					fg("neutral.muted"),
				]}
			>
				A room in the house
			</p>
			<h1 mix={[m(0), font("serif"), text("6xl"), leading("none"), weight("semibold")]}>
				{handle.props.room.name}
			</h1>
			<p mix={[m(0), font("serif"), text("xl"), fg("neutral.muted")]}>
				{handle.props.room.purpose}
			</p>
		</header>
	);
}

/** Picks the room's own composition; a room without one shows its posts as objects. */
function RoomBody(handle: Handle<{ model: RoomView.Model }>) {
	return () => {
		let { model } = handle.props;
		switch (model.room.slug) {
			case "study":
				return <StudyRoom model={model} />;
			case "workshop":
				return <WorkshopRoom model={model} />;
			case "schoolroom":
				return <Schoolroom model={model} />;
			case "library":
				return <LibraryRoom model={model} />;
			case "screening-room":
				return <ScreeningRoom model={model} />;
			case "music-room":
				return <MusicRoom model={model} />;
			case "attic":
				return <AtticRoom model={model} />;
			default:
				return <PostsRoom model={model} />;
		}
	};
}

/** The posts of some kinds, newest first, at most `limit`. */
function ofKinds(
	posts: ReadonlyArray<House.Post>,
	kinds: ReadonlyArray<House.Post["kind"]>,
	limit = Number.POSITIVE_INFINITY,
): Array<House.Post> {
	return posts.filter((post) => kinds.includes(post.kind)).slice(0, limit);
}

/** A post's date as rooms print it, such as "Nov 30, 2026". */
export function shortDate(timestamp: number): string {
	return formatDate(new Date(timestamp), { locale: "en", timeZone: "UTC", dateStyle: "medium" });
}

/** A shelf: its label, its objects in a responsive grid, and an optional link to all of them. */
function Shelf(
	handle: Handle<{
		id: string;
		label: string;
		/** The narrowest an object on the shelf gets before the shelf wraps. */
		min?: string;
		more?: { href: string; label: string };
		children: RemixNode;
	}>,
) {
	return () => {
		let { children, id, label, min = "16rem", more } = handle.props;
		return (
			<section aria-labelledby={id} mix={[vstack({ gap: 4 })]}>
				<ShelfLabel id={id}>{label}</ShelfLabel>
				<div
					mix={[
						grid(),
						gap(6),
						raw({ gridTemplateColumns: `repeat(auto-fill, minmax(min(${min}, 100%), 1fr))` }),
					]}
				>
					{children}
				</div>
				{more && (
					<Link href={more.href} mix={[font("sans"), text("sm"), raw({ justifySelf: "start" })]}>
						{more.label} →
					</Link>
				)}
			</section>
		);
	};
}

/** One post drawn as its kind's object, for rooms that mix kinds on one shelf. */
export function PostObject(handle: Handle<{ post: House.Post; index?: number }>) {
	return () => {
		let { index = 0, post } = handle.props;
		let date = shortDate(post.timestamp);
		let tilt = [-1.2, 0.8, -0.4, 1][index % 4] ?? 0;
		switch (post.kind) {
			case "tutorial":
				return (
					<Manual href={post.href} title={post.title} summary={post.summary} number={index + 1} />
				);
			case "note":
				return <Postcard href={post.href} text={post.summary} date={date} tilt={tilt} />;
			case "til":
				return (
					<LooseSheet
						href={post.href}
						title={post.title}
						summary={post.summary}
						date={date}
						tilt={tilt}
					/>
				);
			case "glossary":
				return <IndexCard href={post.href} term={post.title} definition={post.summary} />;
			default:
				return (
					<PaperDocument
						href={post.href}
						external={post.external}
						title={post.title}
						summary={post.summary}
						date={date}
						label={kindLabel(post.kind)}
					/>
				);
		}
	};
}

/**
 * The Study: the newest articles laid on the desk under a lamp that brightens while a reader
 * hovers or focuses a document, then manuals, series folders, reference cards and the
 * reference shelf of bookmarks.
 */
function StudyRoom(handle: Handle<{ model: RoomView.Model }>) {
	return () => {
		let { collections, posts } = handle.props.model;
		let articles = ofKinds(posts, ["article", "chapter", "note", "til", "release"]);
		let tutorials = ofKinds(posts, ["tutorial"], 6);
		let glossary = ofKinds(posts, ["glossary"], 8);
		let bookmarks = ofKinds(posts, ["bookmark"], 10);
		return (
			<div mix={[vstack({ gap: 12 })]}>
				{articles.length > 0 && (
					<div
						mix={[
							relative(),
							has("a:is(:hover, :focus-visible)", raw({ "--lamp": "1" })),
							raw({ "--lamp": "0.55" }),
						]}
					>
						<span
							aria-hidden="true"
							mix={[
								absolute(),
								raw({
									inset: "-4rem -2rem auto auto",
									width: "min(36rem, 80vw)",
									height: "22rem",
									background:
										"radial-gradient(closest-side, oklch(0.88 0.12 150 / 0.28), transparent)",
									opacity: "var(--lamp)",
									pointerEvents: "none",
									transition: "opacity 300ms ease",
								}),
							]}
						/>
						<Shelf
							id="desk"
							label="On the desk"
							min="18rem"
							more={{ href: routes.articles.href(), label: "Every article" }}
						>
							{articles.slice(0, 6).map((post, index) => (
								<PostObject key={post.id} post={post} index={index} />
							))}
						</Shelf>
					</div>
				)}
				{tutorials.length > 0 && (
					<Shelf
						id="manuals"
						label="Instruction manuals"
						more={{ href: routes.tutorials.href(), label: "Every tutorial" }}
					>
						{tutorials.map((post, index) => (
							<PostObject key={post.id} post={post} index={index} />
						))}
					</Shelf>
				)}
				<CollectionShelf id="series" label="Series" collections={collections} />
				{glossary.length > 0 && (
					<Shelf
						id="cards"
						label="Reference cards"
						min="14rem"
						more={{ href: routes.glossary.href(), label: "The whole glossary" }}
					>
						{glossary.map((post, index) => (
							<PostObject key={post.id} post={post} index={index} />
						))}
					</Shelf>
				)}
				{bookmarks.length > 0 && (
					<section aria-labelledby="reference-shelf" mix={[vstack({ gap: 4 })]}>
						<ShelfLabel id="reference-shelf">The reference shelf</ShelfLabel>
						<ul mix={[m(0), p(0), listStyle("none"), grid(), gap(3)]}>
							{bookmarks.map((post) => (
								<li key={post.id} mix={[vstack({ gap: 0.5 })]}>
									<a
										href={post.href}
										rel="noopener"
										mix={[font("serif"), text("lg"), fg("brand.emphasis")]}
									>
										{post.title}
									</a>
									{post.summary && (
										<span mix={[font("serif"), text("sm"), fg("neutral.muted"), lineClamp(1)]}>
											{post.summary}
										</span>
									)}
								</li>
							))}
						</ul>
						<Link
							href={routes.bookmarks.href()}
							mix={[font("sans"), text("sm"), raw({ justifySelf: "start" })]}
						>
							Every bookmark →
						</Link>
					</section>
				)}
			</div>
		);
	};
}

/** The collections of a room as their objects: folders, books, blueprints or archive boxes. */
function CollectionShelf(
	handle: Handle<{ id: string; label: string; collections: Array<House.Collection> }>,
) {
	return () => {
		let { collections, id, label } = handle.props;
		if (collections.length === 0) return null;
		return (
			<Shelf id={id} label={label} min="15rem">
				{collections.map((collection) => (
					<CollectionObject key={collection.topic.id} collection={collection} />
				))}
			</Shelf>
		);
	};
}

/** One collection drawn as its type's object. */
function CollectionObject(handle: Handle<{ collection: House.Collection }>) {
	return () => {
		let { collection } = handle.props;
		let count = collection.count;
		if (collection.type === "notebook") {
			return (
				<SchoolFolder
					href={collection.href}
					title={collection.topic.title}
					subject={collection.topic.meta.subject}
					color={collection.topic.meta.color}
					count={count}
				/>
			);
		}
		if (collection.type === "story") {
			let genres = storyGenres(collection.topic.meta.genres);
			let fandom = collection.topic.meta.fandom;
			return (
				<BookFace
					href={collection.href}
					title={collection.topic.title}
					cover={collection.topic.meta.cover}
					byline={fandom ? `${fandom} fanfiction` : genres.join(" · ")}
					caption={`${count === 1 ? "1 chapter" : `${String(count)} chapters`} · ${collection.topic.meta.status}`}
				/>
			);
		}
		if (collection.type === "project") {
			if (collection.room === "attic") {
				return (
					<ArchiveBox
						href={collection.href}
						label={collection.topic.title}
						caption={`${collection.topic.meta.kind} · archived`}
					/>
				);
			}
			return (
				<BlueprintSheet
					href={collection.href}
					title={collection.topic.title}
					description={collection.topic.description}
					kind={collection.topic.meta.kind}
					status={collection.topic.meta.status}
					revisions={count}
				/>
			);
		}
		return (
			<SchoolFolder
				href={collection.href}
				title={collection.topic.title}
				color="green"
				count={count}
			/>
		);
	};
}

/**
 * The Workshop: projects pinned up as blueprints, the revision log of weekly releases, the
 * apps, and what else is filed on the bench.
 */
function WorkshopRoom(handle: Handle<{ model: RoomView.Model }>) {
	return () => {
		let { collections, posts } = handle.props.model;
		let releases = ofKinds(posts, ["release"], 12);
		let bench = posts.filter((post) => post.kind !== "release").slice(0, 6);
		return (
			<div mix={[vstack({ gap: 12 })]}>
				<CollectionShelf id="drawings" label="On the drafting table" collections={collections} />
				<section aria-labelledby="apps" mix={[vstack({ gap: 4 })]}>
					<ShelfLabel id="apps">Shipped</ShelfLabel>
					<p mix={[m(0), font("serif"), text("lg"), maxIs("40rem")]}>
						The apps I build and ship, from journaling to stickers, each with its own page.{" "}
						<Link href={routes.apps.href()}>See the apps →</Link>
					</p>
				</section>
				{releases.length > 0 && (
					<section aria-labelledby="revisions" mix={[vstack({ gap: 4 })]}>
						<ShelfLabel id="revisions">Revision log</ShelfLabel>
						<ol mix={[m(0), p(0), listStyle("none"), grid(), font("mono"), text("sm")]}>
							{releases.map((post) => (
								<li
									key={post.id}
									mix={[
										grid(),
										gap(4),
										pi(1),
										p(2),
										raw({
											gridTemplateColumns: "8rem 1fr",
											borderBottom: "1px dashed color-mix(in oklch, currentColor 25%, transparent)",
										}),
									]}
								>
									<span mix={[fg("neutral.muted")]}>{shortDate(post.timestamp)}</span>
									<a href={post.href} mix={[fg("neutral.emphasis")]}>
										{post.title}
										{post.summary && (
											<span mix={[fg("neutral.muted"), lineClamp(1)]}> — {post.summary}</span>
										)}
									</a>
								</li>
							))}
						</ol>
						<Link
							href={routes.releases.href()}
							mix={[font("sans"), text("sm"), raw({ justifySelf: "start" })]}
						>
							Every release →
						</Link>
					</section>
				)}
				{bench.length > 0 && (
					<Shelf id="bench" label="Notes from the bench">
						{bench.map((post, index) => (
							<PostObject key={post.id} post={post} index={index} />
						))}
					</Shelf>
				)}
			</div>
		);
	};
}

/**
 * The Schoolroom: a chalkboard with what the author is learning right now, a shelf of
 * subject folders, and the loose sheets no folder holds yet.
 */
function Schoolroom(handle: Handle<{ model: RoomView.Model }>) {
	return () => {
		let { collections, posts } = handle.props.model;
		let filed = new Set(collections.map((collection) => collection.topic.id));
		let loose = posts.filter((post) => !post.topicIds.some((id) => filed.has(id))).slice(0, 12);
		let lately = posts.slice(0, 4);
		return (
			<div mix={[vstack({ gap: 12 })]}>
				<Chalkboard
					title={collections.length > 0 ? "Currently learning" : "Lately I learned"}
					lines={
						collections.length > 0
							? collections.slice(0, 4).map((collection) => ({
									href: collection.href,
									text: collection.topic.title,
									note:
										collection.type === "notebook"
											? notebookSections(collection.topic.meta.sections).at(-1)
											: undefined,
								}))
							: lately.map((post) => ({ href: post.href, text: post.title }))
					}
				/>
				<CollectionShelf id="folders" label="Folders" collections={collections} />
				{loose.length > 0 && (
					<Shelf
						id="loose"
						label="Loose sheets"
						min="17rem"
						more={{ href: routes.til.href(), label: "Every TIL" }}
					>
						{loose.map((post, index) => (
							<PostObject key={post.id} post={post} index={index} />
						))}
					</Shelf>
				)}
			</div>
		);
	};
}

/**
 * A chalkboard in a wooden frame with a few lines written in chalk, each a link; it is the
 * Schoolroom's way of saying what is being studied right now.
 */
function Chalkboard(
	handle: Handle<{ title: string; lines: Array<{ href: string; text: string; note?: string }> }>,
) {
	return () => {
		let { lines, title } = handle.props;
		if (lines.length === 0) return null;
		return (
			<section
				aria-labelledby="chalkboard"
				mix={[
					vstack({ gap: 4 }),
					p(8),
					raw({
						color: "oklch(0.95 0.01 95)",
						background:
							"radial-gradient(60% 50% at 30% 30%, oklch(0.36 0.04 160), transparent), oklch(0.29 0.04 160)",
						border: "0.75rem solid var(--room-walnut)",
						borderRadius: "0.25rem",
						boxShadow: "var(--room-shadow), inset 0 0 3rem oklch(0 0 0 / 0.35)",
					}),
				]}
			>
				<h2
					id="chalkboard"
					mix={[m(0), font("hand"), text("3xl"), raw({ textDecoration: "underline wavy 1px" })]}
				>
					{title}
				</h2>
				<ul mix={[m(0), p(0), listStyle("none"), vstack({ gap: 3 })]}>
					{lines.map((line) => (
						<li key={line.href}>
							<a
								href={line.href}
								mix={[
									font("hand"),
									text("2xl"),
									textDecoration("none"),
									raw({ color: "inherit", textShadow: "0 0 1px oklch(1 0 0 / 0.5)" }),
									transition("opacity", { duration: 150 }),
								]}
							>
								— {line.text}
							</a>
							{line.note && (
								<span mix={[font("hand"), text("lg"), raw({ opacity: "0.75" })]}>
									{" "}
									({line.note})
								</span>
							)}
						</li>
					))}
				</ul>
			</section>
		);
	};
}

/**
 * A place on a bookshelf: the book stands on a plank that reaches halfway into the gap on
 * either side, so neighbouring slots join into one shelf under every row however many
 * columns the shelf wraps to.
 */
function BookSlot(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<div
			mix={[
				relative(),
				raw({
					isolation: "isolate",
					"&::after": {
						content: '""',
						position: "absolute",
						insetInline: "-0.75rem",
						bottom: "-0.65rem",
						height: "0.65rem",
						background:
							"linear-gradient(180deg, var(--room-walnut-light), var(--room-walnut) 45%, oklch(0.18 0.02 50))",
						boxShadow: "0 10px 14px -8px oklch(0 0 0 / 0.6)",
						zIndex: -1,
					},
				}),
			]}
		>
			{handle.props.children}
		</div>
	);
}

/**
 * The Library: the stories the author writes as books face-out, their newest chapters, and
 * from AniList the manga on the nightstand and the ones finished.
 */
function LibraryRoom(handle: Handle<{ model: RoomView.Model }>) {
	return () => {
		let { collections, posts, shelves } = handle.props.model;
		let chapters = ofKinds(posts, ["chapter"], 6);
		let reading = shelves.anilist?.reading ?? [];
		let finished = shelves.anilist?.mangaCompleted.slice(0, 12) ?? [];
		return (
			<div mix={[vstack({ gap: 12 })]}>
				<CollectionShelf id="written" label="Written by me" collections={collections} />
				{chapters.length > 0 && (
					<Shelf
						id="chapters"
						label="New chapters"
						more={{ href: routes.chapters.href(), label: "Every chapter" }}
					>
						{chapters.map((post, index) => (
							<PostObject key={post.id} post={post} index={index} />
						))}
					</Shelf>
				)}
				{reading.length > 0 && (
					<Shelf id="nightstand" label="On the nightstand" min="9rem">
						{reading.map((entry) => (
							<BookSlot key={entry.id}>
								<BookFace
									href={entry.siteUrl}
									title={entry.title}
									cover={entry.cover?.url}
									caption={
										entry.chapters
											? `Chapter ${String(entry.progress)} of ${String(entry.chapters)}`
											: `Chapter ${String(entry.progress)}`
									}
								/>
							</BookSlot>
						))}
					</Shelf>
				)}
				{finished.length > 0 && (
					<Shelf id="finished-reading" label="Finished" min="8rem">
						{finished.map((entry) => (
							<BookSlot key={entry.id}>
								<BookFace
									href={entry.siteUrl}
									title={entry.title}
									cover={entry.cover?.url}
									caption={entry.score ? `${String(entry.score)}/10` : (entry.format ?? "Manga")}
								/>
							</BookSlot>
						))}
					</Shelf>
				)}
				<ProviderCredit shelves={shelves} provider="anilist" />
			</div>
		);
	};
}

/**
 * The Screening Room: what is playing now as cases under the spotlights, ticket stubs for the
 * author's notes on what was watched, the viewing log, and the shelves of finished series,
 * favourites and the watchlist.
 */
function ScreeningRoom(handle: Handle<{ model: RoomView.Model }>) {
	return () => {
		let { posts, shelves } = handle.props.model;
		let anilist = shelves.anilist;
		let watching = anilist?.watching ?? [];
		let log = (anilist?.activity ?? []).filter((entry) => entry.type === "anime").slice(0, 12);
		let completed = anilist?.completed.slice(0, 12) ?? [];
		let favourites = (anilist?.favourites ?? []).filter((entry) => entry.type === "anime");
		let planning = anilist?.planning.slice(0, 12) ?? [];
		return (
			<div mix={[vstack({ gap: 12 })]}>
				{watching.length > 0 && (
					<Shelf id="now-showing" label="Now showing" min="10rem">
						{watching.map((entry) => (
							<MediaCase
								key={entry.id}
								href={entry.siteUrl}
								external
								title={entry.title}
								cover={entry.cover?.url}
								tint={entry.cover?.color ?? undefined}
								caption={
									entry.episodes
										? `Episode ${String(entry.progress)} of ${String(entry.episodes)}`
										: `Episode ${String(entry.progress)}`
								}
							/>
						))}
					</Shelf>
				)}
				{posts.length > 0 && (
					<Shelf id="tickets" label="Ticket stubs">
						{posts.map((post, index) => (
							<Postcard
								key={post.id}
								href={post.href}
								text={post.reference?.spoilers ? "Spoilers inside — open to read." : post.summary}
								date={shortDate(post.timestamp)}
								stamp="🎟️"
								tilt={[-1, 0.8, -0.5][index % 3]}
							/>
						))}
					</Shelf>
				)}
				{log.length > 0 && (
					<section aria-labelledby="viewing-log" mix={[vstack({ gap: 4 })]}>
						<ShelfLabel id="viewing-log">Viewing log</ShelfLabel>
						<ol mix={[m(0), p(0), listStyle("none"), grid(), gap(2), font("sans"), text("sm")]}>
							{log.map((entry) => (
								<li key={entry.id} mix={[hstack({ gap: 3, align: "baseline" })]}>
									<time
										dateTime={entry.createdAt}
										mix={[fg("neutral.muted"), raw({ minWidth: "7rem" })]}
									>
										{shortDate(Date.parse(entry.createdAt))}
									</time>
									<a href={entry.siteUrl} rel="noopener" mix={[fg("neutral.emphasis")]}>
										{sentenceCase(entry.status)}
										{entry.progress ? ` ${entry.progress}` : ""} of {entry.media.title}
									</a>
								</li>
							))}
						</ol>
					</section>
				)}
				{completed.length > 0 && (
					<Shelf id="watched" label="Watched" min="8rem">
						{completed.map((entry) => (
							<MediaCase
								key={entry.id}
								href={entry.siteUrl}
								external
								title={entry.title}
								cover={entry.cover?.url}
								tint={entry.cover?.color ?? undefined}
								caption={entry.score ? `${String(entry.score)}/10` : (entry.format ?? "Anime")}
							/>
						))}
					</Shelf>
				)}
				{favourites.length > 0 && (
					<Shelf id="favourites" label="Favourites" min="8rem">
						{favourites.map((entry) => (
							<MediaCase
								key={entry.id}
								href={entry.siteUrl}
								external
								title={entry.title}
								cover={entry.cover?.url}
								caption="Favourite"
							/>
						))}
					</Shelf>
				)}
				{planning.length > 0 && (
					<Shelf id="watchlist" label="On the watchlist" min="8rem">
						{planning.map((entry) => (
							<MediaCase
								key={entry.id}
								href={entry.siteUrl}
								external
								title={entry.title}
								cover={entry.cover?.url}
								caption={entry.format ?? "Anime"}
							/>
						))}
					</Shelf>
				)}
				<ProviderCredit shelves={shelves} provider="anilist" />
			</div>
		);
	};
}

/**
 * The Music Room: the playlists the author chose to share as discs in jewel cases, what was
 * played recently and on heavy rotation, and his liner notes. Nothing here claims to be
 * playing now: Apple Music reports what was played, never when.
 */
function MusicRoom(handle: Handle<{ model: RoomView.Model }>) {
	return () => {
		let { posts, shelves } = handle.props.model;
		let music = shelves.appleMusic;
		let playlists = music?.playlists ?? [];
		let recent = music?.recentlyPlayed ?? [];
		let rotation = music?.heavyRotation ?? [];
		return (
			<div mix={[vstack({ gap: 12 })]}>
				{playlists.length > 0 && (
					<Shelf id="mixtapes" label="Mixtapes" min="11rem">
						{playlists.map((playlist) => (
							<JewelCase
								key={playlist.id}
								href={playlist.url ?? undefined}
								external
								title={playlist.name}
								artwork={playlist.artwork ?? undefined}
								caption={
									playlist.trackCount === null
										? "Playlist"
										: `${String(playlist.trackCount)} tracks`
								}
							/>
						))}
					</Shelf>
				)}
				{recent.length > 0 && (
					<Shelf id="recently-played" label="Recently played" min="9rem">
						{recent.map((item) => (
							<JewelCase
								key={item.id}
								href={item.url ?? undefined}
								external
								title={item.name}
								artwork={item.artwork ?? undefined}
								caption={item.artistName ?? "Apple Music"}
							/>
						))}
					</Shelf>
				)}
				{rotation.length > 0 && (
					<Shelf id="heavy-rotation" label="Heavy rotation" min="9rem">
						{rotation.map((item) => (
							<JewelCase
								key={item.id}
								href={item.url ?? undefined}
								external
								title={item.name}
								artwork={item.artwork ?? undefined}
								caption={item.artistName ?? "Apple Music"}
							/>
						))}
					</Shelf>
				)}
				{posts.length > 0 && (
					<Shelf id="liner-notes" label="Liner notes">
						{posts.map((post, index) => (
							<PostObject key={post.id} post={post} index={index} />
						))}
					</Shelf>
				)}
				<ProviderCredit shelves={shelves} provider="apple-music" />
			</div>
		);
	};
}

/** The Attic: archived projects in boxes, then what the author filed up here himself. */
function AtticRoom(handle: Handle<{ model: RoomView.Model }>) {
	return () => {
		let { collections, posts } = handle.props.model;
		return (
			<div mix={[vstack({ gap: 12 })]}>
				<CollectionShelf id="boxes" label="Boxed up" collections={collections} />
				{posts.length > 0 && (
					<Shelf id="kept" label="Kept">
						{posts.map((post, index) => (
							<PostObject key={post.id} post={post} index={index} />
						))}
					</Shelf>
				)}
			</div>
		);
	};
}

/**
 * A room whose posts are the whole of it, such as the Living Room or the Game Room: notes as
 * postcards first, then everything else as its own object.
 */
function PostsRoom(handle: Handle<{ model: RoomView.Model }>) {
	return () => {
		let { collections, posts } = handle.props.model;
		let notes = ofKinds(posts, ["note"], 12);
		let rest = posts.filter((post) => post.kind !== "note").slice(0, 12);
		return (
			<div mix={[vstack({ gap: 12 })]}>
				{notes.length > 0 && (
					<Shelf
						id="postcards"
						label="On the mantelpiece"
						min="17rem"
						more={{ href: routes.notes.href(), label: "Every note" }}
					>
						{notes.map((post, index) => (
							<PostObject key={post.id} post={post} index={index} />
						))}
					</Shelf>
				)}
				<CollectionShelf id="collections" label="Collections" collections={collections} />
				{rest.length > 0 && (
					<Shelf id="letters" label="Letters and pages">
						{rest.map((post, index) => (
							<PostObject key={post.id} post={post} index={index} />
						))}
					</Shelf>
				)}
			</div>
		);
	};
}

/**
 * The line crediting the outside source a room's shelves come from, with when they were last
 * synced; it shows only while that source has a snapshot.
 */
function ProviderCredit(handle: Handle<{ shelves: Shelves; provider: "anilist" | "apple-music" }>) {
	return () => {
		let { provider, shelves } = handle.props;
		let syncedAt =
			provider === "anilist" ? shelves.anilist?.syncedAt : shelves.appleMusic?.syncedAt;
		if (!syncedAt) return null;
		let synced = formatDate(new Date(syncedAt), {
			locale: "en",
			timeZone: "UTC",
			dateStyle: "medium",
		});
		return (
			<p mix={[m(0), font("sans"), text("xs"), fg("neutral.muted")]}>
				{provider === "anilist" ? (
					<>
						Shelves from my <a href="https://anilist.co">AniList</a>, as of {synced}.
					</>
				) : (
					<>Shelves from my Apple Music library, as of {synced}. Listen on Apple Music.</>
				)}
			</p>
		);
	};
}

/** Text with its first letter capitalized, for AniList's lowercase activity statuses. */
function sentenceCase(value: string): string {
	return value.charAt(0).toUpperCase() + value.slice(1);
}
