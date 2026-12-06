/**
 * The script the hidden WebKit view runs. It builds the router over the view's
 * `localStorage`, which WebKit keeps on disk for the server origin, serves it to the
 * window, and starts answering menu commands and settings changes from macOS.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { serve } from "@sdxc/desktop";

import { listenToDesktop } from "~/app/initializers/desktop";
import { createWebRouter } from "~/app/initializers/router";
import { createNoteStore } from "~/app/models/notes";

serve(createWebRouter({ storage: localStorage }), { storage: localStorage });
listenToDesktop(createNoteStore(localStorage));
