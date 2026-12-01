/**
 * Cross-type search over the published corpus. `post_search` is a search-only projection of
 * each live post (title, tags, content) behind an FTS5 index; kind, publish state and every
 * field a result shows are read from `posts` and `post_meta`, which stay the source of truth.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { OffsetQuery, Page, PaginationError } from "@sdxc/pagination";
import type { Result } from "@sdxc/result";
import type { ParsedQuery, SearchClause, SearchFilter } from "@sdxc/search";
import type { Database, SqlStatement } from "remix/data-table";

import { Pagination } from "@sdxc/pagination";
import { failure, isFailure, success } from "@sdxc/result";
import { defineSearch, formatQuery, parseQuery } from "@sdxc/search";
import { satisfies } from "@sdxc/semver";
import { ValidationError } from "@sdxc/validate";
import { and, inList, rawSql, sql } from "remix/data-table";

import type { BlogModels } from "~/app/models";
import type { Kind } from "~/app/models/kinds";
import type { PostType } from "~/app/models/post-values";

import { readInBatches } from "~/app/models/batches";
import { KINDS, kindNamed, kindOfType, POST_KINDS } from "~/app/models/kinds";
import { isMembershipTag, membershipTag, topicIdsOf } from "~/app/models/placement";
import {
	bookmarkLabel,
	normalizeUrl,
	noteTitle,
	timestampFromPublishedOrCreated,
	tutorialTags,
} from "~/app/models/post-values";
import * as schema from "~/database/schema";

/**
 * Type contracts for searching. Type-only, so the runtime logic stays on
 * {@link PostSearch}.
 */
export namespace PostSearch {
	/** Narrowing a search accepts beyond its text. */
	export interface Filters {
		/** Restricts the search to one type. */
		kind?: Kind;
		/** Restricts the results to posts carrying this tag, compared without case. */
		tag?: string;
	}

	/** What a caller is asking for. */
	export interface Options extends Filters {
		/** Free text matched against titles, tags and post bodies. */
		query: string;
		/** Largest number of results to return. */
		limit?: number;
	}

	/** One page of a search a person reads, numbered from 1. */
	export interface PageOptions extends Filters {
		/** The query from {@link PostSearch.parse}, which the caller also highlights with. */
		query: ParsedQuery;
		page: number;
		perPage: number;
		/** The match count when the caller already knows it, which saves counting again. */
		total?: number;
	}

	/** One hit, shaped for a machine reader. */
	export interface Result {
		kind: Kind;
		title: string;
		slug: string;
		/** The public URL of the post, so a caller can cite what it quotes; a bookmark's is the page it saved. */
		url: string;
		/**
		 * The post's summary: an article's or tutorial's excerpt, a glossary entry's definition,
		 * a bookmark's description, or its address without its scheme while it has none.
		 */
		excerpt: string | undefined;
		tags: Array<string>;
		/** Publication instant as ISO 8601 when the post has one, or `null` otherwise. */
		publishedAt: string | null;
	}

	/**
	 * A result on a page a person reads, with the text it was found in, so a reader can be
	 * shown where a match sits in a post whose summary does not hold it.
	 */
	export interface Hit extends Result {
		/** The post's id, which a caller loads the post by to show more than a result holds. */
		id: string;
		/**
		 * The post's searchable body: Markdown for a post, a glossary entry's definition, a
		 * bookmark's address without its scheme, then its description on the next line if any.
		 */
		body: string;
	}
}

/** The `post_meta` keys a result is read from. */
const RESULT_META_KEYS = ["slug", "title", "term", "excerpt", "definition", "url", "description"];

/**
 * A `posts` date column as epoch milliseconds, read the way `isPublishedAt` reads it: a
 * run of digits is seconds (or milliseconds past 10^12), anything else a date SQLite parses.
 * Text SQLite cannot parse comes out `NULL`, which never compares as published.
 *
 * @param column The column expression, already quoted.
 */
