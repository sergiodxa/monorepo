/**
 * Standard base64 for the bytes that cross into Swift. `callAsyncJavaScript` and
 * script messages carry only JSON, so every request body, response chunk and binary
 * socket frame travels as one of these strings.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * Standard base64 of `bytes`. Encoded in slices so `fromCharCode` never receives
 * the whole body as arguments.
 */
export function bytesToBase64(bytes: Uint8Array): string {
	let parts: string[] = [];
	let size = 0x8000;
	for (let index = 0; index < bytes.length; index += size) {
		let slice = bytes.subarray(index, index + size);
		let chunk = "";
		for (let byte of slice) chunk += String.fromCharCode(byte);
		parts.push(chunk);
	}
	return btoa(parts.join(""));
}

/**
 * The bytes a standard base64 string names, in an `ArrayBuffer` of their own, which
 * a `Request` body and a socket message both accept. `Uint8Array.buffer` is typed wider.
 */
export function base64ToBuffer(value: string): ArrayBuffer {
	let binary = atob(value);
	let copy = new ArrayBuffer(binary.length);
	let bytes = new Uint8Array(copy);
	for (let index = 0; index < binary.length; index += 1) {
		bytes[index] = binary.charCodeAt(index);
	}
	return copy;
}
