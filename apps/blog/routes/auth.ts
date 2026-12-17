/**
 * Route definitions for blog authentication: the login and logout form
 * endpoints, the second step the CMS asks for, and the OAuth callback.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { form, get, route } from "remix/routes";

/**
 * Typed URL and method helpers for the sign-in flow against the external auth
 * provider.
 */
export default route({
	login: form("/login"),
	/** Where someone already signed in proves a second step before the CMS opens. */
	secondStep: form("/login/confirm"),
	logout: form("/logout"),
	callback: get("/auth/callback"),
});
