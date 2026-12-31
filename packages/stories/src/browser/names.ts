/**
 * The paths and element names both this package's server and its browser scripts use, in a
 * module of their own so the server can read them without starting a script.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Path of the socket that closes when the server restarts. */
export const RELOAD_PATH = "/reload";

/** Path that answers what a `<Frame>` of a story shows. */
export const FRAME_PATH = "/frame";

/** Path every story's page sits under. */
export const STORIES_PATH = "/stories/";

/** Path of the script every story's page runs. */
export const STORY_SCRIPT_PATH = "/story.js";

/** Name of the performance mark a story's page leaves once its islands work and it is pressed. */
export const READY_MARK = "sdxc-stories-ready";

/** Name of the `<meta>` holding the URL of the app's copy of Remix. */
export const RUNTIME_META = "sdxc-stories-runtime";

/** `id` of the iframe showing the open story. */
export const STORY_FRAME_ID = "story";
