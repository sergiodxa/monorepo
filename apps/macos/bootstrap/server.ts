/**
 * The script the hidden WebKit view runs. It opens and migrates the notes database, builds
 * the router over it and the view's `localStorage` (where the session secret and cookies
 * live), serves it to the window, and starts answering menu commands and settings changes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { serve } from "@sdxc/desktop";

import { openDatabase } from "~/app/initializers/database";
import { listenToDesktop } from "~/app/initializers/desktop";
import { createWebRouter } from "~/app/initializers/router";
import { createNoteStore } from "~/app/models/notes";

let database = await openDatabase();
serve(createWebRouter({ storage: localStorage, database }), { storage: localStorage });
listenToDesktop(createNoteStore(database));
