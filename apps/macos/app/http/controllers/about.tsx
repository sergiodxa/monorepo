/**
 * The about page. One GET, no inputs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import AboutView from "~/resources/views/about";
import routes from "~/routes/web";

import { page } from "./page";

/** GET /about. */
export const about = createAction(routes.about, () => page("About", <AboutView />));
