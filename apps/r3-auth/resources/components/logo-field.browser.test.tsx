/**
 * Browser tests of the logo control: a chosen logo shows at once and whole, one the server
 * would find too large is made smaller with its proportions and transparency, and the file and
 * "Remove" never disagree.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { TextField } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app";
import { render } from "remix/component/test";
import { afterEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import { LogoField } from "~/resources/components/logo-field";
import { splitField } from "~/resources/components/split-field";

const LABELS = {
	caption: "Logo",
	hint: "PNG, JPEG or WebP.",
	add: "Add a logo",
	change: "Change logo",
	remove: "Remove logo",
	keep: "Keep logo",
	problems: { type: "Wrong type.", damaged: "Damaged." },
};

const CURRENT = "data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=";

let result: RenderResult | undefined;
afterEach(() => result?.cleanup());

/** Mounts the control in a form, for an app with a logo unless told otherwise. */
function mount(props: { src?: string | null; error?: string } = {}) {
	result = render(
		<form>
			<LogoField
				src={props.src === undefined ? CURRENT : props.src}
				initial="A"
				removing={false}
				labels={LABELS}
				error={props.error ?? null}
				focusOnLoad={false}
			/>
		</form>,
	);
	let container = result.container;
	return {
		container,
		file: container.querySelector<HTMLInputElement>("input[type=file]")!,
		remove: () => container.querySelector<HTMLInputElement>("input[type=checkbox]"),
		src: () => container.querySelector("img")?.getAttribute("src") ?? null,
		error: () => container.querySelector("[role=alert]")?.textContent ?? null,
	};
}

/** A mark in the left half of a transparent picture. */
async function mark(width: number, height: number): Promise<File> {
	let canvas = new OffscreenCanvas(width, height);
	canvas.getContext("2d")!.fillRect(0, 0, width / 2, height);
	return new File([await canvas.convertToBlob({ type: "image/png" })], "mark.png", {
		type: "image/png",
	});
}

describe("LogoField", () => {
	test("shows a chosen logo whole at once, and sends it as it is", async () => {
		let field = mount();
		let chosen = await mark(60, 20);

		await userEvent.upload(field.file, chosen);

		await expect.poll(field.src).toMatch(/^data:image\/(webp|png)/);
		expect(field.file.files?.[0]?.size).toBe(chosen.size);
		let image = field.container.querySelector("img")!;
		await image.decode();
		expect([image.naturalWidth, image.naturalHeight]).toEqual([60, 20]);
		expect(getComputedStyle(image).objectFit).toBe("contain");
	});

	test("makes a logo over the pixel limit smaller, with its shape and transparency", async () => {
		let field = mount();

		await userEvent.upload(field.file, await mark(4096, 2048));

		await expect.poll(() => field.file.files?.[0]?.name).toBe("picture.png");
		let bitmap = await createImageBitmap(field.file.files![0]!);
		expect([bitmap.width, bitmap.height]).toEqual([512, 256]);
		let context = new OffscreenCanvas(512, 256).getContext("2d")!;
		context.drawImage(bitmap, 0, 0);
		expect(context.getImageData(100, 100, 1, 1).data[3]).toBe(255);
		expect(context.getImageData(400, 100, 1, 1).data[3]).toBe(0);
	});

	test("refuses a file it cannot use, in place, and empties the input", async () => {
		let field = mount();

		await userEvent.upload(field.file, new File(["<svg/>"], "a.svg", { type: "image/svg+xml" }));

		await expect.poll(field.error).toBe("Wrong type.");
		expect(field.file.files).toHaveLength(0);
		expect(field.src()).toBe(CURRENT);
	});

	test("shows the initial once the logo is marked to be removed, and takes that back", async () => {
		let field = mount();
		await userEvent.upload(field.file, await mark(20, 20));
		await expect.poll(field.src).not.toBe(CURRENT);

		await userEvent.click(field.remove()!.closest("label")!);
		await expect.poll(field.src).toBeNull();
		expect(field.remove()!.checked).toBe(true);
		expect(field.file.files).toHaveLength(0);
		expect(field.container.textContent).toContain("Add a logo");

		await userEvent.click(field.remove()!.closest("label")!);
		await expect.poll(field.src).toBe(CURRENT);
	});

	test("offers no removal to an app without a logo until one is chosen", async () => {
		let field = mount({ src: null });
		expect(field.remove()).toBeNull();
		expect(field.container.textContent).toContain("Add a logo");

		await userEvent.upload(field.file, await mark(20, 20));
		await expect.poll(() => field.container.textContent).toContain("Change logo");

		await userEvent.click(field.remove()!.closest("label")!);
		await expect.poll(field.src).toBeNull();
		expect(field.file.files).toHaveLength(0);
	});

	test("links the server's refusal to the input until another logo is chosen", async () => {
		let field = mount({ error: "Too large." });
		let ids = field.file.getAttribute("aria-describedby")!.split(" ");
		expect(ids.map((id) => document.getElementById(id)?.textContent)).toEqual([
			"PNG, JPEG or WebP.",
			"Too large.",
		]);

		await userEvent.upload(field.file, await mark(20, 20));
		await expect.poll(field.error).toBeNull();
	});

	test("shares the two columns of a settings card with the fields around it", async () => {
		await page.viewport(1000, 600);
		result = render(
			<SettingsSection save="none">
				<SettingsSection.Card>
					<TextField name="name" defaultValue="" mix={[splitField()]}>
						<TextField.Label>Name</TextField.Label>
						<TextField.Description data-caption="">Where it shows.</TextField.Description>
					</TextField>
					<LogoField
						src={null}
						initial="A"
						removing={false}
						labels={LABELS}
						error={null}
						focusOnLoad={false}
					/>
				</SettingsSection.Card>
			</SettingsSection>,
		);
		let left = (selector: string) =>
			result!.container.querySelector(selector)!.getBoundingClientRect().left;

		expect(left('[data-slot="image-placeholder"]')).toBeCloseTo(left("input[name=name]"), 0);
	});
});
