/**
 * Where the pointer is at a counter: along the bar of what can be done there, or inside the part it opened,
 * and what is marked to be sold together. Every counter of the town and below moves the same way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Play } from "../play";
import type { Control } from "../screen";

import { pointTo } from "../focus";

/** Whether the pointer is on something of the part that is open. */
function isOnPart(control: Element | null): boolean {
	return control !== null && control.closest("[data-part-open]") !== null;
}

/** The way around one counter. */
export class Browsing {
	/** The part in sight, which is the one the pointer is on along the bar. */
	section: string;
	/** Whether the pointer is inside that part, where the way back leads to the bar. */
	isInside = false;
	/** The ids of what is marked to be sold. */
	readonly marks: Set<string> = new Set();
	#play: Play;
	#turned: () => void;

	/**
	 * Stands before the bar, with the pointer on a part.
	 *
	 * @param turned - Called each time another part comes in sight, before it shows.
	 */
	constructor(play: Play, section: string, turned: () => void) {
		this.section = section;
		this.#play = play;
		this.#turned = turned;
	}

	/** Follows the pointer: along the bar each part comes in sight, and from inside one it stays. */
	follow(control: Control): void {
		let { part } = control.dataset;
		let isInside = isOnPart(control);
		if (part === undefined && !isInside) return;
		let next = part ?? this.section;
		if (next === this.section && isInside === this.isInside) return;
		this.isInside = isInside;
		this.#turnTo(next);
		void this.#play.update();
	}

	/** Goes inside a part, with the pointer on the first thing in it. A part with nothing keeps it on the bar where that is in sight. */
	async enter(section: string): Promise<void> {
		this.#turnTo(section);
		this.isInside = true;
		await this.#play.update();
		this.start();
	}

	/** Puts the pointer on the first thing of the part that is open, or on its way back. */
	start(): void {
		pointTo("[data-part-open] [data-offer]");
		if (!isOnPart(document.activeElement)) pointTo("[data-part-open] [data-back] button");
		this.isInside = isOnPart(document.activeElement);
		void this.#play.update();
	}

	/** Goes back to the bar, answering whether the pointer was inside a part. */
	stepOut(): boolean {
		if (!this.isInside) return false;
		this.isInside = false;
		void this.#play.update().then(() => pointTo(`[data-part="${this.section}"]`));
		return true;
	}

	/** Keeps the pointer where it is after a deal, or takes it to the first thing left when what it was on is gone. */
	settle(): void {
		if (document.activeElement?.closest("[data-offer]") == null) this.start();
		if (!this.isInside) pointTo(`[data-part="${this.section}"]`);
	}

	/** Marks something to be sold, or lets go of it. */
	toggle(id: string): void {
		if (!this.marks.delete(id)) this.marks.add(id);
		this.#play.sounds.play("equip", 0.3);
		void this.#play.update();
	}

	/** Brings a part in sight. What was marked in another one stays marked until the visit ends. */
	#turnTo(section: string): void {
		if (section === this.section) return;
		this.section = section;
		this.#turned();
	}
}
