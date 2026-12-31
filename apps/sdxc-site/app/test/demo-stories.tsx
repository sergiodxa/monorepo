/**
 * Renders the showcase's demos for their stories: each demo's real pages, inside the document
 * their controllers put around them, with what their frames load read ahead, since a story answers
 * at once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StoryFrames } from "@sdxc/stories";
import type { RemixNode } from "remix/component";

import { unwrap } from "@sdxc/result";
import { renderToStream } from "remix/component/server";

import type { DemoApp, DemoAppRequest, DemoAppScreen } from "~/resources/views/demo-apps";
import type { DemoBlogSite, DemoBlogView } from "~/resources/views/demo-blogs";
import type { DemoDocsSite } from "~/resources/views/demo-docs";
import type { DemoPersonalSite } from "~/resources/views/demo-personal";
import type { DemoLanding } from "~/resources/views/demos";

import {
	findFeaturedPost,
	findNeighbourPosts,
	findRelatedPosts,
	listPosts,
	listSeries,
	readArticle,
} from "~/app/services/demo-blogs";
import { searchDemoDocs } from "~/app/services/demo-docs-search";
import { STORY_ASSETS, StoryPage } from "~/app/test/stories";
import { demoAppHref } from "~/resources/views/demo-apps";
import DemoAppDocument from "~/resources/views/demo-apps/document";
import { demoBlogHref } from "~/resources/views/demo-blogs";
import { demoDocsHref } from "~/resources/views/demo-docs";
import { DemoDocsFeedback } from "~/resources/views/demo-docs/feedback";
import { DemoDocsHome, DemoDocsSearch } from "~/resources/views/demo-docs/pages";
import { DemoDocsArticle, DemoDocsShell, SEARCH_PAGE } from "~/resources/views/demo-docs/shell";
import { demoPersonalHref } from "~/resources/views/demo-personal";
import routes from "~/routes/web";

/** The origin a demo's request names, which none of its pages prints. */
const ORIGIN = "https://example.com";

/** What answers a frame's address, given the frame's name. */
type LoadFrame = (url: URL, name?: string) => Promise<RemixNode>;

/**
 * What one page's frames load, read ahead. Several frames of a page may share an address and
 * differ in name, which a story file is not told, so each address answers in the order the page
 * asked for it, from the start every time the page is drawn.
 */
class FrameStore {
	#answers = new Map<string, RemixNode[]>();
	#asked = new Map<string, number>();

