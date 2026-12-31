/**
 * The one call that sends Keel an event, written in TypeScript. The hero and the metering
 * chapter both show it, so a reader meets the same line of integration twice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** One usage event sent from a Node request handler. */
export const TRACK_USAGE_TS = `import { Keel } from "@keel/node";

let keel = new Keel(env.KEEL_SECRET);

await keel.events.send({
	customer: "cus_orbitkit",
	meter: "api_requests",
	value: 1,
	idempotencyKey: request.id,
});`;
