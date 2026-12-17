/**
 * The words every two-step page shares: why a code was refused, the setup form's copy, and
 * the recovery codes' copy, so signing in and the account page say the same things.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { formatParts } from "@sdxc/dates";

import type { AppContext } from "~/app/initializers/router";
import type { TwoStepError } from "~/app/services/two-step";

import { codeDigits } from "~/app/http/view-models/email-code";

/**
 * The sentence a refused code shows. A lock says how long it lasts, rounded up to a minute.
 *
 * @param recovery - Whether a recovery code was asked for.
 */
export function twoStepRefusal(ctx: AppContext, error: TwoStepError, recovery = false): string {
	let t = ctx.intl.t;
	if (error.reason === "missing") return t("twoStep.errors.missing");
	if (error.reason === "locked" && error.lockedUntil !== null) {
		let minutes = Math.max(1, Math.ceil((error.lockedUntil - Date.now()) / 60_000));
		return t("twoStep.errors.locked", { minutes });
	}
	return t(recovery ? "twoStep.errors.invalidRecovery" : "twoStep.errors.invalid");
}

/** Copy for the QR code, the key under it and the code that confirms them. */
export function setupLabels(ctx: AppContext) {
	let t = ctx.intl.t;
	return {
		scan: t("twoStep.setup.scan"),
		qr: t("twoStep.setup.qr"),
		key: t("twoStep.setup.key"),
		open: t("twoStep.setup.open"),
		copy: t("twoStep.copy"),
		copied: t("twoStep.copied"),
		code: t("twoStep.setup.code"),
		digits: codeDigits(ctx),
		submit: t("twoStep.setup.submit"),
	};
}

/**
 * Copy for a list of new recovery codes and for the page they print as.
 *
 * @param address - The email of the account they open, so the paper says whose they are.
 */
export function recoveryCodesLabels(ctx: AppContext, address: string) {
	let t = ctx.intl.t;
	let today = new Intl.DateTimeFormat(ctx.locale, { dateStyle: "long", timeZone: "UTC" });
	return {
		list: t("twoStep.codes.list"),
		copy: t("twoStep.codes.copy"),
		copied: t("twoStep.copied"),
		print: t("twoStep.codes.print"),
		sheet: {
			service: t("twoStep.codes.sheet.service"),
			title: t("twoStep.codes.sheet.title", { address }),
			created: t("twoStep.codes.sheet.created", { date: today.format(Date.now()) }),
			instructions: t("twoStep.codes.sheet.instructions"),
		},
		submit: t("twoStep.codes.submit"),
	};
}

/** The day something happens, in the reader's language and counted in UTC. */
export function formatDay(epochMs: number, locale: string): string {
	return formatParts(new Date(epochMs), {
		locale,
		timeZone: "UTC",
		month: "long",
		day: "numeric",
	})
		.map((part) => part.value)
		.join("");
}

/** The day and time something happens, in the reader's language. Times are UTC and say so. */
export function formatMoment(epochMs: number, locale: string): string {
	return formatParts(new Date(epochMs), {
		locale,
		timeZone: "UTC",
		month: "long",
		day: "numeric",
		hour: "numeric",
		minute: "2-digit",
		timeZoneName: "short",
	})
		.map((part) => part.value)
		.join("");
}
