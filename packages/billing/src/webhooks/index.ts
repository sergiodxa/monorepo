/**
 * The webhook endpoint as a class: it verifies a delivery, records it before
 * trusting it, deduplicates a replay, and hands the normalized event to one
 * handler, so an app writes handlers and none of the plumbing around them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RequestContext, RequestHandler } from "@remix-run/fetch-router";
import type { Result } from "@sdxc/result";

import { currentLog } from "@sdxc/logger";
import { readText } from "@sdxc/outbound";
import { isFailure } from "@sdxc/result";

import type { Billing } from "../core/contract.js";
import type { BillingEvent } from "../core/types.js";

import { BillingError } from "../core/errors.js";

/**
 * Splits an arm naming several deliveries into one arm per name, so a handler
 * key selects exactly the payload that key's delivery carries.
 */
type PerType<Event> = Event extends { type: infer Type extends string }
	? Type extends Type
		? Omit<Event, "type"> & { type: Type }
		: never
	: never;

/** Any router's request context, whatever params and entries its middleware built. */
// oxlint-disable-next-line typescript/no-explicit-any -- matches every route's params and entries
type AnyRequestContext = RequestContext<any, any>;

/** Every delivery name a handler can be keyed by. */
export type BillingEventType = BillingEvent["type"];

/**
 * The event one handler receives, narrowed to its own key, so a handler keyed
 * `order.paid` reaches `event.order` and nothing else.
 */
export type BillingEventOf<Type extends BillingEventType> = Extract<
	PerType<BillingEvent>,
	{ type: Type }
>;

/**
 * What a handler settles with: nothing, or a `Result` whose `Failure` reports
 * the error the endpoint turns into a retry when the error is retryable.
 */
export type BillingWebhookOutcome = void | Result<unknown, Error>;

/**
 * What an app does about one kind of delivery. A returned `Failure` reports the
 * failure, and a thrown error is reported the same way, so the delivery is left
 * unprocessed and retried when the error is retryable.
 *
 * @template Type - The delivery name the handler is keyed by.
 * @template Context - The request context the endpoint is called with.
 */
export interface BillingWebhookHandler<
	Type extends BillingEventType,
	Context extends AnyRequestContext = RequestContext,
> {
	(
		event: BillingEventOf<Type>,
		context: Context,
	): BillingWebhookOutcome | Promise<BillingWebhookOutcome>;
}

/**
 * Handlers keyed by delivery name, derived from the event union so a misspelled
 * key is a type error and every handler sees a narrowed event. A name with no
 * handler is still acknowledged.
 *
 * @template Context - The request context every handler receives.
 */
export type BillingWebhookHandlers<Context extends AnyRequestContext = RequestContext> = {
	[Type in BillingEventType]?: BillingWebhookHandler<Type, Context>;
};

/**
 * The dispatch signature a name has already narrowed, so one lookup serves
 * every arm instead of a branch per delivery name.
 */
type BillingEventDispatch<Context> = (
	event: BillingEvent,
	context: Context,
) => BillingWebhookOutcome | Promise<BillingWebhookOutcome>;

/** One delivery as the store holds it, which is the row an audit reads. */
export interface WebhookDelivery {
	/** The platform's delivery id, which is the deduplication key. */
	id: string;
	/** Type of the object the delivery named, or `unknown` when it named none. */
	type: string;
	/** The body exactly as received, so a replay runs against the same bytes. */
	payload: string;
	/** Whether the signing secret proved this delivery. */
	valid: boolean;
	/** Whether a handler has already run to completion for it. */
	processed: boolean;
}

/**
 * Where deliveries are kept, so idempotency has a durable key while the table
 * stays the app's own. A row survives the request that wrote it, which is what
 * makes a replay cheap to detect and a wrong handler visible afterwards.
 */
export interface WebhookStore {
	/**
	 * Reads a recorded delivery.
	 *
	 * @param id - The platform's delivery id.
	 * @returns The row, or `null` when this delivery has never arrived.
	 */
	find(id: string): Promise<WebhookDelivery | null>;

	/**
	 * Writes a delivery, replacing any row sharing its id, before it is trusted.
	 *
	 * @param delivery - The delivery and the signature verdict on it.
	 */
	record(delivery: WebhookDelivery): Promise<void>;

	/**
	 * Marks a delivery handled, which is what a later replay is measured against.
	 *
	 * @param id - The platform's delivery id.
	 */
	markProcessed(id: string): Promise<void>;
}

