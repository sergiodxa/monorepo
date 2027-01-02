/**
 * The cache policy for a page rendered from the deploy. The colo keeps that copy
 * until the next deploy: the key names the build, so a new deploy never reads it,
 * and the shared age only bounds how long an unused copy may sit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { conditional, etag, policy, vary } from "@sdxc/http/cache";
import { isSuccess } from "@sdxc/result";
import { waitUntil } from "cloudflare:workers";

import { rememberedTabsVariant } from "~/app/services/remembered-tabs";

/**
 * How long a browser reuses its own copy before it asks again. The answer then
 * carries this build's validator, so a deploy replaces the copy on that check.
 */
const CLIENT_MAX_AGE = "5 minutes";

/**
 * How long a shared cache may keep a copy of one build. The colo's key includes
 * the build, so this is a cap on abandoned copies, not how a deploy reaches readers.
 */
const DEPLOY_MAX_AGE = "365 days";

/**
 * Names the build every page was rendered from. The bundler stamps it in; a runner that
 * evaluates this module without that step, such as the test environment, gets a constant.
 * The dev server stamps `null`: its code changes under one process, so no name covers it.
 */
function buildId(): string | null {
	return typeof __BUILD_ID__ === "undefined" ? "development" : __BUILD_ID__;
}

/**
 * A page the caller has already rendered, or a function that renders it. The function
 * runs only when this build has no stored copy.
 */
type Rendered = Response | (() => Response | Promise<Response>);

/**
 * Gives a rendered page its cache policy and its validator, answers a repeat from the
 * colo's copy of this build, and stores a miss there. A reader who has picked a code
 * tab gets a private response rendered for them, never the shared copy.
 *
 * @param request - The incoming request, carrying the reader's validators.
 * @param source - The rendered page, or a function that renders it once this build misses.
 * @param variant - What else the page was rendered from, for the parts of it that come from outside the bundle. Naming it here is what retires a reader's copy when one of those moves between deploys.
 * @returns The page with its policy and validator, or a `304`.
 */
export async function withBundleCache(
	request: Request,
	source: Rendered,
	variant = "",
): Promise<Response> {
	let hit = await readDeployCache(request, variant);
	if (hit) return hit;

	let response = typeof source === "function" ? await source() : source;
	let body = await response.text();
	let headers = await cacheHeaders(request, response.headers, variant, response.status);
	writeDeployCache(request, variant, new Response(body, { status: response.status, headers }));
	return await conditional(
		request,
		inOneChunk(new TextEncoder().encode(body), { status: response.status, headers }),
	);
}

/**
 * The response headers with the page's cache policy, `Vary` and validator applied, shared by
 * the buffered and the streamed paths so both answer a reader's copy the same way.
 */
async function cacheHeaders(
	request: Request,
	source: Headers,
	variant: string,
	status: number,
): Promise<Headers> {
	let headers = new Headers(source);

	/**
	 * A page renders the code-tab choices the reader picked, so their picks stay in their
	 * own browser. The shared copy is the page every reader gets before anyone has picked,
	 * and only a successful one is worth keeping for the life of the build.
	 */
	let selections = rememberedTabsVariant(request.headers.get("Cookie"));
	let shared = selections === "" && status === 200;

	/**
	 * A stored copy is what a reader should get, and what an author editing the page
	 * beside it should not: the bundle changes on every save in development, so the
	 * browser revalidates each time and the tag below still answers `304` when the
	 */
	let stored = import.meta.env.PROD
		? policy({
				visibility: shared ? "public" : "private",
				maxAge: CLIENT_MAX_AGE,
				sMaxAge: shared ? DEPLOY_MAX_AGE : undefined,
			})
		: policy({ visibility: "public", noCache: true });

	headers.set("Cache-Control", stored.toString());
	vary(headers, "Cookie");

	let build = buildId();
	if (build !== null) {
		let tag = await etag(`${build}:${new URL(request.url).pathname}:${selections}:${variant}`, {
			weak: true,
		});
		if (isSuccess(tag)) headers.set("ETag", tag.data);
	}

	return headers;
}

/** The request headers that make a render answer `304`, dropped from the render a cache stores. */
const VALIDATOR_HEADERS = ["If-None-Match", "If-Modified-Since"];

/**
 * Answers a repeat `GET` from the colo's copy of this build, keyed by address, build and
 * `variant`, and stores a miss there. A shared page is buffered so the colo can keep it;
 * a private page keeps the renderer's stream. Outside the Workers runtime, or in
 * development, every request renders.
 *
 * @param request - The incoming request, whose validators are answered on either path.
 * @param variant - What the page was rendered from beyond its address, such as the cookies it read.
 * @param render - Renders the page for a request carrying no validators, so a miss always stores a whole page.
 * @returns The stored or freshly rendered page, or a `304` when the reader's copy is current.
 */