function epochMs(column: string): string {
	return `case
	when ${column} glob '[0-9]*' and ${column} not glob '*[^0-9]*' then
		case when cast(${column} as integer) > 1000000000000
			then cast(${column} as integer)
			else cast(${column} as integer) * 1000 end
	else cast(round((julianday(${column}) - 2440587.5) * 86400000) as integer)
end`;
}

/** `posts.published_at` as epoch milliseconds. */
const PUBLISHED_MS = epochMs(`"posts"."published_at"`);

/** When a post went out: its publish date, or its creation for one published on creation. */
const PUBLICATION_MS = epochMs(`coalesce("posts"."published_at", "posts"."created_at")`);

/** The filter names a query reads, each mapped to the filter it applies; `lang` has aliases. */
const FILTER_NAMES: Record<string, "tag" | "kind" | "lang" | "topic"> = {
	tag: "tag",
	topic: "topic",
	kind: "kind",
	lang: "lang",
	locale: "lang",
	language: "lang",
};

/** Language names `lang:` accepts beside a language tag, read as that tag. */
const LANGUAGE_NAMES: Record<string, string> = {
	english: "en",
	inglés: "en",
	ingles: "en",
	spanish: "es",
	español: "es",
	espanol: "es",
};

/** The language of a post stored without one: the site's own. */
const DEFAULT_LANGUAGE = "en";

/**
 * A projected post's language in lowercase with `-` between subtags: an article's latest
 * `locale`, or the site's language for a post that stores none.
 */
const POST_LANGUAGE = `lower(replace(coalesce((select "post_meta"."value" from "post_meta" where "post_meta"."post_id" = "post_search"."post_id" and "post_meta"."key" = 'locale' order by "post_meta"."updated_at" desc, "post_meta"."created_at" desc limit 1), '${DEFAULT_LANGUAGE}'), '_', '-'))`;

/**
 * A bookmark's address as it is searched and shown: without its scheme, so its host and path
 * words match while `https` never does.
 */
