/**
 * The page that asks for a second step before the CMS opens.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { renderPage } from "~/app/test/stories";
import { SecondStepView } from "~/resources/views/auth/second-step";

export default {
	ask: () => renderPage(SecondStepView, { next: "/cms/articles" }),
} satisfies Stories;
