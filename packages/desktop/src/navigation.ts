/**
 * Client navigation for pages on the app's custom scheme, where WebKit hands the page no
 * `navigate` event to intercept. Same-app links and forms reload the Remix top frame, so the
 * document is diffed in place and islands stay hydrated, and history moves with `pushState`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppRuntime, FrameHandle, FrameReloadOptions } from "remix/component";

/** The final page of each frame reload the bridge followed redirects for, by the reload's signal. */
const REDIRECTS = new WeakMap<AbortSignal, string>();

/** Forms whose next `submit` event goes to the browser, after a client submission failed. */
const RESUBMITTING = new WeakSet<HTMLFormElement>();

/** The `history.state` key that keeps an entry's scroll position. */
const SCROLL_KEY = "__sdxcDesktopScroll";

/** The event `navigate()` dispatches for a running {@link startNavigation} to take over. */
const NAVIGATE_EVENT = "sdxc-desktop:navigate";

/** How a navigation updates history and the page, read from `data-rmx-*` attributes or passed in. */
export interface NavigateOptions {
	/** A mounted named frame to reload instead of the whole page; an unknown name loads a document. */
	target?: string;
	/** The source the named `target` frame loads, when it differs from the URL history shows. */
	src?: string;
	/** Defaults to `replace` when the destination is the current page, else `push`. */
	history?: "push" | "replace";
	/**
	 * Scrolls to the top, or to the URL's fragment, once the page is in.
	 * @default true
	 */
	resetScroll?: boolean;
	/**
	 * Moves focus to the new page's `[autofocus]` element, else back to the document.
	 * @default true
	 */
	resetFocus?: boolean;
}

/** One navigation resolved from a link, a form or a `navigate()` call. */
export interface NavigationRequest extends NavigateOptions {
	/** The absolute URL history shows once the navigation lands, before any redirect. */
	href: string;
	method: "get" | "post";
	/** The submitted values of a POST. */
	body?: FormData;
	/** The form's encoding for a POST body. */
	encType?: string;
}

/** The part of the Remix runtime navigation drives: its frames. */
export interface NavigationRuntime {
	frames: AppRuntime["frames"];
}

/** A running client navigation, from {@link startNavigation}. */
export interface DesktopNavigation {
	/** Navigates to `href` the way a link click does, resolving once the page is in. */
	navigate(href: string, options?: NavigateOptions): Promise<void>;
	/** Removes the listeners and hands scroll restoration back to WebKit. */
	dispose(): void;
}

/** What `navigate()` hands to the running navigation through its event. */
interface NavigateDetail {
	href: string;
	options: NavigateOptions;
	done: () => void;
}

/** A scroll position kept on a history entry. */
interface ScrollPosition {
	x: number;
	y: number;
}

/**
 * Notes that the frame reload behind `signal` landed on `url` after redirects, so the
 * navigation shows that URL. The frame resolver calls it for every redirected response.
 */
export function recordRedirect(signal: AbortSignal | undefined, url: string): void {
	if (signal !== undefined) REDIRECTS.set(signal, url);
}

/**
 * Takes over same-app link clicks, form submissions and back/forward in this page, so each
 * reloads `runtime`'s top frame instead of loading a document. Anything the runtime cannot
 * finish falls back to the document load the browser would have made.
 *
 * @example let navigation = startNavigation(run({ resolveFrame, loadModule }));
 */
export function startNavigation(runtime: NavigationRuntime): DesktopNavigation {
	let controller = new AbortController();
	let { signal } = controller;
	let restoration = history.scrollRestoration;
	let latest = 0;
	history.scrollRestoration = "manual";

	/** Reloads the frame `request` names and moves history once it lands; `fallback` runs on failure. */
	async function visit(request: NavigationRequest, fallback: () => void): Promise<void> {
		latest += 1;
		let visitId = latest;
		let top = runtime.frames.top;
		let frame = request.target === undefined ? top : runtime.frames.get(request.target);
		if (frame === undefined) return fallback();
		rememberScroll();
		let reload = await settle(frame.reload(reloadOptions(request, frame === top)));
		if (reload === null) return fallback();
		if (reload.aborted || visitId !== latest) return;
		let destination = frame === top ? (REDIRECTS.get(reload) ?? request.href) : request.href;
		top.src = destination;
		let mode = historyMode(request, destination, location.href);
		if (mode === "push") history.pushState(entryState(), "", destination);
		else history.replaceState(entryState(), "", destination);
		if (request.resetScroll !== false) scrollToDestination(destination);
		if (request.resetFocus !== false) resetFocus();
	}

	/** Reloads the top frame on the entry back/forward moved to, then restores its scroll. */
	async function traverse(event: PopStateEvent): Promise<void> {
		let top = runtime.frames.top;
		if (withoutHash(location.href) === withoutHash(top.src)) return;
		latest += 1;
		let visitId = latest;
		let reload = await settle(top.reload({ src: location.href }));
		if (reload === null) return location.reload();
		if (reload.aborted || visitId !== latest) return;
		let position = scrollOf(event.state);
		window.scrollTo(position.x, position.y);
	}

	window.addEventListener(
		"click",
		(event) => {
			let request = linkRequest(event);
			if (request === null) return;
			event.preventDefault();
			void visit(request, () => location.assign(request.href));
		},
		{ signal },
	);
	window.addEventListener(
		"submit",
		(event) => {
			let form = event.target;
			if (event.defaultPrevented || !(form instanceof HTMLFormElement)) return;
			if (RESUBMITTING.delete(form)) return;
			let submitter = submitterOf(event);
			let request = formRequest(form, submitter);
			if (request === null) return;
			event.preventDefault();
			void visit(request, () => submitNatively(form, submitter, request));
		},
		{ signal },
	);
	window.addEventListener("popstate", (event) => void traverse(event), { signal });
	window.addEventListener(
		NAVIGATE_EVENT,
		(event) => {
			let detail = (event as CustomEvent<NavigateDetail>).detail;
			let request = navigateRequest(detail.href, detail.options);
			if (request === null) return;
			event.preventDefault();
			void visit(request, () => assign(detail.href, detail.options)).then(() => detail.done());
		},
		{ signal },
	);

	return {
		navigate,
		dispose() {
			controller.abort();
			history.scrollRestoration = restoration;
		},
	};
}

