/**
 * What the app can ask macOS for, from the server bundle or a browser island: each
 * namespace calls one Swift module and answers a `Result`, so code that runs outside the
 * app (tests, a browser) gets an `unavailable` failure instead of a crash.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export type { NativeMessage } from "./call.js";
export type { DesktopEvents, DesktopEventType, DesktopListener } from "./events.js";

export * as activity from "./activity.js";
export * as app from "./app.js";
export * as auth from "./auth.js";
export * as bluetooth from "./bluetooth.js";
export * as calendar from "./calendar.js";
export { call, NativeError } from "./call.js";
export * as clipboard from "./clipboard.js";
export * as contacts from "./contacts.js";
export * as crashes from "./crashes.js";
export * as dialogs from "./dialogs.js";
export * as dock from "./dock.js";
export { on } from "./events.js";
export * as files from "./files.js";
export * as intents from "./intents.js";
export * as keychain from "./keychain.js";
export * as location from "./location.js";
export * as menu from "./menu.js";
export * as notifications from "./notifications.js";
export * as permissions from "./permissions.js";
export * as power from "./power.js";
export * as quickLook from "./quick-look.js";
export * as screen from "./screen.js";
export * as services from "./services.js";
export * as settings from "./settings.js";
export * as shell from "./shell.js";
export * as shortcuts from "./shortcuts.js";
export * as sound from "./sound.js";
export * as speech from "./speech.js";
export * as spotlight from "./spotlight.js";
export * as sqlite from "./sqlite.js";
export * as updates from "./updates.js";
export * as widgets from "./widgets.js";
export * as windows from "./windows.js";
