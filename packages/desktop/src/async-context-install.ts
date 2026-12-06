/**
 * The server page's first script: installs the async context runtime before the server
 * bundle loads, so every module of the app, its dependencies included, evaluates with
 * scheduled callbacks and rewritten awaits keeping their `AsyncLocalStorage` stores.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { installAsyncContext } from "./async-context.js";

installAsyncContext();
