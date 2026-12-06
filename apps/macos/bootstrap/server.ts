/**
 * The script the hidden WebKit view runs. It builds the router over the view's
 * `localStorage`, which WebKit keeps on disk for the server origin, and serves it to
 * the window, so notes, the session and its cookie all survive a quit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { serve } from "@sdxc/desktop";

import { createWebRouter } from "~/app/initializers/router";

serve(createWebRouter({ storage: localStorage }), { storage: localStorage });
