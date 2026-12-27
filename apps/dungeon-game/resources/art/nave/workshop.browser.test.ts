/**
 * Every great statue arrives with its own pixels, carved on a thread of its own or, in a browser that
 * gives no other, on the page's.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { afterEach, expect, test, vi } from "vitest";

import type { GodId } from "~/app/services/game/types";

import type { Delivery } from "./worker";

import { GREAT_STATUES, paintStatue } from "./statues";
import { Workshop } from "./workshop";

const GODS = Object.keys(GREAT_STATUES) as GodId[];

afterEach(() => vi.unstubAllGlobals());

/** Opens a workshop, waits for all of its statues and compares each with the one carved here. */
async function expectAll(): Promise<void> {
	let workshop = new Workshop();
	expect(workshop.statue("tyr")).toBeNull();
	workshop.open();
	workshop.open();
	await vi.waitFor(() => expect(GODS.filter((god) => workshop.statue(god) === null)).toEqual([]), {
		timeout: 10_000,
	});
	for (let god of GODS) {
		let picture = workshop.statue(god)!;
		let { data } = picture.getContext("2d")!.getImageData(0, 0, picture.width, picture.height);
		let carved = paintStatue(god);
		expect([picture.width, picture.height]).toEqual([carved.width, carved.height]);
		expect(data.every((part, index) => part === carved.data[index])).toBe(true);
	}
}

test("arrive from a thread of their own, already packed", async () => {
	let hired = vi.fn();
	let deliveries: Delivery[] = [];
	let Own = Worker;
	vi.stubGlobal(
		"Worker",
		class extends Own {
			constructor(url: string | URL, options?: WorkerOptions) {
				super(url, options);
				hired();
				this.addEventListener("message", ({ data }: MessageEvent<Delivery>) => {
					deliveries.push(data);
				});
			}
		},
	);
	await expectAll();
	expect(hired).toHaveBeenCalledOnce();
	expect(deliveries).toHaveLength(GODS.length);
	expect(deliveries.filter(({ pixels }) => pixels.packed === undefined)).toEqual([]);
});

test("are carved on the page where no thread can start", async () => {
	vi.stubGlobal(
		"Worker",
		class {
			constructor() {
				throw new Error("No threads here");
			}
		},
	);
	await expectAll();
});

test("are carved on the page when the thread fails", async () => {
	vi.stubGlobal(
		"Worker",
		class extends EventTarget {
			terminate(): void {}
			postMessage(): void {
				queueMicrotask(() => this.dispatchEvent(new Event("error")));
			}
		},
	);
	await expectAll();
});
