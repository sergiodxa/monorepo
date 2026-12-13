/**
 * Validates a submission of the Malfoid Puzzle support form. Every field is trimmed and
 * bounded here, so the email built from a request that passes carries readable, single-line
 * headers and a message no larger than an inbox should receive.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { InferOutput } from "remix/data-schema";

import { defaulted, string } from "remix/data-schema";
import * as f from "remix/data-schema/form-data";

import type { PageLocale } from "~/app/services/page-locale";

import { choice, replyAddress } from "~/app/http/validators/fields";

/** The topics a visitor picks from, in the order the form lists them. */
export const MALFOID_PUZZLE_SUPPORT_TOPICS = [
	"How to play",
	"Saving or sharing",
	"Gallery or records",
	"Bug report",
	"Other",
] as const;

/** The game runs on iPhone; the fallback covers a visitor asking from another device. */
export const MALFOID_PUZZLE_SUPPORT_PLATFORMS = ["iPhone", "Other"] as const;

/**
 * Character limits the form's `maxlength` attributes repeat, so a browser stops the visitor
 * at the same point the server would reject. The email bound is RFC 5321's path limit.
 */
export const MALFOID_PUZZLE_SUPPORT_LIMITS = {
	name: 100,
	email: 254,
	version: 50,
	message: 5000,
} as const;

/** The shortest message worth sending: enough for one sentence describing the problem. */
export const MALFOID_PUZZLE_SUPPORT_MESSAGE_MIN = 10;

/** The messages a failed field shows, in one language. */
interface SupportMessages {
	tooLong: (field: "name" | "os" | "app") => string;
	oneLine: string;
	emailMissing: string;
	emailTooLong: string;
	emailInvalid: string;
	topic: string;
	platform: string;
	messageMissing: string;
	messageTooShort: string;
	messageTooLong: string;
}

/** The field messages in each language the support page is written in. */
const MESSAGES: Record<PageLocale, SupportMessages> = {
	en: {
		tooLong: (field) =>
			field === "name"
				? `Name must be ${MALFOID_PUZZLE_SUPPORT_LIMITS.name} characters or fewer.`
				: `${field === "os" ? "iOS version" : "App version"} must be ${MALFOID_PUZZLE_SUPPORT_LIMITS.version} characters or fewer.`,
		oneLine: "This field must fit on one line.",
		emailMissing: "Enter your email address so I can reply.",
		emailTooLong: `Email must be ${MALFOID_PUZZLE_SUPPORT_LIMITS.email} characters or fewer.`,
		emailInvalid: "Enter a valid email address, like name@example.com.",
		topic: "Choose a topic.",
		platform: "Choose the device you're using.",
		messageMissing: "Enter a message describing how I can help.",
		messageTooShort: `Your message must be at least ${MALFOID_PUZZLE_SUPPORT_MESSAGE_MIN} characters.`,
		messageTooLong: `Your message must be ${MALFOID_PUZZLE_SUPPORT_LIMITS.message} characters or fewer.`,
	},
	"es-AR": {
		tooLong: (field) =>
			field === "name"
				? `El nombre tiene que tener ${MALFOID_PUZZLE_SUPPORT_LIMITS.name} caracteres o menos.`
				: `${field === "os" ? "La versión de iOS" : "La versión de la app"} tiene que tener ${MALFOID_PUZZLE_SUPPORT_LIMITS.version} caracteres o menos.`,
		oneLine: "Este campo tiene que ocupar una sola línea.",
		emailMissing: "Escribí tu email para que pueda responderte.",
		emailTooLong: `El email tiene que tener ${MALFOID_PUZZLE_SUPPORT_LIMITS.email} caracteres o menos.`,
		emailInvalid: "Escribí un email válido, como nombre@example.com.",
		topic: "Elegí un tema.",
		platform: "Elegí el dispositivo que usás.",
		messageMissing: "Escribí un mensaje que cuente cómo puedo ayudarte.",
		messageTooShort: `Tu mensaje tiene que tener al menos ${MALFOID_PUZZLE_SUPPORT_MESSAGE_MIN} caracteres.`,
		messageTooLong: `Tu mensaje tiene que tener ${MALFOID_PUZZLE_SUPPORT_LIMITS.message} caracteres o menos.`,
	},
};

/** Whether `value` holds a line break or another control character, out of place in a one-line field. */
function hasControlCharacter(value: string): boolean {
	return Array.from(value).some((character) => {
		let code = character.codePointAt(0) ?? 0;
		return code < 0x20 || code === 0x7f;
	});
}

/** A one-line field that may be left blank, trimmed and capped, with its messages. */
function line(max: number, tooLong: string, oneLine: string) {
	return f.field(
		defaulted(string(), "")
			.transform((value) => value.trim())
			.refine((value) => value.length <= max, tooLong)
			.refine((value) => !hasControlCharacter(value), oneLine),
	);
}

/**
 * The support request as the form posts it, with the field messages in the page's language.
 * The honeypot fields post alongside it and are verified before this schema runs, so they
 * never reach a validated request.
 *
 * @param locale The language the page was read in.
 * @returns The schema for that language.
 */
export function malfoidPuzzleSupportSchema(locale: PageLocale) {
	let messages = MESSAGES[locale];
	return f.object({
		name: line(MALFOID_PUZZLE_SUPPORT_LIMITS.name, messages.tooLong("name"), messages.oneLine),
		email: f.field(
			defaulted(string(), "")
				.transform((value) => value.trim())
				.refine((value) => value.length > 0, messages.emailMissing)
				.refine(
					(value) => value.length <= MALFOID_PUZZLE_SUPPORT_LIMITS.email,
					messages.emailTooLong,
				)
				.refine(
					(value) => value.length === 0 || replyAddress(value) !== null,
					messages.emailInvalid,
				)
				.transform((value) => replyAddress(value) ?? value),
		),
		topic: choice(MALFOID_PUZZLE_SUPPORT_TOPICS, messages.topic),
		platform: choice(MALFOID_PUZZLE_SUPPORT_PLATFORMS, messages.platform),
		osVersion: line(
			MALFOID_PUZZLE_SUPPORT_LIMITS.version,
			messages.tooLong("os"),
			messages.oneLine,
		),
		appVersion: line(
			MALFOID_PUZZLE_SUPPORT_LIMITS.version,
			messages.tooLong("app"),
			messages.oneLine,
		),
		message: f.field(
			defaulted(string(), "")
				.transform((value) => value.trim())
				.refine((value) => value.length > 0, messages.messageMissing)
				.refine(
					(value) => value.length === 0 || value.length >= MALFOID_PUZZLE_SUPPORT_MESSAGE_MIN,
					messages.messageTooShort,
				)
				.refine(
					(value) => value.length <= MALFOID_PUZZLE_SUPPORT_LIMITS.message,
					messages.messageTooLong,
				),
		),
	});
}

/** The support request schema with English messages. */
export const MalfoidPuzzleSupportRequestSchema = malfoidPuzzleSupportSchema("en");

/** A validated Malfoid Puzzle support request, ready to be mailed. */
export type MalfoidPuzzleSupportRequest = InferOutput<typeof MalfoidPuzzleSupportRequestSchema>;