export async function withStreamCache(
	request: Request,
	variant: string,
	render: (request: Request) => Promise<Response>,
): Promise<Response> {
	let hit = await readDeployCache(request, variant);
	if (hit) return hit;

	let unvalidated = new Headers(request.headers);
	for (let name of VALIDATOR_HEADERS) unvalidated.delete(name);
	let rendered = await render(new Request(request, { headers: unvalidated }));
	let headers = await cacheHeaders(request, rendered.headers, variant, rendered.status);
	/**
	 * A public page is buffered before the colo stores it, so the write does not
	 * wait on the client reading the stream, and goes out as one chunk so a frame
	 * that loads it inlines all of it. A private or failed response keeps the
	 * renderer's body as it was.
	 */
	let share =
		request.method === "GET" &&
		rendered.status === 200 &&
		rendered.body !== null &&
		(headers.get("Cache-Control") ?? "").includes("public");
	if (!share) {
		return await conditional(
			request,
			new Response(rendered.body, { status: rendered.status, headers }),
		);
	}

	let bytes = new Uint8Array(await rendered.arrayBuffer());
	writeDeployCache(request, variant, new Response(bytes, { status: rendered.status, headers }));
	return await conditional(request, inOneChunk(bytes, { status: rendered.status, headers }));
}

/**
 * The colo's stored copy of this build, already carrying the reader's validator, or
 * nothing when this request has to render. A reader who picked a code tab never receives
 * the shared copy: their page is a different document.
 */
async function readDeployCache(request: Request, variant: string): Promise<Response | null> {
	if (rememberedTabsVariant(request.headers.get("Cookie")) !== "") return null;
	let cache = edgeCache();
	let key = deployCacheKey(request, variant);
	if (cache === null || key === null) return null;
	let hit = await cache.match(key);
	if (!hit) return null;
	let bytes = new Uint8Array(await hit.arrayBuffer());
	return await conditional(
		request,
		inOneChunk(bytes, { status: hit.status, headers: hit.headers }),
	);
}

/**
 * Keeps a successful public response under this build's key. A write that fails still
 * leaves the caller holding the response it already rendered.
 */
function writeDeployCache(request: Request, variant: string, response: Response): void {
	let cache = edgeCache();
	let key = deployCacheKey(request, variant);
	if (cache === null || key === null || !deployCacheable(request, response)) return;
	waitUntil(
		cache.put(key, response).then(
			() => undefined,
			() => undefined,
		),
	);
}

/** Whether this response is the shared copy of a successful GET for this build. */
function deployCacheable(request: Request, response: Response): boolean {
	if (request.method !== "GET" || response.status !== 200 || response.body === null) return false;
	return (response.headers.get("Cache-Control") ?? "").includes("public");
}

/**
 * The colo cache key for one build and variant, or nothing when this process has no
 * build name to bind the copy to.
 */
function deployCacheKey(request: Request, variant: string): string | null {
	let build = buildId();
	if (build === null || request.method !== "GET") return null;
	let key = new URL(request.url);
	key.searchParams.set("__edge", `${build}:${variant}`);
	return key.href;
}

/**
 * A page whose whole body arrives in one read. A blocking frame inlines only the first read of
 * the page it loads, and workerd reads a byte or string body in 4 KB pieces, so a page answered
 * from bytes is otherwise cut mid-markup wherever it runs past 4 KB.
 *
 * @param bytes - The whole page.
 * @param init - The page's status and headers.
 * @returns The page as a stream of exactly one chunk.
 */
export function inOneChunk(bytes: Uint8Array, init: ResponseInit): Response {
	let body = new ReadableStream<Uint8Array>({
		start(controller) {
			controller.enqueue(bytes);
			controller.close();
		},
	});
	return new Response(body, init);
}

/**
 * The colo's Workers cache, absent outside the Workers runtime. Cast, since the DOM's
 * `CacheStorage` type shadows the Workers declaration that has `default`.
 */
function edgeCache(): Cache | null {
	if (typeof caches === "undefined") return null;
	return (caches as unknown as { default?: Cache }).default ?? null;
}

/**
 * The values of the named cookies, in the order given, for a cache key: two readers whose
 * named cookies match share a stored copy, and any other cookie leaves the key alone.
 *
 * @param header - The request's `Cookie` header.
 * @param names - The cookies the page renders from.
 * @returns `name=value` pairs joined with `&`, with an empty value for a missing cookie.
 */
export function cookieVariant(header: string | null, names: readonly string[]): string {
	let pairs = new Map(
		(header ?? "").split(";").map((pair) => {
			let [name = "", ...value] = pair.trim().split("=");
			return [name, value.join("=")] as const;
		}),
	);
	return names.map((name) => `${name}=${pairs.get(name) ?? ""}`).join("&");
}
