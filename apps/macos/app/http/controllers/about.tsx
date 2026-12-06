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
export default createAction(routes.about, () => page("About", <AboutView />));
