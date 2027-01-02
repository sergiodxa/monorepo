/**
 * Runs the demo route checks over the tuppence app, in a file of its own so its crawl takes a
 * worker apart from the other apps'.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describeDemoAppRoutes } from "~/app/test/demo-app-routes";

describeDemoAppRoutes("tuppence");
