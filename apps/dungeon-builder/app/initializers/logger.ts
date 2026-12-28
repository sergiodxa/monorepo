/**
 * The one logger the Worker and the command line share, which each request and command records
 * its wide event through.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createLogger } from "@sdxc/logger";

/** The app's logger, tagged with its service name. */
export const logger = createLogger({ service: "dungeon-builder" });
