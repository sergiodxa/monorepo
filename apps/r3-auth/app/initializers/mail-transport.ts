/**
 * How mail leaves this worker: the `EMAIL` binding in production, the development server's
 * output locally, and the `email` job `ctx.email.queue()` hands deliveries to. All of it runs
 * only in the Worker; the command line brings a transport of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { QueuedEmail, Transport } from "@sdxc/mail";

import { CloudflareTransport } from "@sdxc/mail/cloudflare";
import { PrintTransport } from "@sdxc/mail/print";
import { env } from "cloudflare:workers";

import jobs from "~/app/jobs";

/** The isolate's transport, opened by the first message any mailer sends. */
let opened: Transport | undefined;

/**
 * Opens the transport this environment sends through. `bun dev` prints each message, so a
 * sign-in code or a reset link is read where the server runs and reaches no inbox.
 */
function open(): Transport {
	if (import.meta.env.MODE === "development") {
		return new PrintTransport({ write: (text) => process.stderr.write(`\n${text}\n`) });
	}
	return new CloudflareTransport(env.EMAIL);
}

/**
 * The transport every Worker mailer delivers through. It opens on the first send, so building
 * a mailer for a request or a job that sends nothing reads no binding.
 *
 * @example mailer({ transport, from: MAIL_FROM, mail });
 */
export const transport: Transport = {
	async send(message) {
		opened ??= open();
		return await opened.send(message);
	},
};

/**
 * Hands a queued email to the `email` job, which delivers it with the queue's retries. The
 * dispatcher is imported when the first email is queued, since its own middleware imports
 * this module.
 *
 * @param delivery - The declared email's name, its recipient, locale and props.
 */
export async function queueEmail(delivery: QueuedEmail): Promise<void> {
	let { dispatcher } = await import("~/app/initializers/dispatcher");
	await dispatcher.enqueue(jobs.email, delivery);
}
