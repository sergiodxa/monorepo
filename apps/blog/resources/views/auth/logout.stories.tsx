/**
 * The page that asks before signing out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { renderPage } from "~/app/test/stories";
import { LogoutView } from "~/resources/views/auth/logout";

export default { confirm: () => renderPage(LogoutView, {}) } satisfies Stories;