/** What an endpoint is configured with beyond its provider and its handlers. */
export interface BillingWebhookOptions {
	/**
	 * Where deliveries are recorded. Omitting it dispatches every delivery,
	 * including a replay, so an app without a store makes its handlers idempotent.
	 */
	store?: WebhookStore | null;
	/**
	 * Decides whether a handler failure should be delivered again. Defaults to
	 * retrying a {@link BillingError} the platform marked retryable, since every
	 * other failure would repeat verbatim.
	 */
	retry?: (error: unknown, event: BillingEvent) => boolean;
	/**
	 * The most bytes a delivery's body may carry; one more and the endpoint stops
	 * reading and answers `413`. Defaults to 1 MiB, far above what a platform sends.
	 */
	maxBodyBytes?: number;
}

/** How large a body may be when `maxBodyBytes` is omitted: 1 MiB. */
const DEFAULT_MAX_BODY_BYTES = 1024 * 1024;

/** Acknowledgement, which is the answer to every authentic delivery that needs no retry. */
const OK = 200;

/** A body that broke off before it was read whole. */
const BAD_REQUEST = 400;

/** A forged delivery. */
const UNAUTHORIZED = 401;

/** A body past the cap, refused before its signature is checked. */
const CONTENT_TOO_LARGE = 413;

/** Asks the platform to deliver again, for a failure a retry can resolve. */
const RETRY_LATER = 503;

/** Stands in for the object type of a delivery that named no object. */
const UNNAMED_OBJECT = "unknown";

/**
 * Whether the same delivery can usefully arrive again: a platform that named a
 * rate limit will succeed on a later attempt.
 */
function retryableFailure(error: unknown): boolean {
	return error instanceof BillingError && error.retryable;
}

/**
 * Runs a handler and reduces both ways it can fail, a returned `Failure` and a
 * thrown error, to the one error the retry policy judges.
 *
 * @returns The failure to report, or `null` when the handler completed.
 */
async function settleHandler<Context>(
	handler: BillingEventDispatch<Context>,
	event: BillingEvent,
	context: Context,
): Promise<{ error: unknown } | null> {
	try {
		let outcome = await handler(event, context);
		return outcome !== undefined && isFailure(outcome) ? { error: outcome.error } : null;
	} catch (error) {
		return { error };
	}
}

/**
 * Keeps deliveries for the life of the process, which is what a test drives a
 * redelivery against without standing up a table.
 *
 * @example
 * let store = new MemoryWebhookStore();
 * let endpoint = new BillingWebhook(billing, handlers, { store });
 */
export class MemoryWebhookStore implements WebhookStore {
	#deliveries = new Map<string, WebhookDelivery>();

	/** Every delivery recorded so far, in arrival order, for an assertion on the trail. */
	get deliveries(): readonly WebhookDelivery[] {
		return [...this.#deliveries.values()];
	}

	/**
	 * Reads a recorded delivery.
	 *
	 * @param id - The platform's delivery id.
	 * @returns A copy of the row, or `null` when this delivery has never arrived.
	 */
	async find(id: string): Promise<WebhookDelivery | null> {
		let delivery = this.#deliveries.get(id);
		return delivery === undefined ? null : { ...delivery };
	}

	/**
	 * Writes a delivery, replacing any row sharing its id.
	 *
	 * @param delivery - The delivery and the signature verdict on it.
	 */
	async record(delivery: WebhookDelivery): Promise<void> {
		this.#deliveries.set(delivery.id, { ...delivery });
	}

	/**
	 * Marks a delivery handled, ignoring an id that was never recorded.
	 *
	 * @param id - The platform's delivery id.
	 */
	async markProcessed(id: string): Promise<void> {
		let delivery = this.#deliveries.get(id);
		if (delivery !== undefined) this.#deliveries.set(id, { ...delivery, processed: true });
	}
}

/**
 * A billing webhook endpoint. It mounts as a route action and answers `200` to
 * everything it can account for, because an error response is how a platform
 * decides an endpoint is broken and stops calling it.
 *
 * @template Context - The router's request context, which every handler receives as is.
 * @example
 * export default new BillingWebhook<AppContext>(polar, {
 * 	async "order.paid"(event, ctx) { return ctx.db.grantAccess(event.order); },
 * });
 */
export class BillingWebhook<Context extends AnyRequestContext = RequestContext> {
	/**
	 * Answers one delivery: verifies it, records it with the verdict, skips a
	 * replay that already ran, and dispatches the normalized event. Bound to the
	 * instance, so `router.map(route, endpoint)` mounts it directly.
	 */
	readonly handler: RequestHandler<Context>;

	#provider: Billing;

	#handlers: BillingWebhookHandlers<Context>;

	#store: WebhookStore | null;

	#retry: (error: unknown, event: BillingEvent) => boolean;

	#maxBodyBytes: number;

