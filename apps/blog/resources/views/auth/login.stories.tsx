/**
 * The login page: as it opens, after a refused login, and on a local run with the development login.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { renderPage } from "~/app/test/stories";
import { LoginView } from "~/resources/views/auth/login";

export default {
	start: () => renderPage(LoginView, {}),
	refused: () =>
		renderPage(LoginView, {
			error:
				"This email belongs to an existing account. Verify it with the identity provider, then sign in again.",
		}),
	development: () => renderPage(LoginView, { devLogin: true, next: "/cms/articles" }),
} satisfies Stories;
