/**
 * The server side of the site's contact forms, every app's support and the press kit: the
 * per-address budget a submission spends, the spam assessment of a valid request, and its
 * delivery. The sending binding lives in Worker configuration, so it never reaches a page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Address, Transport } from "@sdxc/mail";
import type { Result } from "@sdxc/result";
import type { SpamFilter } from "@sdxc/spam";

import { Mailer } from "@sdxc/mail";
import { CloudflareAdapter } from "@sdxc/rate-limit";
import { failure, isFailure, success } from "@sdxc/result";
import { createSpamFilter, DEFAULT_RULES } from "@sdxc/spam";
import { authorEmail } from "@sdxc/spam/author-email";
import { stopForumSpam } from "@sdxc/spam/stop-forum-spam";

import type { SupportRequest } from "~/app/http/validators/encore-support";
import type { MalfoidPuzzleSupportRequest } from "~/app/http/validators/malfoid-puzzle-support";
import type { MalfoidSupportRequest } from "~/app/http/validators/malfoid-support";
import type { PressContact } from "~/app/http/validators/press-contact";
import type { WakabaSupportRequest } from "~/app/http/validators/wakaba-support";

import emails from "~/app/emails";
import { mail } from "~/app/initializers/mail";
import { PROFILE } from "~/config/profile";

/**
 * Mailbox every request is sent from. The domain has to be a verified sender for the Workers
 * email binding; the visitor's own address travels as Reply-To, never as From, because a
 * From on a domain the sender does not control fails DMARC.
 */
export const SUPPORT_SENDER: Address = {
	email: "encore@support.sergiodxa.com",
	name: "Encore Support",
};

/** Mailbox Wakaba support requests are sent from, on the same verified sending domain. */
export const WAKABA_SENDER: Address = {
	email: "wakaba@support.sergiodxa.com",
	name: "Wakaba Support",
};

/** Mailbox Malfoid Stickers support requests are sent from, on the same verified sending domain. */
export const MALFOID_SENDER: Address = {
	email: "malfoid@support.sergiodxa.com",
	name: "Malfoid Stickers Support",
};

/** Mailbox Malfoid Puzzle support requests are sent from, on the same verified sending domain. */
export const MALFOID_PUZZLE_SENDER: Address = {
	email: "puzzle@support.sergiodxa.com",
	name: "Malfoid Puzzle Support",
};

/** Mailbox press kit invitations are sent from, on the same verified sending domain. */
export const PRESS_SENDER: Address = {
	email: "press@support.sergiodxa.com",
	name: "sergiodxa.com Press Kit",
};

/**
 * Submissions one address may make per minute. Kept equal by hand to the
 * `SUPPORT_RATE_LIMITER` binding's `simple.limit` in `wrangler.jsonc`: a person rarely sends
 * more than one request, and a retry after a failure still fits.
 */
export const SUPPORT_RATE_LIMIT = 5;

/**
 * The spam filter a support request is scored by when the deployment supplies none: the local
 * rules, the disposable-email rule and StopForumSpam's free reputation lookup. Every check is
 * free to run; none sends the message itself anywhere.
 */
export function createSupportSpamFilter(): SpamFilter {
	return createSpamFilter({ checks: [...DEFAULT_RULES, authorEmail(), stopForumSpam()] });
}

/** The fields every contact form collects, which the spam filter reads. */
export interface ContactMessage {
	name: string;
	email: string;
	message: string;
}

/** What is known about who sent a request, beyond the fields they typed. */
export interface SupportSender {
	/** The client address, when the platform reports one. */
	ip?: string;
	userAgent?: string;
	/** When the form was rendered, as the honeypot token signed it. */
	renderedAt?: Date;
}

/** Why a request could not be delivered, as a code the log records instead of the message. */
export class SupportDeliveryError extends Error {
	override name = "SupportDeliveryError";

	/**
	 * @param reason `unconfigured` when the inbox or binding is missing, `rejected` when the mail provider refused the message.
	 * @param options The provider's error, when there is one.
	 */
	constructor(
		public reason: "unconfigured" | "rejected",
		options?: ErrorOptions,
	) {
		super(`Support request not delivered: ${reason}`, options);
	}
}

