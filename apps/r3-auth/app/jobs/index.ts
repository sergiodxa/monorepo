/**
 * Every background job this worker runs, declared in one map. The key each job is filed
 * under is the message `type` on the wire, so a key is as frozen as any HTTP payload:
 * bodies enqueued by one deploy are consumed by the next.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { job, jobs } from "@sdxc/jobs";
import { EMAIL_DELIVERY } from "@sdxc/mail";
import * as s from "remix/data-schema";

/** What a job a cron monitor watches declares, so every one of them spells it the same way. */
interface Monitored {
	monitorId: string;
}

export default jobs({
	/**
	 * The daily session sweep, at midnight UTC. The cron monitor exists under this id and
	 * alerts on a missed run, so this exact value is what keeps the alert pointed at this
	 * job.
	 */
	cleanExpiredSessions: job({
		cron: "0 0 * * *",
		meta: { monitorId: "74f508a2-e6e9-4f01-8c25-2884330e7870" } satisfies Monitored,
	}),

	/** Reminds the owner of every waiting two-step reset, once a day beside the session sweep. */
	remindTwoStepResets: job({ cron: "0 0 * * *" }),

	/** Reminds the owner of every account someone is getting into with its backup address, daily. */
	remindRecoveries: job({ cron: "0 0 * * *" }),

	/**
	 * Delivers what `ctx.email.queue()` handed the queue, for every declared email. The
	 * queue's retries and dead-letter queue cover it, so a provider outage delays a message
	 * instead of losing it.
	 */
	email: job({ input: EMAIL_DELIVERY }),

	accounts: {
		/** Erases the accounts whose wait is over, and sends again what no app confirmed, once a day. */
		erase: job({ cron: "0 0 * * *" }),
	},

	securityEvents: {
		/** Sends one app the notice that an account was deleted. */
		deliver: job({ input: s.object({ eventId: s.string() }) }),
	},

	avatars: {
		/** Copies the picture GitHub gave a new account into this server's own bucket. */
		import: job({ input: s.object({ subjectId: s.string() }) }),
		/** Checks an uploaded picture before anyone but its owner sees it. */
		check: job({ input: s.object({ subjectId: s.string(), uploadedAt: s.number() }) }),
		/** Asks again for the checks that never finished, once a day. */
		recheck: job({ cron: "0 0 * * *" }),
	},
});