	/**
	 * Creates the endpoint at module scope, so a misconfigured store surfaces at
	 * boot rather than on the first delivery.
	 *
	 * @param provider - The configured platform, which answers whether a delivery is authentic.
	 * @param handlers - What to do per delivery name; see {@link BillingWebhookHandlers}.
	 * @param options - Store, retry policy and body cap; see {@link BillingWebhookOptions}.
	 */
	constructor(
		provider: Billing,
		handlers: BillingWebhookHandlers<Context>,
		options: BillingWebhookOptions = {},
	) {
		this.#provider = provider;
		this.#handlers = handlers;
		this.#store = options.store ?? null;
		this.#retry = options.retry ?? retryableFailure;
		this.#maxBodyBytes = options.maxBodyBytes ?? DEFAULT_MAX_BODY_BYTES;

		this.handler = (context) => this.#respond(context);
	}

	/**
	 * Reads the body once, since the signature covers the exact bytes received
	 * and a second read of a consumed request yields nothing. Anyone can post here,
	 * so the read is capped before the signature is known. The invocation's
	 * log gets the delivery, the provider, and the verdict as fields, so a query
	 * finds every replay or forged delivery a connection received.
	 */
	async #respond(context: Context): Promise<Response> {
		let log = currentLog();
		let body = await readText(context.request, { maxBytes: this.#maxBodyBytes });

		if (isFailure(body)) {
			log?.warn("billing.webhook.unread_body", { error: body.error.message });

			let status = body.error.code === "too-large" ? CONTENT_TOO_LARGE : BAD_REQUEST;
			return new Response(null, { status });
		}

		let rawBody = body.data.text;

		let reference = this.#provider.webhooks.reference(context.request, rawBody);
		let valid = await this.#provider.webhooks.verify(context.request, rawBody);
		let objectType = reference?.object?.type ?? UNNAMED_OBJECT;

		log?.set({
			"billing.webhook": {
				provider: this.#provider.connection,
				delivery: reference?.deliveryId,
				object: objectType,
				valid,
			},
		});

		// The key is the delivery, never the object: one object produces many
		// distinct deliveries, and keying on it would drop all but the first.
		if (this.#store !== null && reference !== null) {
			let recorded = await this.#store.find(reference.deliveryId);

			if (recorded !== null && recorded.processed) {
				log?.set({ "billing.webhook": { duplicate: true } });
				log?.warn("billing.webhook.duplicate", { object: objectType });

				return new Response(null, { status: OK });
			}

			await this.#store.record({
				id: reference.deliveryId,
				type: objectType,
				payload: rawBody,
				valid,
				processed: false,
			});
		}

		if (!valid) {
			log?.warn("billing.webhook.invalid_signature");

			return new Response("invalid signature", { status: UNAUTHORIZED });
		}

		let event = await this.#provider.webhooks.event(context.request, rawBody);

		if (isFailure(event)) {
			log?.warn("billing.webhook.unreadable", { error: event.error.message });

			return new Response(null, { status: OK });
		}

		return this.#dispatch(event.data, reference?.deliveryId ?? null, context);
	}

	/**
	 * Runs the handler for a delivery, acknowledging a name nothing handles so
	 * the platform keeps the endpoint enabled, and leaving a failed delivery
	 * unprocessed so the trail shows which handler was wrong. A failure the
	 * platform will redeliver fails the log, since the request answers `503`;
	 * one acknowledged with `200` degrades it, since the request itself succeeded.
	 */
	async #dispatch(event: BillingEvent, key: string | null, context: Context): Promise<Response> {
		let log = currentLog();
		let handler = this.#handlers[event.type] as BillingEventDispatch<Context> | undefined;

		log?.set({ "billing.webhook": { event: event.type, handled: handler !== undefined } });

		if (handler === undefined) {
			log?.note("billing.webhook.unhandled", { event: event.type });
			await this.#settle(key);
			return new Response(null, { status: OK });
		}

		let failure = await settleHandler(handler, event, context);

		if (failure !== null) {
			if (this.#retry(failure.error, event)) {
				log?.fail(failure.error, { "billing.webhook": { retried: true } });
				return new Response(null, { status: RETRY_LATER });
			}

			log?.warn("billing.webhook.handler_failed", {
				event: event.type,
				error: failure.error instanceof Error ? failure.error.message : String(failure.error),
			});

			return new Response(null, { status: OK });
		}

		await this.#settle(key);

		return new Response(null, { status: OK });
	}

	/** Records that a delivery ran to completion, when a store is keeping the trail. */
	async #settle(key: string | null): Promise<void> {
		if (key !== null) await this.#store?.markProcessed(key);
	}
}