/** What a support desk needs from the deployment; anything missing fails closed at delivery. */
export interface SupportDeskOptions {
	/** How mail leaves the worker; absent when the deployment declares no email binding. */
	transport: Transport | undefined;
	/** The address every app's support requests are delivered to. */
	inbox: string | undefined;
	/** The per-client budget; absent in a local run without the binding, which admits all. */
	limiter: RateLimit | undefined;
	/** Scores each valid request before delivery. */
	spamFilter: SpamFilter;
}

/**
 * Admits and delivers contact form requests. One instance per request, built by the
 * `supportDesk()` middleware and read by the controllers as `ctx.supportDesk`.
 */
export class SupportDesk {
	#mailer: Mailer | undefined;
	#inbox: string | undefined;
	#adapter: CloudflareAdapter | undefined;
	#spamFilter: SpamFilter;

	/** @param options The deployment's transport, inbox, rate limiter and spam filter. */
	constructor(options: SupportDeskOptions) {
		let { transport, inbox, limiter, spamFilter } = options;
		this.#spamFilter = spamFilter;
		this.#mailer = transport ? new Mailer({ transport, from: SUPPORT_SENDER, mail }) : undefined;
		this.#inbox = inbox?.trim() || undefined;
		this.#adapter = limiter
			? new CloudflareAdapter(limiter, { limit: SUPPORT_RATE_LIMIT, window: "1 minute" })
			: undefined;
	}

