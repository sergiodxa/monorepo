/**
 * A `Response` whose headers keep `Set-Cookie`. A browser builds a script-made
 * response's headers under a guard that silently drops that name, so in the hidden
 * view a session cookie would never reach the page; `serve()` installs this class in its place.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The built-in `Response`, kept so the replacement can extend it and be put back. */
const NATIVE_RESPONSE = globalThis.Response;

/**
 * Every header the response was given, `Set-Cookie` included, plus the ones the
 * browser adds on its own, such as the `Content-Type` of a string body.
 */
export class BridgeResponse extends NATIVE_RESPONSE {
	#headers: Headers;

	constructor(body?: BodyInit | null, init?: ResponseInit) {
		super(body, init);
		this.#headers = new Headers(init?.headers);
		let own: unknown = Reflect.get(NATIVE_RESPONSE.prototype, "headers", this);
		if (own instanceof Headers) {
			for (let [name, value] of own) {
				if (!this.#headers.has(name)) this.#headers.set(name, value);
			}
		}
	}

	override get headers(): Headers {
		return this.#headers;
	}

	/** A copy that keeps the same unguarded headers, so cloning keeps the cookie. */
	override clone(): Response {
		let copy = super.clone();
		return new BridgeResponse(copy.body, {
			status: copy.status,
			statusText: copy.statusText,
			headers: this.#headers,
		});
	}
}

/**
 * Makes every `new Response(…)` in this realm keep `Set-Cookie`. Code reads the
 * global when it builds a response, so installing it before the first request covers
 * the router and its middleware. Installing twice leaves one replacement in place.
 */
export function installResponse() {
	if (globalThis.Response !== NATIVE_RESPONSE) return;
	globalThis.Response = BridgeResponse;
}
