/**
 * Tells a finger that rests on a button, to read what it is, from one that taps it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Milliseconds a finger rests on a button before lifting it stops being a tap. */
const REST = 450;

/** The last press on a group of buttons. */
export class TouchHold {
	#since: number | null = null;

	/** A press began. A mouse can point without pressing, so only a finger can be reading. */
	press({ pointerType, timeStamp }: Pick<PointerEvent, "pointerType" | "timeStamp">): void {
		this.#since = pointerType === "touch" ? timeStamp : null;
	}

	/** Whether the click of a press only ends the reading. A click from the keyboard never does. */
	isReading({ timeStamp }: Pick<Event, "timeStamp">): boolean {
		let since = this.#since;
		this.#since = null;
		return since !== null && timeStamp - since > REST;
	}
}
