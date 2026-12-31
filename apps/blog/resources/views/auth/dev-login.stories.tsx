/**
 * The login a local run offers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { renderPage } from "~/app/test/stories";
import { DevLoginView } from "~/resources/views/auth/dev-login";

export default { signIn: () => renderPage(DevLoginView, {}) } satisfies Stories;
