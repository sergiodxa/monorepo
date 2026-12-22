/**
 * Registered OAuth clients: lookup by logout URI, the newest-first listing the admin screens
 * page through, registration with a first secret, edits, and the authorization server's own
 * registration, created the first time it signs somebody in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ModelRow, NotFound } from "@sdxc/data-model";
import type { Result } from "@sdxc/result";
import type { ValidationError } from "@sdxc/validate";

import { randomToken } from "@sdxc/crypto";
import { createModel } from "@sdxc/data-model";
import { success, unwrap } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v7";

import type { PageWindow } from "~/app/models/subjects";
import type { SelectClient } from "~/database/schema";

import { ClientSecrets, FIRST_CLIENT_SECRET_NAME } from "~/app/models/client-secrets";
import { AUTH_SERVER_CLIENT_ID, AUTH_SERVER_NAME } from "~/config/oidc";
import { clients } from "~/database/schema";

/** The changes an edit accepts; a client's secrets are managed apart from it. */
export interface ClientEdit {
	name?: string;
	description?: string | null;
	logo_url?: string | null;
	website_url?: string | null;
	logo_uploaded_at?: number | null;
	redirect_uri?: string;
	logout_uri?: string;
	additional_redirect_uris?: string[];
	additional_logout_uris?: string[];
	security_events_uri?: string | null;
	backchannel_logout_uri?: string | null;
	backchannel_logout_session_required?: "true" | "false";
	frontchannel_logout_uri?: string | null;
	frontchannel_logout_session_required?: "true" | "false";
	second_factor_required?: "true" | "false";
	sign_in_max_age?: number | null;
	support_uri?: string | null;
	resource_uri?: string | null;
}

/** Every address a sign-in may return to for this client, the main one first. */
export function redirectUrisOf(client: SelectClient): string[] {
	return [client.redirect_uri, ...client.additional_redirect_uris];
}

/** Every address a sign-out may return to for this client, the main one first. */
export function logoutUrisOf(client: SelectClient): string[] {
	return [client.logout_uri, ...client.additional_logout_uris];
}

export const Clients = createModel(clients, {
	generateId: generateUUID,
	optional: [
		"secret",
		"additional_redirect_uris",
		"additional_logout_uris",
		"backchannel_logout_session_required",
		"frontchannel_logout_session_required",
		"second_factor_required",
	],

	methods: {
		/**
		 * The client that registered exactly this logout URI, or `null`. Exact equality decides
		 * whether an address is a destination the server may send a browser to; the oldest
		 * registration wins.
		 */
		async findByLogoutUri(logoutUri: string): Promise<SelectClient | null> {
			let registered = await this.query().orderBy("created_at", "asc").all();
			return registered.find((client) => logoutUrisOf(client).includes(logoutUri)) ?? null;
		},

		/**
		 * Which of these redirect URIs another client already holds, so a form refuses them
		 * before writing: an address leads to one app.
		 *
		 * @param exceptId - The client being edited, whose own addresses stay available to it.
		 */
		async takenRedirectUris(redirectUris: string[], exceptId?: string): Promise<string[]> {
			let registered = await this.query().all();
			let held = new Set(
				registered.filter((client) => client.id !== exceptId).flatMap(redirectUrisOf),
			);
			return redirectUris.filter((uri) => held.has(uri));
		},

		/** One page of clients newest first, the order the admin list shows them in. */
		page(window: PageWindow) {
			return this.query()
				.orderBy("created_at", "desc")
				.limit(window.limit)
				.offset(window.offset)
				.all();
		},

		/** Applies an edit to the registration; its secrets stay as they are. */
		async edit(
			id: string,
			input: ClientEdit,
		): Promise<Result<SelectClient, ValidationError | NotFound>> {
			return await this.update(id, input);
		},

		/**
		 * The authorization server's own registration, created on first use with a generated
		 * secret and callback URLs on the requesting origin. An existing registration keeps the
		 * origin already recorded on it.
		 *
		 * @param requestUrl - URL of the request that needs the registration.
		 */
		async ensureAuthServerClient(requestUrl: URL): Promise<Result<SelectClient, ValidationError>> {
			let existing = await this.find(AUTH_SERVER_CLIENT_ID);
			if (existing !== null) return success(existing);

			let baseUrl = `${requestUrl.protocol}//${requestUrl.host}`;

			return await this.create({
				id: AUTH_SERVER_CLIENT_ID,
				name: AUTH_SERVER_NAME,
				redirect_uri: `${baseUrl}/auth/callback`,
				logout_uri: `${baseUrl}/authorize`,
			});
		},
	},

	callbacks: {
		/**
		 * Gives a new client a generated secret and, by default, only its main addresses. The created row is the one place that
		 * secret is surfaced, so a caller shows it right away or loses it.
		 */
		async beforeCreate(values) {
			return {
				...values,
				secret: values.secret ?? randomToken(),
				additional_redirect_uris: values.additional_redirect_uris ?? [],
				additional_logout_uris: values.additional_logout_uris ?? [],
			};
		},

		/**
		 * Stores the first secret the client authenticates with, the value the created row
		 * carries. When that write fails the client is removed again, so every registration
		 * that exists can authenticate.
		 */
		async afterCreate(client, ctx) {
			try {
				unwrap(
					await ClientSecrets.bind({ db: ctx.db }).create({
						client_id: client.id,
						name: FIRST_CLIENT_SECRET_NAME,
						secret: client.secret,
						last_used_at: null,
					}),
				);
			} catch (error) {
				await ctx.db.delete(clients, client.id);
				throw error;
			}
		},
	},
});

/** A registered client, as reads return it. */
export type Client = ModelRow<typeof Clients>;

export default Clients;
