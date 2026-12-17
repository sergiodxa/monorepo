/**
 * Holds the copy button to what a person sees: an icon with a name, which turns into a check
 * and says so once the value is on the clipboard.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";

import CopyButton from "~/resources/components/copy-button";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	vi.restoreAllMocks();
});

test("copies the value and swaps its icon for a check", async () => {
	let write = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
	mounted = render(<CopyButton value="client-1" label="Copy" copiedLabel="Copied" />);
	let button = mounted.container.querySelector("button")!;

	expect(button.innerText.trim()).toBe("");
	expect(button.getAttribute("aria-label")).toBe("Copy");
	expect(button.querySelector(".lucide-copy")).not.toBeNull();

	await userEvent.click(button);

	await expect.poll(() => button.getAttribute("aria-label")).toBe("Copied");
	expect(button.querySelector(".lucide-check")).not.toBeNull();
	expect(write).toHaveBeenCalledWith("client-1");
});
