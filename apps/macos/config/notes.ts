/**
 * The limits of a note, shared by the form's validator and the counter beside the field
 * so both promise the same thing, the activity type a note's page hands off, and the
 * drop target the notes list names.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The longest note, counted in what a reader sees as characters, so an emoji costs one. */
export const NOTE_MAX_LENGTH = 280;

/** The Handoff and search activity a note's page offers, declared in the app's `activities`. */
export const NOTE_ACTIVITY = "com.sdxc.macos.note";

/** The `data-desktop-drop` name of the notes list, where dropped files are imported. */
export const NOTES_DROP = "notes";
