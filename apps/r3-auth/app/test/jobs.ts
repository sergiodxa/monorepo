/**
 * Runs a job's handler against a test app's own storage and mailer, for tests of work that
 * happens days after the request that asked for it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { JobHandler } from "@sdxc/jobs";

import { publishModels } from "@sdxc/data-model/testing";
import { createJobContext } from "@sdxc/jobs";
import { Log } from "@sdxc/logger";
import { Mailer } from "@sdxc/mail";
import { CurrentMailer } from "@sdxc/mail/middleware/jobs";

import type { TestApp } from "~/app/test/http";

/** Runs a job once. The app modules it needs load here, after a test put its mocks in place. */
export async function runJob(app: TestApp, handler: JobHandler): Promise<void> {
	let { default: registry } = await import("~/app/models");
	let { mail } = await import("~/app/initializers/mail");
	let sender = await import("~/app/emails/sender");
	let log = new Log({ kind: "job", sink: () => {} });
	let ctx = createJobContext(handler.job, { id: "message-1", attempts: 1, log });
	publishModels(ctx, registry, { db: app.db });
	let mailer: Mailer = new Mailer({
		transport: app.mail,
		from: sender.MAIL_FROM,
		replyTo: sender.MAIL_REPLY_TO,
		mail,
		queue: async (delivery) => void (await mailer.deliver(delivery)),
	});
	ctx.set(CurrentMailer, mailer, { property: "email" });
	await log.run(() => handler(ctx));
}