	/**
	 * Spends one unit of the client's budget, shared by every contact form. Every submission
	 * counts, valid or not, so a script probing the validation spends the same budget as one
	 * sending mail. A limiter that
	 * cannot answer admits the request, since the form is worth more than a perfect count.
	 *
	 * @param client The client's network (an IPv4 address or an IPv6 /64), or `unknown`, which then shares one budget.
	 * @returns Whether the request may proceed.
	 */
	async admit(client: string): Promise<boolean> {
		if (!this.#adapter) return true;
		let decision = await this.#adapter.consume(`contact:${client}`);
		if (isFailure(decision)) return true;
		return decision.data.allowed;
	}

	/**
	 * Scores a valid request as the plain text it was typed as, with its sender's details. A
	 * reputation lookup that fails adds nothing and is listed in the assessment's failures.
	 *
	 * @param request The validated submission.
	 * @param sender The client's address, user agent and verified render time.
	 * @returns The verdict and the signals behind it.
	 */
	assess(request: ContactMessage, sender: SupportSender): Promise<SpamFilter.Assessment> {
		return this.#spamFilter.check({
			content: request.message,
			format: "text",
			author: {
				name: request.name || undefined,
				email: request.email,
				ip: sender.ip,
				userAgent: sender.userAgent,
			},
			renderedAt: sender.renderedAt,
		});
	}

	/**
	 * Mails the request to the support inbox and waits for the provider's answer, so the
	 * caller reports success only once the message was accepted. An `unsure` assessment is
	 * delivered flagged, with its signals, since the inbox is where a person reviews it.
	 *
	 * @param request The validated submission.
	 * @param assessment The spam assessment, flagged in the email when unsure.
	 * @returns Success once the provider accepted the message.
	 */
	async deliver(
		request: SupportRequest,
		assessment?: SpamFilter.Assessment,
	): Promise<Result<void, SupportDeliveryError>> {
		if (!this.#mailer || !this.#inbox) return failure(new SupportDeliveryError("unconfigured"));

		let flagged = assessment?.verdict === "unsure" ? assessment : undefined;
		let sent = await this.#mailer.send(emails.encore.support, {
			to: this.#inbox,
			props: { request, flagged },
		});
		if (isFailure(sent)) {
			return failure(new SupportDeliveryError("rejected", { cause: sent.error }));
		}
		return success(undefined);
	}

	/**
	 * Mails a Wakaba support request to the support inbox, from {@link WAKABA_SENDER}, and waits
	 * for the provider's answer. An `unsure` assessment is delivered flagged, with its signals.
	 *
	 * @param request The validated submission.
	 * @param assessment The spam assessment, flagged in the email when unsure.
	 * @returns Success once the provider accepted the message.
	 */
	async deliverWakaba(
		request: WakabaSupportRequest,
		assessment?: SpamFilter.Assessment,
	): Promise<Result<void, SupportDeliveryError>> {
		if (!this.#mailer || !this.#inbox) return failure(new SupportDeliveryError("unconfigured"));

		let flagged = assessment?.verdict === "unsure" ? assessment : undefined;
		let sent = await this.#mailer.send(emails.wakaba.support, {
			to: this.#inbox,
			from: WAKABA_SENDER,
			props: { request, flagged },
		});
		if (isFailure(sent)) {
			return failure(new SupportDeliveryError("rejected", { cause: sent.error }));
		}
		return success(undefined);
	}

	/**
	 * Mails a Malfoid Stickers support request to the support inbox, from {@link MALFOID_SENDER},
	 * and waits for the provider's answer. An `unsure` assessment is delivered flagged, with its
	 * signals.
	 *
	 * @param request The validated submission.
	 * @param assessment The spam assessment, flagged in the email when unsure.
	 * @returns Success once the provider accepted the message.
	 */
	async deliverMalfoid(
		request: MalfoidSupportRequest,
		assessment?: SpamFilter.Assessment,
	): Promise<Result<void, SupportDeliveryError>> {
		if (!this.#mailer || !this.#inbox) return failure(new SupportDeliveryError("unconfigured"));

		let flagged = assessment?.verdict === "unsure" ? assessment : undefined;
		let sent = await this.#mailer.send(emails.malfoid.support, {
			to: this.#inbox,
			from: MALFOID_SENDER,
			props: { request, flagged },
		});
		if (isFailure(sent)) {
			return failure(new SupportDeliveryError("rejected", { cause: sent.error }));
		}
		return success(undefined);
	}

	/**
	 * Mails a Malfoid Puzzle support request to the support inbox, from
	 * {@link MALFOID_PUZZLE_SENDER}, and waits for the provider's answer. An `unsure` assessment
	 * is delivered flagged, with its signals.
	 *
	 * @param request The validated submission.
	 * @param assessment The spam assessment, flagged in the email when unsure.
	 * @returns Success once the provider accepted the message.
	 */
	async deliverMalfoidPuzzle(
		request: MalfoidPuzzleSupportRequest,
		assessment?: SpamFilter.Assessment,
	): Promise<Result<void, SupportDeliveryError>> {
		if (!this.#mailer || !this.#inbox) return failure(new SupportDeliveryError("unconfigured"));

		let flagged = assessment?.verdict === "unsure" ? assessment : undefined;
		let sent = await this.#mailer.send(emails.malfoidPuzzle.support, {
			to: this.#inbox,
			from: MALFOID_PUZZLE_SENDER,
			props: { request, flagged },
		});
		if (isFailure(sent)) {
			return failure(new SupportDeliveryError("rejected", { cause: sent.error }));
		}
		return success(undefined);
	}

	/**
	 * Mails a press kit invitation to the author, from {@link PRESS_SENDER}, and waits for the
	 * provider's answer. An `unsure` assessment is delivered flagged, with its signals.
	 *
	 * @param request The validated invitation.
	 * @param locale The language the organizer read the press kit in.
	 * @param assessment The spam assessment, flagged in the email when unsure.
	 * @returns Success once the provider accepted the message.
	 */
	async deliverInvitation(
		request: PressContact,
		locale: string,
		assessment?: SpamFilter.Assessment,
	): Promise<Result<void, SupportDeliveryError>> {
		if (!this.#mailer) return failure(new SupportDeliveryError("unconfigured"));

		let flagged = assessment?.verdict === "unsure" ? assessment : undefined;
		let sent = await this.#mailer.send(emails.press.contact, {
			to: PROFILE.email,
			from: PRESS_SENDER,
			props: { request, pageLanguage: locale, flagged },
		});
		if (isFailure(sent)) {
			return failure(new SupportDeliveryError("rejected", { cause: sent.error }));
		}
		return success(undefined);
	}
}