/**
 * Navigates to `href` through the page's running {@link startNavigation}, or as a
 * document load when none is running or `href` leaves the app.
 *
 * @example await navigate("/notes/2");
 */
export async function navigate(href: string, options: NavigateOptions = {}): Promise<void> {
	let { promise, resolve } = Promise.withResolvers<void>();
	let detail: NavigateDetail = { href, options, done: resolve };
	let event = new CustomEvent(NAVIGATE_EVENT, { cancelable: true, detail });
	if (window.dispatchEvent(event)) {
		assign(href, options);
		resolve();
	}
	return promise;
}

/**
 * The navigation a click asks for, or `null` when the browser should handle it: a modified
 * or non-primary click, a download, another window or app, `data-rmx-document`, or a jump
 * to a fragment of the current page.
 */
export function linkRequest(event: MouseEvent): NavigationRequest | null {
	if (event.defaultPrevented || event.button !== 0) return null;
	if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
	let link = event.target instanceof Element ? event.target.closest("a[href], area[href]") : null;
	if (!(link instanceof HTMLAnchorElement || link instanceof HTMLAreaElement)) return null;
	if (link.hasAttribute("download") || link.hasAttribute("data-rmx-document")) return null;
	if (!opensHere(link.target) || link.relList.contains("external")) return null;
	let url = sameAppURL(link.href);
	if (url === null || isFragmentJump(url)) return null;
	return {
		href: url.href,
		method: "get",
		...navigationAttributes((name) => link.getAttribute(name)),
	};
}

/**
 * The navigation submitting `form` with `submitter` asks for, honoring the submitter's
 * `formaction`, `formmethod`, `formenctype` and `formtarget`; `null` for a dialog form,
 * another window, another origin or `data-rmx-document`. A GET carries its values in the URL.
 */
export function formRequest(
	form: HTMLFormElement,
	submitter: HTMLButtonElement | HTMLInputElement | null,
): NavigationRequest | null {
	let attribute = (name: string, submitterName = name) =>
		submitter?.hasAttribute(submitterName)
			? submitter.getAttribute(submitterName)
			: form.getAttribute(name);
	let method = (
		submitter?.hasAttribute("formmethod") ? submitter.formMethod : form.method
	).toLowerCase();
	if (method === "dialog" || attribute("data-rmx-document") !== null) return null;
	if (!opensHere(attribute("target", "formtarget") ?? "")) return null;
	let url = sameAppURL(submitter?.hasAttribute("formaction") ? submitter.formAction : form.action);
	if (url === null) return null;
	let body = new FormData(form, submitter);
	let options = navigationAttributes((name) => attribute(name));
	if (method !== "post") {
		url.search = queryOf(body);
		return { href: url.href, method: "get", ...options };
	}
	let encType = submitter?.hasAttribute("formenctype") ? submitter.formEnctype : form.enctype;
	return { href: url.href, method: "post", body, encType, ...options };
}

/**
 * Whether the destination replaces the current entry: as asked, else when it is the page
 * already shown (a form posting back to itself), as browsers treat a same-URL navigation.
 */
export function historyMode(
	request: NavigateOptions,
	destination: string,
	current: string,
): "push" | "replace" {
	if (request.history !== undefined) return request.history;
	return withoutHash(destination) === withoutHash(current) ? "replace" : "push";
}

/** The request for a `navigate()` call, or `null` for a URL outside the app. */
function navigateRequest(href: string, options: NavigateOptions): NavigationRequest | null {
	let url = sameAppURL(href);
	if (url === null) return null;
	return { ...options, href: url.href, method: "get" };
}

