/**
 * The names every form of the app submits its fields under, in one place so the page drawing a
 * form and the handler reading it agree, and so a page can be drawn without the handler.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The field a saved search's name is submitted under. */
export const SEARCH_NAME_FIELD = "name";

/** The file field the upload arrives in. */
export const FILE_FIELD = "file";

/** The field the feed page's own control submits the chosen span under. */
export const VELOCITY_FIELD = "velocity";

/** The field the feed page's own control submits which way it is moving under. */
export const PIN_FIELD = "pinned";

/** The field the feed page's own control submits which way it is moving under. */
export const NOTIFY_FIELD = "notify";

/** The field the feed page's own control submits which way it is moving under. */
export const PARAMETERS_FIELD = "keep";

/** The field naming the folder to file into, whose empty value takes the feed out of one. */
export const FOLDER_FIELD = "folderId";

/** The field a folder's name is submitted under, wherever one is named. */
export const FOLDER_TITLE_FIELD = "title";

/** The field naming a label the reader already has, which the picker submits. */
export const TAG_FIELD = "tagId";

/** The field a label's name is submitted under, wherever one is named. */
export const TAG_NAME_FIELD = "name";

/** The field a rule's part of a post is submitted under, wherever one is named. */
export const RULE_PART_FIELD = "field";

/** The field a rule's text is submitted under. */
export const RULE_VALUE_FIELD = "value";

/** The field a rule's action is submitted under. */
export const RULE_ACTION_FIELD = "action";

/** The field a rule's scope is submitted under, empty for one covering every feed. */
export const RULE_FEED_FIELD = "feed";

/** The field the scheme is submitted under. */
export const THEME_FIELD = "theme";

/** The field the reading face is submitted under, beside {@link THEME_FIELD}. */
export const FACE_FIELD = "face";

/** The field each switch submits, absent from the body when the reader turned it off. */
export const PUSH_FIELD = "push";

/** The field the email switch submits, beside {@link PUSH_FIELD}. */
export const EMAIL_FIELD = "email";

/** The field saying whether the window applies at all. */
export const QUIET_ENABLED_FIELD = "quietHours";

/** The field carrying the local hour the window opens at. */
export const QUIET_FROM_FIELD = "quietFrom";

/** The field carrying the local hour it closes at. */
export const QUIET_TO_FIELD = "quietTo";

/** The field a token's name is submitted under. */
export const TOKEN_NAME_FIELD = "name";

/** The field a token's scope is submitted under. */
export const TOKEN_SCOPE_FIELD = "scope";

/** The query naming the help page a reader came from, so support knows where they got stuck. */
export const SUPPORT_FROM_PARAM = "from";
