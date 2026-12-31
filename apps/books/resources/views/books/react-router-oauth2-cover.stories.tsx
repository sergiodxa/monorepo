/**
 * The handbook's cover, whose ink stays the same in a dark page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import ReactRouterOAuth2Cover from "~/resources/views/books/react-router-oauth2-cover";

export default {
	usual: () => <ReactRouterOAuth2Cover />,
} satisfies Stories;
