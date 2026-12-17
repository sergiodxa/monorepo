/**
 * The other services people can sign in with. Their ids are what `connections.provider` and
 * the `/auth/:provider` paths hold, so a name is written once and every page reads it here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Every provider with the name people know it by, in the order pages list them. */
export const PROVIDERS = { github: { name: "GitHub" } } as const;

/** The id of a provider this server can sign people in with. */
export type ProviderId = keyof typeof PROVIDERS;

/** Whether a value names a provider this server can sign people in with. */
export function isProviderId(value: string): value is ProviderId {
	return Object.hasOwn(PROVIDERS, value);
}

/** The name a stored provider shows, or its id for one this server no longer offers. */
export function providerName(id: string): string {
	return isProviderId(id) ? PROVIDERS[id].name : id;
}
