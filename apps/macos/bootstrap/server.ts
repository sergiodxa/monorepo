/**
 * The script the hidden WebKit view runs. It opens and migrates the notes database, reads
 * the session secret from the keychain, builds the router over both, serves it to the
 * pages, and starts answering menu commands and settings changes in the Mac's language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { serve } from "@sdxc/desktop";

import { openDatabase } from "~/app/initializers/database";
import { listenToDesktop } from "~/app/initializers/desktop";
import { systemTranslation } from "~/app/initializers/i18n";
import { createWebRouter } from "~/app/initializers/router";
import { createNoteStore } from "~/app/models/notes";
import { loadSessionSecret } from "~/app/models/session-secret";

let { intl } = await systemTranslation();
let database = await openDatabase();
let secret = await loadSessionSecret(intl, globalThis.localStorage);
serve(createWebRouter({ secret, database }));
listenToDesktop(createNoteStore(database), intl);
