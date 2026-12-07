/**
 * The user's contacts as plain JSON: listed, searched by name, email or phone, read by
 * id, or picked by the user from the system picker. Reads ask the user once when the
 * config declares `permissions.contacts`; a refusal fails with `denied`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isSuccess, success } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/**
 * A phone number, email or URL. `kind` is a stable key to branch on (`home`, `work`,
 * `school`, `mobile`, `main`, `fax`, `other`, or `custom` for a label the user typed),
 * and `label` the localized text to show.
 */
export interface LabeledValue {
	kind: string;
	label: string;
	value: string;
}

/** A postal address with the same `kind` and `label` as a {@link LabeledValue}. */
export interface PostalAddress {
	kind: string;
	label: string;
	street: string;
	city: string;
	state: string;
	postalCode: string;
	country: string;
	/** ISO 3166-1 alpha-2 code, lowercase as Contacts stores it, or `""` when unknown. */
	isoCountryCode: string;
}

/** A birthday; `year` is `null` when the user saved only the month and day. */
export interface Birthday {
	year: number | null;
	month: number;
	day: number;
}

/** A contact as the Contacts app shows it, with empty strings for unset text fields. */
export interface Contact {
	/** Stable across launches, for `get` and `list({ ids })`. */
	id: string;
	type: "person" | "organization";
	/** The full name formatted the way the user's settings order it. */
	name: string;
	givenName: string;
	middleName: string;
	familyName: string;
	nickname: string;
	organization: string;
	department: string;
	jobTitle: string;
	emails: LabeledValue[];
	phones: LabeledValue[];
	urls: LabeledValue[];
	addresses: PostalAddress[];
	/** `null` unless both the month and the day are known. */
	birthday: Birthday | null;
	/** The thumbnail as a `data:` URL; read only when `fields` lists `"image"`. */
	image: string | null;
}

/** A field a call can ask for; `id` comes with every contact. */
export type ContactField = Exclude<keyof Contact, "id">;

/** A contact holding `id` and the fields asked for. */
export type ContactWith<Field extends ContactField> = Pick<Contact, "id" | Field>;

/** The fields every call reads when it names none: all of them except `image`. */
type DefaultField = Exclude<ContactField, "image">;

/** What every read takes. */
export interface FieldOptions<Field extends ContactField> {
	/**
	 * The fields to read and answer, so a call fetches only what it shows.
	 *
	 * @default every field except `image`
	 */
	fields?: Field[];
}

/** How many contacts a list or search answers, and from where. */
export interface PageOptions {
	/**
	 * The most contacts answered; below 1 fails with `invalid`.
	 *
	 * @default 50, or the number of `ids` given to `list`
	 */
	limit?: number;
	/**
	 * How many contacts to skip first, for the next page.
	 *
	 * @default 0
	 */
	offset?: number;
}

/** What `list` takes. */
export interface ListOptions<Field extends ContactField> extends FieldOptions<Field>, PageOptions {
	/** Answers only these contacts, in this order, skipping deleted ones. */
	ids?: string[];
}

/** What `search` takes. */
export interface SearchOptions<Field extends ContactField>
	extends FieldOptions<Field>, PageOptions {
	/**
	 * What `query` matches: part of a name, a whole email address, or a phone number in any
	 * format.
	 *
	 * @default "name"
	 */
	by?: "name" | "email" | "phone";
}

/** What `select` takes. */
export interface SelectOptions<Field extends ContactField> extends FieldOptions<Field> {
	/** Closes the picker when aborted, and the call fails with `aborted`. */
	signal?: AbortSignal;
}

/**
 * Every contact in the user's sort order, a page at a time, or only those in `ids`.
 *
 * @example let mentioned = await contacts.list({ ids: note.mentions, fields: ["name"] });
 */
export async function list<Field extends ContactField = DefaultField>(
	options: ListOptions<Field> = {},
): Promise<Result<ContactWith<Field>[], NativeError>> {
	return call<ContactWith<Field>[]>("contacts", "list", { ...options });
}

/**
 * Contacts matching `query` by name unless `by` says otherwise, in the user's sort order;
 * an empty query answers none.
 *
 * @example let found = await contacts.search("ada", { limit: 8, fields: ["name", "emails"] });
 */
export async function search<Field extends ContactField = DefaultField>(
	query: string,
	options: SearchOptions<Field> = {},
): Promise<Result<ContactWith<Field>[], NativeError>> {
	return call<ContactWith<Field>[]>("contacts", "search", { query, ...options });
}

/** The contact with `id`, failing with `not-found` once it was deleted. */
export async function get<Field extends ContactField = DefaultField>(
	id: string,
	options: FieldOptions<Field> = {},
): Promise<Result<ContactWith<Field>, NativeError>> {
	return call<ContactWith<Field>>("contacts", "get", { id, ...options });
}

/**
 * Shows the system contact picker on the window the user is working in and answers the
 * contact they pick, or `null` when they close it. Fails with `no-window` when no window
 * is open.
 *
 * @example let picked = await contacts.select({ fields: ["name", "emails"] });
 */
export async function select<Field extends ContactField = DefaultField>(
	options: SelectOptions<Field> = {},
): Promise<Result<ContactWith<Field> | null, NativeError>> {
	let { signal, ...args } = options;
	let picked = await call<ContactWith<Field> | null>("contacts", "select", args, { signal });
	return isSuccess(picked) ? success(picked.data ?? null) : picked;
}