function addressOf(url: string): string {
	return normalizeUrl(url).replace(/^https?:\/\//i, "");
}

/**
 * The search over `post_search`: a title hit outranks a tag hit, which outranks a hit in the
 * body, weighted inside `bm25()` so a body dense with a term can still beat a passing title.
 * `title:` scopes a term to the title.
 */
const POST_SEARCH = defineSearch({
	table: schema.postSearch,
	key: "id",
	columns: [
		{ name: "title", weight: 10, field: "title" },
		{ name: "tags", weight: 6 },
		{ name: "content", weight: 1 },
	],
	fts: { table: "post_search_fts" },
});

/** The searchable text a post is projected as. */
interface Projection {
	title: string;
	tags: Array<string>;
	content: string;
}

/** Searches the published corpus across content types, and keeps its projection current. */
export class PostSearch {
	/**
	 * Parses what somebody typed with the options every search here shares, so the query a
	 * caller highlights with is the one the search ran.
	 *
	 * @param text The raw search box text.
	 * @returns The terms, `null` for blank text, or a `ValidationError` for text with nothing to find, too many terms, or too many characters.
	 */
	static parse(text: string): Result<ParsedQuery | null, ValidationError> {
		return parseQuery(text, { fields: POST_SEARCH.fields, filters: Object.keys(FILTER_NAMES) });
	}

	/**
	 * The canonical text of a search: parsed, then folded the way the search compares it —
	 * words, tags and languages without case, a kind by its registry name, a filter by its
	 * own name over an alias — with clauses, filters and their values sorted.
	 *
	 * @param text The search as typed.
	 * @returns The canonical text, or a `ValidationError` for text that cannot run, blank text included.
	 * @example
	 * PostSearch.canonical("tag:Remix kind:Tutorials"); // success("kind:tutorial tag:remix")
	 */
	static canonical(text: string): Result<string, ValidationError> {
		let parsed = this.parse(text);
		if (isFailure(parsed)) return parsed;
		if (parsed.data === null) {
			return failure(new ValidationError([{ message: "A search needs a query.", path: ["q"] }]));
		}

		let clauses = parsed.data.clauses
			.map((clause) => ({
				...clause,
				terms: clause.terms.map((term) => ({ ...term, text: term.text.toLowerCase() })),
			}))
			.sort((a, b) => compareText(formatClause(a), formatClause(b)));
		let filters = parsed.data.filters
			.map((filter) => canonicalFilter(filter))
			.sort((a, b) => compareText(formatFilter(a), formatFilter(b)));

		return success(formatQuery({ ...parsed.data, clauses, filters }));
	}

	/**
	 * Every published post matching a parsed query, in the order it asks for, for a listing
	 * that shows them all at once, such as a feed.
	 *
	 * @param db Database connection holding `post_search` and the posts it projects.
	 * @param query The parsed query, as {@link PostSearch.page} takes it.
	 */
	static async all(db: Database, query: ParsedQuery): Promise<Array<PostSearch.Hit>> {
		let rows = await (await this.matching(db, query, {})).all();
		return this.hits(db, rows);
	}

	/**
	 * Finds published posts matching `query`, best match first unless it asks for `order:`.
	 *
	 * @param db Database connection holding `post_search` and the posts it projects.
	 * @param options The query, and any narrowing by kind, tag or count.
	 * @returns Hits in the query's order. Empty when the query is blank or holds nothing to search for, since every post would otherwise match.
	 * @example
	 * let hits = await PostSearch.query(db, { query: "remix", kind: "tutorial", limit: 5 });
	 */
	static async query(db: Database, options: PostSearch.Options): Promise<Array<PostSearch.Result>> {
		let parsed = this.parse(options.query);
		if (isFailure(parsed) || parsed.data === null) return [];

		let limit = options.limit ?? 10;
		if (limit <= 0) return [];

		let rows = await (await this.matching(db, parsed.data, options)).limit(limit).all();
		let hits = await this.hits(db, rows);
		return hits.map(({ body: _body, id: _id, ...result }) => result);
	}

	/**
	 * One numbered page of published posts matching a parsed query, in the order it asks
	 * for. A page past the end resolves to the last one, as `Pagination` clamps it.
	 *
	 * @param db Database connection holding `post_search` and the posts it projects.
	 * @param options The parsed query, the page wanted, and any narrowing.
	 * @returns The page with its total, each hit carrying the body it was found in, or a `PaginationError` when the database refuses.
	 */
	static async page(
		db: Database,
		options: PostSearch.PageOptions,
	): Promise<Result<Page<PostSearch.Hit>, PaginationError>> {
		let page = await Pagination.byOffset(await this.matching(db, options.query, options), {
			page: options.page,
			perPage: options.perPage,
			total: options.total,
		});
		if (isFailure(page)) return page;

		return success({
			items: await this.hits(db, page.data.items),
			pagination: page.data.pagination,
		});
	}

	/**
	 * How many published posts of each kind match a parsed query, its own filters applied, so
	 * a reader can narrow to one kind knowing what it holds. Kinds never overlap, so the counts
	 * add up to the query's total.
	 *
	 * @param db Database connection holding `post_search` and the posts it projects.
	 * @param query The parsed query, as {@link PostSearch.page} takes it.
	 */
	static async counts(db: Database, query: ParsedQuery): Promise<Record<Kind, number>> {
		let totals = await Promise.all(
			KINDS.map(async (kind) => (await this.matching(db, query, { kind })).count()),
		);
		return Object.fromEntries(KINDS.map((kind, index) => [kind, totals[index]])) as Record<
			Kind,
			number
		>;
	}

	/**
	 * Writes a post's searchable text as the post now stands, in one upsert, or removes it
	 * when the post is deleted, of a kind search skips, or has no title and no content.
	 * Previews are projected too: a search reads publish state from `posts` at query time.
	 *
	 * @param ctx The writing model's context: the database to write and the models to read.
	 * @param id The post just created or updated.
	 * @param type The post's stored type, which decides how its metadata is read.
	 */
	static async index(
		{ db, models }: { db: Database; models: BlogModels },
		id: string,
		type: PostType,
	): Promise<void> {
		let projection = await this.projectionOf(models, id, type);
		if (projection === null || isBlank(projection)) return this.remove(db, id);

		await db.exec(sql`
			insert into "post_search" ("post_id", "title", "tags", "content")
			values (${id}, ${projection.title}, ${JSON.stringify(projection.tags)}, ${projection.content})
			on conflict ("post_id") do update set
				"title" = excluded."title",
				"tags" = excluded."tags",
				"content" = excluded."content"
		`);
	}

	/**
	 * Removes a post's searchable text; the index follows through its delete trigger, and a
	 * post that never had a row is left as it was.
	 *
	 * @param db Database connection used for the write.
	 * @param id The post leaving search.
	 */
	static async remove(db: Database, id: string): Promise<void> {
		await db.exec(sql`delete from "post_search" where "post_id" = ${id}`);
	}

	/**
	 * Every match for `query` whose post is live, of a searchable kind (or the one asked for)
	 * and published by now, read from `posts` on every query so no projection can drift from
	 * it, and narrowed by the query's filters and the caller's.
	 */
	private static async matching(
		db: Database,
		query: ParsedQuery,
		filters: PostSearch.Filters,
	): Promise<OffsetQuery<MatchedRow>> {
		let conditions = await this.conditions(db, query, filters);
		let ranked = query.clauses.some((clause) => !clause.exclude);
		if (query.order !== "relevance" || !ranked) {
			let direction: "asc" | "desc" = query.order === "asc" ? "asc" : "desc";
			return new ByPublication(db, [POST_SEARCH.predicate(query), ...conditions], direction);
		}

		let found = POST_SEARCH.query(db, query);
		for (let condition of conditions) found = found.where(condition);
		return found;
	}

	/**
	 * What a row must meet beyond the text: published and of a reachable kind, then every
	 * filter. Values of one filter are alternatives; separate filters must all hold.
	 */
	private static async conditions(
		db: Database,
		query: ParsedQuery,
		filters: PostSearch.Filters,
	): Promise<Array<SqlStatement>> {
		let kinds = new Set<Kind>(filters.kind === undefined ? KINDS : [filters.kind]);
		let conditions: Array<SqlStatement> = [];

		if (filters.tag !== undefined)
			conditions.push(hasTag(await expandTags(db, [filters.tag]), false));

		for (let filter of query.filters) {
			let name = FILTER_NAMES[filter.name];
			if (name === "tag") {
				conditions.push(hasTag(await expandTags(db, filter.values), filter.exclude));
			}
			if (name === "lang") conditions.push(inLanguage(filter.values, filter.exclude));
			if (name === "topic") {
				conditions.push(hasTag(filter.values.map(membershipTag), filter.exclude));
			}
			if (name === "kind") kinds = narrowKinds(kinds, filter);
		}

		conditions.unshift(this.published([...kinds], Date.now()));
		return conditions;
	}

	/** The source-table condition a projected row must meet to be returned. */
	private static published(kinds: ReadonlyArray<Kind>, now: number): SqlStatement {
		if (kinds.length === 0) return rawSql("0 = 1");
		let types = kinds.map((kind) => POST_KINDS[kind].type);
		let placeholders = types.map(() => "?").join(", ");
		return rawSql(
			`exists (select 1 from "posts" where "posts"."id" = "post_search"."post_id" and "posts"."deleted_at" is null and "posts"."type" in (${placeholders}) and ("posts"."published_at" is null or (${PUBLISHED_MS}) <= ?))`,
			[...types, now],
		);
	}

	/**
	 * Reads each hit's post back from the source tables in batched queries sized for D1, keeping
	 * the search's order. A post deleted between the search and this read is left out, and so is
	 * one whose metadata a result shows is all blank, which no listing page shows either.
	 */
	private static async hits(
		db: Database,
		rows: ReadonlyArray<MatchedRow>,
	): Promise<Array<PostSearch.Hit>> {
		if (rows.length === 0) return [];

		let ids = rows.map((row) => row.post_id);
		let [posts, meta] = await Promise.all([
			readInBatches(ids, (batch) => db.findMany(schema.posts, { where: inList("id", batch) })),
			readInBatches(
				ids,
				(batch) =>
					db.findMany(schema.postMeta, {
						where: and(inList("post_id", batch), inList("key", RESULT_META_KEYS)),
					}),
				RESULT_META_KEYS.length,
			),
		]);

		let postsById = new Map(posts.map((post) => [post.id, post]));
		let metaByPost = new Map<string, Array<schema.SelectPostMeta>>();
		for (let row of meta) {
			let forPost = metaByPost.get(row.post_id) ?? [];
			forPost.push(row);
			metaByPost.set(row.post_id, forPost);
		}

		return rows.flatMap((row) => {
			let post = postsById.get(row.post_id);
			let kind = post && post.deleted_at === null ? kindOfType(post.type) : null;
			let postMeta = post ? metaByPost.get(post.id) : undefined;
			if (!post || kind === null || postMeta === undefined || isBlankMeta(postMeta)) return [];
			let result = this.result(kind, post, postMeta, row.tags, row.content);
			return [{ ...result, id: post.id, body: row.content }];
		});
	}

	/**
	 * Projects one post into the result shape callers and the MCP tool read: a glossary entry is
	 * titled by its alias or else its term and summarized by its definition, a bookmark is named
	 * as `/bookmarks` names it, has no slug and links out, a note is titled by its searched `b
	 */
	private static result(
		kind: Kind,
		post: schema.SelectPost,
		meta: ReadonlyArray<schema.SelectPostMeta>,
		tags: string,
		body: string,
	): PostSearch.Result {
		let value = (key: string) => latestValue(meta, key);
		let slug = value("slug") ?? "";
		let timestamp = timestampFromPublishedOrCreated(post);

		let title = kind === "note" ? noteTitle(body) : (value("title") ?? "");
		let excerpt = kind === "tutorial" ? (value("excerpt") ?? "") : value("excerpt");
		if (kind === "glossary") {
			title = value("title") ?? value("term") ?? "";
			excerpt = value("definition") ?? "";
		}

		let url = permalinkOf(kind, slug);
		if (kind === "bookmark") {
			let bookmark = { title, url: value("url") ?? "" };
			let description = value("description")?.trim() ?? "";
			title = bookmarkLabel(bookmark);
			url = normalizeUrl(bookmark.url);
			excerpt = description === "" ? addressOf(bookmark.url) : description;
		}

		return {
			kind,
			title,
			slug,
			url,
			excerpt,
			tags: kind === "tutorial" || kind === "til" ? tagsOf(tags) : [],
			publishedAt: Number.isNaN(timestamp) ? null : new Date(timestamp).toISOString(),
		};
	}

	/**
	 * Reads a post through its own type's model, so the projection carries exactly the
	 * metadata the post's pages show.
	 *
	 * @returns The projection, or `null` when the post is deleted or of a kind search skips.
	 */
	private static async projectionOf(
		models: BlogModels,
		id: string,
		type: PostType,
	): Promise<Projection | null> {
		if (type === "article") {
			let article = await models.articles.find(id);
			if (!article) return null;
			return {
				title: article.meta.title,
				tags: membershipTags(article.meta.topics),
				content: article.meta.content,
			};
		}

		if (type === "tutorial") {
			let tutorial = await models.tutorials.find(id);
			if (!tutorial) return null;
			return {
				title: tutorial.meta.title,
				tags: [...tutorialTags(tutorial.meta.tags), ...membershipTags(tutorial.meta.topics)],
				content: tutorial.meta.content,
			};
		}

		if (type === "like") {
			let bookmark = await models.likes.find(id);
			if (!bookmark) return null;
			let content = [addressOf(bookmark.meta.url), bookmark.meta.description.trim()];
			return {
				title: bookmark.meta.title,
				tags: membershipTags(bookmark.meta.topics),
				content: content.filter(Boolean).join("\n"),
			};
		}

		if (type === "release") {
			let release = await models.releases.find(id);
			if (!release) return null;
			return {
				title: release.meta.title,
				tags: membershipTags(release.meta.topics),
				content: release.meta.content,
			};
		}

		if (type === "note") {
			let note = await models.notes.find(id);
			if (!note) return null;
			return { title: "", tags: membershipTags(note.meta.topics), content: note.meta.content };
		}

		if (type === "til") {
			let til = await models.tils.find(id);
			if (!til) return null;
			return {
				title: til.meta.title,
				tags: [...tutorialTags(til.meta.tags), ...membershipTags(til.meta.topics)],
				content: til.meta.content,
			};
		}

		if (type === "chapter") {
			let chapter = await models.chapters.find(id);
			if (!chapter) return null;
			return {
				title: chapter.meta.title,
				tags: membershipTags(chapter.meta.topics, chapter.meta.story_id),
				content: chapter.meta.content,
			};
		}

		if (type === "glossary") {
			let entry = await models.glossary.find(id);
			if (!entry) return null;
			return {
				title: [entry.meta.term, entry.meta.title].filter(Boolean).join(" "),
				tags: [],
				content: entry.meta.definition,
			};
		}

		return null;
	}
}

/**
 * Where a post of `kind` is read: under its topic for a kind with its own page, and at its
 * anchor on the topic page for a kind read as an entry there, the way the topic page ids them.
 * A bookmark's is the page it saved, which the caller fills in.
 */
function permalinkOf(kind: Kind, slug: string): string {
	let { permalink, topic } = POST_KINDS[kind];
	if (permalink === "entry") return `/${topic}#${encodeURIComponent(slug)}`;
	if (permalink === "page") return `/${topic}/${slug}`;
	return "";
}

/** Compares two texts by code point, so sorting never depends on the runtime's locale. */
function compareText(a: string, b: string): number {
	if (a === b) return 0;
	return a < b ? -1 : 1;
}

/** One clause as {@link formatQuery} writes it, which canonical clauses are sorted by. */
function formatClause(clause: SearchClause): string {
	return formatQuery({ text: "", clauses: [clause], filters: [], order: "relevance" });
}

/** One filter as {@link formatQuery} writes it, which canonical filters are sorted by. */
function formatFilter(filter: SearchFilter): string {
	return formatQuery({ text: "", clauses: [], filters: [filter], order: "relevance" });
}

/**
 * A filter named by the filter it applies, its values folded the way it compares them and
 * sorted without repeats: a kind by its registry name (a name no kind accepts stays as typed,
 * lowercased), a language by its tag.
 */
function canonicalFilter(filter: SearchFilter): SearchFilter {
	let name = FILTER_NAMES[filter.name] ?? filter.name;
	let values = filter.values.map((value) => {
		let folded = value.trim().toLowerCase();
		if (name === "kind") return kindNamed(folded) ?? folded;
		if (name === "lang") return LANGUAGE_NAMES[folded] ?? folded.replaceAll("_", "-");
		return folded;
	});
	return { ...filter, name, values: [...new Set(values)].sort(compareText) };
}

/**
 * The latest value stored under a metadata key, since an edit can leave more than one row
 * for it: newest `updated_at` wins, then newest `created_at`, as the post codecs resolve it.
 */
function latestValue(rows: ReadonlyArray<schema.SelectPostMeta>, key: string): string | undefined {
	let latest: schema.SelectPostMeta | undefined;
	for (let row of rows) {
		if (row.key !== key) continue;
		if (
			latest === undefined ||
			row.updated_at > latest.updated_at ||
			(row.updated_at === latest.updated_at && row.created_at > latest.created_at)
		) {
			latest = row;
		}
	}
	return latest?.value;
}

/**
 * Whether every key a result shows is blank at its latest value, as for a bookmark created
 * with no metadata, which still stores the empty description every bookmark starts with.
 */
function isBlankMeta(rows: ReadonlyArray<schema.SelectPostMeta>): boolean {
	return RESULT_META_KEYS.every((key) => (latestValue(rows, key) ?? "").trim() === "");
}

/** Reads a projected JSON tag array back, keeping only strings; anything else reads as none. */
function tagsOf(stored: string): Array<string> {
	try {
		let parsed: unknown = JSON.parse(stored);
		if (!Array.isArray(parsed)) return [];
		return parsed.filter((tag): tag is string => typeof tag === "string" && !isMembershipTag(tag));
	} catch {
		return [];
	}
}

/**
 * The projection tags filing a post in its collection topics, which the `topic:` filter
 * matches: every topic its `topics` meta names, plus a chapter's story.
 *
 * @param stored The post's `topics` meta.
 * @param extra Topic ids the post belongs to through a field of its own, such as `story_id`.
 */
function membershipTags(stored: string | undefined, ...extra: Array<string>): Array<string> {
	let ids = [...topicIdsOf(stored), ...extra.map((id) => id.trim()).filter(Boolean)];
	return [...new Set(ids)].map(membershipTag);
}

/** The columns of a matched `post_search` row a result is read back from. */
type MatchedRow = Pick<schema.SelectPostSearch, "id" | "post_id" | "tags" | "content">;

/** `lower(?)` placeholders for each value, for an `in` list compared without case. */
function lowered(values: ReadonlyArray<string>): string {
	return values.map(() => "lower(?)").join(", ");
}

/**
 * The stored tags a `tag:` filter's values stand for. A value written `name@version` with a
 * SemVer version stands for itself and every `name@` tag at that version or a newer one that
 * keeps its leading element (`^`), so `remix@3.0.0` finds a post tagged `remix@3.2.6`; any
 */
async function expandTags(db: Database, values: ReadonlyArray<string>): Promise<Array<string>> {
	let expanded = new Set<string>();

	for (let value of values) {
		let tag = value.trim();
		expanded.add(tag);

		let at = tag.lastIndexOf("@");
		if (at <= 0) continue;

		let name = tag.slice(0, at);
		let version = tag.slice(at + 1);
		let pattern = `${name.toLowerCase().replace(/[\\%_]/g, "\\$&")}@%`;
		let result = await db.exec(
			rawSql(
				`select distinct "value" from "post_search", json_each("post_search"."tags") where lower("value") like ? escape '\\'`,
				[pattern],
			),
		);

		for (let row of (result.rows ?? []) as Array<{ value: unknown }>) {
			if (typeof row.value !== "string") continue;
			if (satisfies(row.value.slice(row.value.lastIndexOf("@") + 1), "^", version))
				expanded.add(row.value);
		}
	}

	return [...expanded];
}

/** Whether the post's projected tags hold any of `values`, compared without case. */
function hasTag(values: ReadonlyArray<string>, exclude: boolean): SqlStatement {
	let tags = values.map((value) => value.trim());
	return rawSql(
		`${exclude ? "not " : ""}exists (select 1 from json_each("post_search"."tags") where lower("value") in (${lowered(tags)}))`,
		tags,
	);
}

/**
 * Whether the post is in any of the languages named, matched on whole subtags: `es` matches
 * `es` and `es-AR`, `es-AR` only `es-AR`. A language's name (`spanish`, `español`) reads as
 * its tag.
 */
function inLanguage(values: ReadonlyArray<string>, exclude: boolean): SqlStatement {
	let tags = values.map((value) => {
		let tag = value.trim().toLowerCase().replaceAll("_", "-");
		return LANGUAGE_NAMES[tag] ?? tag;
	});
	let tests = tags.map(() => `(${POST_LANGUAGE} = ? or ${POST_LANGUAGE} like ? || '-%')`);
	let match = `(${tests.join(" or ")})`;
	return rawSql(
		exclude ? `not ${match}` : match,
		tags.flatMap((tag) => [tag, tag]),
	);
}

/**
 * Narrows the kinds a search reaches by one `kind:` filter: a positive one keeps the kinds it
 * names, an exclusion drops them. A name that is no kind reaches nothing.
 */
function narrowKinds(kinds: Set<Kind>, filter: SearchFilter): Set<Kind> {
	let named = new Set(
		filter.values.flatMap((value) => {
			let kind = kindNamed(value);
			return kind === null ? [] : [kind];
		}),
	);
	return new Set([...kinds].filter((kind) => named.has(kind) !== filter.exclude));
}

/**
 * The rows matching a query in publication order, as a page reads them: the date lives in
 * `posts`, so the statement joins it (`coalesce(published_at, created_at)`), and ties fall
 * back to the projection's id in the same direction, so paging stays stable.
 */
class ByPublication implements OffsetQuery<MatchedRow> {
	#db: Database;
	#conditions: ReadonlyArray<SqlStatement>;
	#direction: "asc" | "desc";
	#limit: number | null;
	#offset: number;

	constructor(
		db: Database,
		conditions: ReadonlyArray<SqlStatement>,
		direction: "asc" | "desc",
		limit: number | null = null,
		offset = 0,
	) {
		this.#db = db;
		this.#conditions = conditions;
		this.#direction = direction;
		this.#limit = limit;
		this.#offset = offset;
	}

	limit(value: number): ByPublication {
		return new ByPublication(this.#db, this.#conditions, this.#direction, value, this.#offset);
	}

	offset(value: number): ByPublication {
		return new ByPublication(this.#db, this.#conditions, this.#direction, this.#limit, value);
	}

	async count(): Promise<number> {
		let where = this.#where();
		let result = await this.#db.exec(
			rawSql(`select count(*) as "count" from "post_search" where ${where.text}`, where.values),
		);
		return Number(result.rows?.[0]?.count ?? 0);
	}

	async all(): Promise<Array<MatchedRow>> {
		let where = this.#where();
		let window =
			this.#limit === null
				? ""
				: ` limit ${Math.max(0, Math.trunc(this.#limit))} offset ${Math.max(0, Math.trunc(this.#offset))}`;
		let result = await this.#db.exec(
			rawSql(
				`select "post_search"."id", "post_search"."post_id", "post_search"."tags", "post_search"."content" from "post_search" join "posts" on "posts"."id" = "post_search"."post_id" where ${where.text} order by (${PUBLICATION_MS}) ${this.#direction}, "post_search"."id" ${this.#direction}${window}`,
				where.values,
			),
		);
		return (result.rows ?? []) as Array<MatchedRow>;
	}

	/** Every condition joined with `and`, each in parentheses. */
	#where(): SqlStatement {
		return rawSql(
			this.#conditions.map((condition) => `(${condition.text})`).join(" and "),
			this.#conditions.flatMap((condition) => [...condition.values]),
		);
	}
}

/**
 * Whether a projection holds nothing to find or show: no title and no content, as for a post
 * whose metadata was never saved. Such a post stays out of search, as it stays off its listing.
 */
function isBlank(projection: Projection): boolean {
	return projection.title.trim() === "" && projection.content.trim() === "";
}
