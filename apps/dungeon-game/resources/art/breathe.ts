/**
 * Lets the page answer in the middle of a long painting: whoever paints many things waits here before each,
 * and once they have worked for a while the browser draws its frame and hears the buttons first.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Milliseconds of painting in a row that still fit in a frame beside the game's own. */
const SPELL = 5;

/** When the page was last let go. */
let since = Number.NEGATIVE_INFINITY;

/** The turn of whoever asked last, which the next one waits for. */
let line: Promise<void> = Promise.resolve();

/** Lets the browser do whatever waits, and goes on right after. */
function letGo(): Promise<void> {
	return new Promise((resolve) => {
		let { port1, port2 } = new MessageChannel();
		port1.addEventListener("message", () => {
			port1.close();
			since = performance.now();
			resolve();
		});
		port1.start();
		port2.postMessage(null);
	});
}

/**
 * Goes on at once while there is time left, or after the page had its turn. Whoever asks goes on in order,
 * and each one's painting counts for the next, however many ask together.
 */
export function breathe(): Promise<void> {
	line = line.then(() => (performance.now() - since > SPELL ? letGo() : undefined));
	return line;
}
