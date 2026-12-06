/**
 * The user's contacts, searched by name or email and read by id as plain JSON. The
 * first call asks the user when the config declares `permissions.contacts`, and a
 * refusal fails with `denied`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** A phone number or email with its localized label, such as `"home"`. */
export interface LabeledValue {
	label: string;
	value: string;
}

/** A postal address with its localized label. */
export interface PostalAddress {
	label: string;
	street: string;
	city: string;
	state: string;
	postalCode: string;
	country: string;
}

/** A contact as the Contacts app shows it, with empty strings for unset fields. */
export interface Contact {
	/** Stable across launches, for `get`. */
	id: string;
	/** The full name formatted the way the user's settings order it. */
	name: string;
	givenName: string;
	familyName: string;
	nickname: string;
	organization: string;
	jobTitle: string;
	emails: LabeledValue[];
	phones: LabeledValue[];
	addresses: PostalAddress[];
	/** `YYYY-MM-DD`, or `--MM-DD` when the year is unknown. */
	birthday: string | null;
}

/** What `search` takes. */
export interface SearchOptions {
	/**
	 * The most contacts answered.
	 * @default 50
	 */
	limit?: number;
}

/**
 * Contacts whose name matches `query`, or whose email does when it holds an `@`. An
 * empty query lists contacts in the user's sort order.
 */
export async function search(
	query: string,
	options: SearchOptions = {},
): Promise<Result<Contact[], NativeError>> {
	return call<Contact[]>("contacts", "search", { query, ...options });
}

/** The contact with `id`, failing with `not-found` once it was deleted. */
export async function get(id: string): Promise<Result<Contact, NativeError>> {
	return call<Contact>("contacts", "get", { id });
}
