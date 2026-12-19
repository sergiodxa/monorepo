/**
 * Draws a CAPTCHA widget into a container its provider's script left empty, loading that
 * script in explicit-render mode once per document, so a widget a frame swapped in after the
 * page loaded renders the same as one parsed with the page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** What a provider's global exposes once its script ran. */
export interface WidgetApi {
	/** Draws a widget into `container` and answers its id. */
	render(container: HTMLElement, options: Record<string, unknown>): unknown;
	/** Takes the widget `id` names off the page; providers without one need none. */
	remove?(id: unknown): void;
}

/** Where a provider's script lives and how it announces itself. */
export interface WidgetScript {
	/** The script's URL, before the explicit-render parameters are added. */
	src: string;
	/** The global the script defines, such as `turnstile`. */
	global: string;
	/** The global callback the script calls once it is ready. */
	callback: string;
}

/** Scripts on their way, by URL, so every widget on a page waits on one request. */
const LOADING = new Map<string, Promise<WidgetApi | null>>();

/**
 * The provider's API when its script already ran.
 *
 * @param global - The global the provider's script defines.
 */
function readApi(global: string): WidgetApi | null {
	let api: unknown = Reflect.get(window, global);
	if (typeof api !== "object" || api === null) return null;
	if (typeof Reflect.get(api, "render") !== "function") return null;
	return api as WidgetApi;
}

/**
 * The nonce the page's own scripts run under, which a script added later needs under a
 * nonce-based Content Security Policy. The browser hides it from the attribute, and the
 * property keeps it.
 */
function pageNonce(): string | undefined {
	for (let script of document.querySelectorAll<HTMLScriptElement>("script[nonce]")) {
		if (script.nonce) return script.nonce;
	}
	return undefined;
}

/**
 * Resolves the provider's API, adding its script to `<head>` the first time a widget asks.
 * A script that fails to load resolves `null` and is forgotten, so a later widget tries again.
 *
 * @param script - The provider's script.
 * @returns The provider's API, or `null` when its script could not load.
 */
export function loadWidgetApi(script: WidgetScript): Promise<WidgetApi | null> {
	let ready = readApi(script.global);
	if (ready) return Promise.resolve(ready);

	let pending = LOADING.get(script.src);
	if (pending) return pending;

	pending = new Promise<WidgetApi | null>((resolve) => {
		let url = new URL(script.src);
		url.searchParams.set("render", "explicit");
		url.searchParams.set("onload", script.callback);

		let element = document.createElement("script");
		element.src = url.href;
		element.async = true;
		let nonce = pageNonce();
		if (nonce) element.nonce = nonce;

		Reflect.set(window, script.callback, () => resolve(readApi(script.global)));
		element.addEventListener(
			"error",
			() => {
				LOADING.delete(script.src);
				element.remove();
				resolve(null);
			},
			{ once: true },
		);

		document.head.append(element);
	});

	LOADING.set(script.src, pending);
	return pending;
}

/** Resolves once the page finished loading, when every script it was parsed with has run. */
function pageLoaded(): Promise<void> {
	if (document.readyState === "complete") return Promise.resolve();
	return new Promise((resolve) => window.addEventListener("load", () => resolve(), { once: true }));
}

/**
 * The provider's API for a container the page already carries. The provider's script the
 * server rendered runs before the page finishes loading, and draws the containers parsed with
 * it; a container swapped in later finds it never ran, and the script is loaded explicitly.
 *
 * @param script - The provider's script.
 */
async function awaitWidgetApi(script: WidgetScript): Promise<WidgetApi | null> {
	await pageLoaded();
	return await loadWidgetApi(script);
}

/** How a provider takes one widget off the page. */
export type WidgetRemoval = "element" | "id";

/**
 * Draws a widget into `node` unless the provider's own script already drew it, and removes
 * it when `signal` aborts. A node taken off the page before the script arrives gets no widget.
 *
 * @param node - The container the widget renders into, inside the form it guards.
 * @param signal - Aborts when the container leaves the document.
 * @param script - The provider's script.
 * @param options - The provider's render options; unset entries keep its defaults.
 * @param removal - Whether the provider's `remove` takes the container, which reaches a widget
 *   its script drew too, or the id `render` answered.
 */
export function mountWidget(
	node: Element,
	signal: AbortSignal,
	script: WidgetScript,
	options: Record<string, unknown>,
	removal: WidgetRemoval = "id",
): void {
	let defined = Object.fromEntries(
		Object.entries(options).filter(([, value]) => value !== undefined),
	);

	void awaitWidgetApi(script).then((api) => {
		if (api === null || signal.aborted || !(node instanceof HTMLElement)) return;
		let id = node.childElementCount > 0 ? undefined : api.render(node, defined);
		let target = removal === "element" ? node : id;
		if (target === undefined) return;
		signal.addEventListener("abort", () => api.remove?.(target), { once: true });
	});
}