	/** Every path one of the page's frames loads. */
	get paths(): string[] {
		return [...this.#answers.keys()].map((address) => new URL(address, ORIGIN).pathname);
	}

	/** Renders a node to find the frames it mounts, and theirs in turn, and keeps what each loads. */
	async read(node: RemixNode, load: LoadFrame): Promise<void> {
		await drain(
			renderToStream(node, {
				resolveFrame: async (src, name) => {
					let url = new URL(src, ORIGIN);
					let answers = this.#answers.get(addressOf(url)) ?? [];
					let index = answers.push(null) - 1;
					this.#answers.set(addressOf(url), answers);
					answers[index] = await load(url, name);
					await this.read(answers[index], load);
					return "";
				},
			}),
		);
	}

	/** Goes back to each address's first answer, for the page about to be drawn. */
	rewind(): void {
		this.#asked.clear();
	}

	/** The next answer of an address; its last one again once they have all been given. */
	answer(url: URL): RemixNode {
		let answers = this.#answers.get(addressOf(url)) ?? [];
		let asked = this.#asked.get(addressOf(url)) ?? 0;
		this.#asked.set(addressOf(url), asked + 1);
		return answers[Math.min(asked, answers.length - 1)] ?? null;
	}
}

/** What tells one frame's address from another, whichever origin it was read on. */
function addressOf(url: URL): string {
	return `${url.pathname}${url.search}`;
}

/** Reads a stream to its end, for what rendering it sets off. */
async function drain(stream: ReadableStream<Uint8Array>): Promise<void> {
	let reader = stream.getReader();
	while (!(await reader.read()).done);
}

/** Demo pages ready to be stories: the frames they load and each page by its path. */
export interface DemoPages {
	frames: StoryFrames;
	page: (path: string) => RemixNode;
}

/** One demo page and what its frames load. */
interface ReadPage {
	node: RemixNode;
	store: FrameStore;
}

/** Answers each page by its path, and every frame from the page drawn last. */
function pagesOf(pages: Map<string, ReadPage>): DemoPages {
	let stores = [...pages.values()].map((page) => page.store);
	let current = stores[0];
	return {
		frames: Object.fromEntries(
			stores.flatMap((store) =>
				store.paths.map((path) => [path, (url: URL) => current?.answer(url) ?? null] as const),
			),
		),
		page: (path) => {
			let page = pages.get(path);
			if (!page) throw new Error(`The demo page "${path}" was not read ahead`);
			current = page.store;
			current.rewind();
			return page.node;
		},
	};
}

/** A demo app's screens, as a visitor who has done nothing yet gets them. */
export async function demoAppPages(
	app: DemoApp,
	slug: string,
	paths: string[],
): Promise<DemoPages> {
	let pages = new Map<string, ReadPage>();
	let root = demoAppHref(slug)();
	let requestFor = (url: URL): DemoAppRequest => ({
		url,
		cookie: null,
		page: decodeURIComponent(url.pathname.slice(root.length)).replace(/^\//, ""),
	});
	let load: LoadFrame = async (url, name) => {
		let request = requestFor(url);
		if (request.page.startsWith("frames/")) {
			let part = request.page.slice("frames/".length);
			return (await app.frame?.(part, { ...request, page: part })) ?? null;
		}
		let named = name === undefined ? null : await app.target?.(name, request);
		return named ?? (await app.render(request)).body;
	};
	for (let path of paths) {
		let screen: DemoAppScreen = await app.render(
			requestFor(new URL(demoAppHref(slug)(path), ORIGIN)),
		);
		let store = new FrameStore();
		await store.read(screen.body, load);
		pages.set(path, {
			store,
			node: <DemoAppDocument assets={STORY_ASSETS} app={app} screen={screen} toast={null} />,
		});
	}
	return pagesOf(pages);
}

/** A demo landing whole, with the frames it answers itself. */
export async function demoLandingPage(demo: DemoLanding, slug: string): Promise<DemoPages> {
	let store = new FrameStore();
	let url = new URL(routes.showcase.demo.href({ slug }), ORIGIN);
	await store.read(demo.render(url), async (address, name = "") => {
		return demo.target?.(name, address) ?? null;
	});
	let node = <StoryPage siteFooter={false}>{demo.render(url)}</StoryPage>;
	return pagesOf(new Map([["", { node, store }]]));
}

/** A demo blog's feed at `""`, its about page at `"about"` and a post by its `kind/slug`. */
export async function demoBlogPages(
	site: DemoBlogSite,
	slug: string,
	paths: string[],
): Promise<DemoPages> {
	let href = demoBlogHref(slug);
	let posts = await listPosts(site);
	let pages = new Map<string, ReadPage>();
	let viewOf = async (path: string): Promise<DemoBlogView> => {
		if (path === "about") return { view: "about" };
		if (path === "") {
			return {
				view: "feed",
				feed: posts.slice(0, site.pageSize),
				type: null,
				page: 1,
				pageCount: Math.ceil(posts.length / site.pageSize),
				pageHref: (page) => `${href()}?page=${page}`,
				featured: findFeaturedPost(posts),
			};
		}
		let [kind = "", post = ""] = path.split("/");
		let article = unwrap(await readArticle(site, kind, post));
		if (!article) return { view: "not-found", path: href(path) };
		return {
			view: "post",
			article,
			...findNeighbourPosts(posts, article.post.path),
			related: findRelatedPosts(posts, article.post),
			series: listSeries(posts, article.post.series),
			commented: false,
		};
	};
	for (let path of paths) {
		let view = await viewOf(path);
		let draw = (headers?: HeadersInit) =>
			site.render(view, {
				site,
				slug,
				href,
				posts,
				request: new Request(new URL(href(path || undefined), ORIGIN), { headers }),
			});
		let store = new FrameStore();
		await store.read(draw(), async (_url, name = "") => draw({ "X-Remix-Target": name }));
		pages.set(path, { store, node: <StoryPage siteFooter={false}>{draw()}</StoryPage> });
	}
	return pagesOf(pages);
}

/** A demo docs site's hub at `""`, its search at `"search?q=…"` and an article by its path. */
export async function demoDocsPages(
	site: DemoDocsSite,
	slug: string,
	paths: string[],
): Promise<DemoPages> {
	let href = demoDocsHref(slug);
	let bodyOf = (path: string) => {
		let article = site.pages[path];
		if (article) {
			return (
				<DemoDocsShell
					site={site}
					slug={slug}
					activePath={href(path)}
					toc={article.toc}
					feedback={{ path, sent: false }}
				>
					<DemoDocsArticle site={site} slug={slug} path={path} page={article}>
						{article.render({ tab: () => undefined })}
					</DemoDocsArticle>
				</DemoDocsShell>
			);
		}
		if (path.startsWith(SEARCH_PAGE)) {
			let query = new URL(path, ORIGIN).searchParams.get("q") ?? "";
			return (
				<DemoDocsShell site={site} slug={slug} activePath={href(SEARCH_PAGE)} query={query}>
					<DemoDocsSearch
						site={site}
						slug={slug}
						query={query}
						results={searchDemoDocs(site, slug, query)}
					/>
				</DemoDocsShell>
			);
		}
		return (
			<DemoDocsShell site={site} slug={slug} activePath={href()}>
				<DemoDocsHome site={site} slug={slug} />
			</DemoDocsShell>
		);
	};
	let pages = new Map<string, ReadPage>();
	for (let path of paths) {
		let store = new FrameStore();
		let node = <StoryPage siteFooter={false}>{bodyOf(path)}</StoryPage>;
		await store.read(node, async () => <DemoDocsFeedback slug={slug} path={path} sent={false} />);
		pages.set(path, { node, store });
	}
	return pagesOf(pages);
}

/** A personal site's pages by their paths, and its own not-found page for a path it lacks. */
export async function demoPersonalPages(
	site: DemoPersonalSite,
	slug: string,
	paths: string[],
): Promise<DemoPages> {
	let href = demoPersonalHref(slug);
	let pages = new Map<string, ReadPage>();
	for (let path of paths) {
		let url = new URL(href(path), ORIGIN);
		let context = {
			slug,
			path,
			segments: path === "" ? [] : path.split("/"),
			query: url.searchParams,
			href,
			request: new Request(url),
		};
		let drawn = await site.render(context);
		pages.set(path, {
			store: new FrameStore(),
			node: <StoryPage siteFooter={false}>{drawn?.body ?? site.notFound(context)}</StoryPage>,
		});
	}
	return pagesOf(pages);
}
