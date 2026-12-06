/**
 * Public surface of the desktop package: `serve()` installs a fetch router as the
 * server of a native macOS app's pages, and the `sdxc-desktop` command line builds the
 * `.app` around it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export type { BridgeResult, DesktopHandler, Fetcher } from "./bridge.js";
export type {
	DesktopSocketEventMap,
	SocketData,
	SocketEvent,
	UpgradeOptions,
	WebSocketUpgrade,
} from "./socket.js";
export type { KeyValueStorage } from "./storage.js";

export { HANDLER_GLOBAL, serve } from "./serve.js";
export { DesktopSocket, upgradeWebSocket } from "./socket.js";
export { createFileStorage } from "./file-storage.js";
export { createMemoryStorage } from "./storage.js";
