/**
 * The answer to whether an account that waits to be deleted is kept.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

/** `keep` stops the deletion and signs in; `leave` changes nothing. */
export const KeepAccountSchema = s.object({ intent: s.enum_(["keep", "leave"]) });
