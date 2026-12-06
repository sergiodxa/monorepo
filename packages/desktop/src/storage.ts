/**
 * The key-value storage the shell keeps between launches. In the app it is
 * `localStorage`, which the hidden view shares with the pages on the loopback origin
 * and WebKit writes to disk; the in-memory one here lasts as long as the object.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The part of the Web Storage API the shell reads and writes. `localStorage` fits it. */
export interface KeyValueStorage {
	getItem(key: string): string | null;
	setItem(key: string, value: string): void;
	removeItem(key: string): void;
}

/** A storage that lives as long as the object, so each caller starts empty. */
export function createMemoryStorage(): KeyValueStorage {
	let entries = new Map<string, string>();
	return {
		getItem(key) {
			return entries.get(key) ?? null;
		},
		setItem(key, value) {
			entries.set(key, value);
		},
		removeItem(key) {
			entries.delete(key);
		},
	};
}