/** What the frame reloads: the top frame the destination, a named frame its own source. */
function reloadOptions(request: NavigationRequest, isTop: boolean): FrameReloadOptions {
	let src = isTop ? request.href : (request.src ?? request.href);
	if (request.method === "get") return { src };
	return { src, method: "post", body: request.body, encType: request.encType };
}

/** The reload's signal, or `null` when the reload failed. */
async function settle(reload: ReturnType<FrameHandle["reload"]>): Promise<AbortSignal | null> {
	try {
		return await reload;
	} catch {
		return null;
	}
}

/** Sends a form the browser's way after a client submission failed; a GET loads its URL. */
function submitNatively(
	form: HTMLFormElement,
	submitter: HTMLButtonElement | HTMLInputElement | null,
	request: NavigationRequest,
): void {
	if (request.method === "get" || !form.isConnected) return location.assign(request.href);
	RESUBMITTING.add(form);
	form.requestSubmit(submitter?.form === form ? submitter : null);
}

/** Loads `href` as a document, replacing the entry when asked. */
function assign(href: string, options: NavigateOptions): void {
	if (options.history === "replace") location.replace(href);
	else location.assign(href);
}

/** The button or input that submitted the form, when the event names one. */
function submitterOf(event: Event): HTMLButtonElement | HTMLInputElement | null {
	let submitter = event instanceof SubmitEvent ? event.submitter : null;
	if (submitter instanceof HTMLButtonElement || submitter instanceof HTMLInputElement)
		return submitter;
	return null;
}

/** The navigation options a link or form declares with Remix's `data-rmx-*` attributes. */
function navigationAttributes(read: (name: string) => string | null): NavigateOptions {
	let options: NavigateOptions = {};
	let target = read("data-rmx-target");
	if (target !== null) options.target = target;
	let src = read("data-rmx-src");
	if (src !== null) options.src = new URL(src, document.baseURI).href;
	let mode = read("data-rmx-history");
	if (mode === "push" || mode === "replace") options.history = mode;
	if (isOff(read("data-rmx-reset-scroll"))) options.resetScroll = false;
	if (isOff(read("data-rmx-reset-focus"))) options.resetFocus = false;
	return options;
}

/** Whether a `data-rmx-reset-*` value turns the reset off. */
function isOff(value: string | null): boolean {
	return value === "false" || value === "manual";
}

/** Whether a link or form `target` keeps the navigation in this page. */
function opensHere(target: string): boolean {
	return target === "" || target.toLowerCase() === "_self";
}

/** `href` as a URL on this page's origin, or `null` for another origin or an invalid URL. */
function sameAppURL(href: string): URL | null {
	let url = URL.parse(href, document.baseURI);
	if (url === null || url.origin !== location.origin) return null;
	return url;
}

/** Whether `url` only moves to a fragment of the page already shown, which the browser scrolls to. */
function isFragmentJump(url: URL): boolean {
	return url.hash !== "" && withoutHash(url.href) === withoutHash(location.href);
}

/** `href` without its fragment. */
function withoutHash(href: string): string {
	let index = href.indexOf("#");
	return index === -1 ? href : href.slice(0, index);
}

/** A GET form's values as a query string; a file contributes its name, as browsers send it. */
function queryOf(body: FormData): string {
	let query = new URLSearchParams();
	for (let [name, value] of body)
		query.append(name, typeof value === "string" ? value : value.name);
	return query.toString();
}

/** Saves the current scroll position on the current history entry, keeping its other state. */
function rememberScroll(): void {
	let state: unknown = history.state;
	let base = typeof state === "object" && state !== null ? state : {};
	history.replaceState({ ...base, [SCROLL_KEY]: { x: window.scrollX, y: window.scrollY } }, "");
}

/** The state a new entry starts with: scrolled to the top. */
function entryState(): Record<string, ScrollPosition> {
	return { [SCROLL_KEY]: { x: 0, y: 0 } };
}

/** The scroll position saved on an entry's state, the top for an entry without one. */
function scrollOf(state: unknown): ScrollPosition {
	if (typeof state !== "object" || state === null) return { x: 0, y: 0 };
	let saved: unknown = Reflect.get(state, SCROLL_KEY);
	if (typeof saved !== "object" || saved === null) return { x: 0, y: 0 };
	let x: unknown = Reflect.get(saved, "x");
	let y: unknown = Reflect.get(saved, "y");
	return { x: typeof x === "number" ? x : 0, y: typeof y === "number" ? y : 0 };
}

/** Scrolls to the destination's fragment target, else to the top. */
function scrollToDestination(destination: string): void {
	let hash = new URL(destination).hash;
	let element = hash === "" ? null : document.getElementById(decodeURIComponent(hash.slice(1)));
	if (element !== null) element.scrollIntoView();
	else window.scrollTo(0, 0);
}

/** Focuses the new page's `[autofocus]` element, else returns focus to the document. */
function resetFocus(): void {
	let autofocus = document.querySelector("[autofocus]");
	if (autofocus instanceof HTMLElement) return autofocus.focus();
	if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
}
