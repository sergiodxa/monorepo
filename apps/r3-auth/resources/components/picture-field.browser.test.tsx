/**
 * Browser tests of the picture control: a chosen file shows at once, one the server would
 * find too large is made smaller, one it cannot read is refused in place, and the file and
 * "Remove" never disagree.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { SettingsSection } from "@sdxc/ui/app";
import { render } from "remix/component/test";
import { afterEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import { PictureField } from "~/resources/components/picture-field";
import { UsernameField } from "~/resources/components/username-field";

const LABELS = {
	caption: "Picture",
	hint: "PNG, JPEG or WebP.",
	add: "Add a photo",
	change: "Change photo",
	remove: "Remove photo",
	keep: "Keep photo",
	problems: { type: "Wrong type.", damaged: "Damaged." },
};

const CURRENT = "data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=";

let result: RenderResult | undefined;
afterEach(() => result?.cleanup());

/** Mounts the control in a form, for a person who has a picture unless told otherwise. */
function mount(props: { removable?: boolean; error?: string } = {}) {
	result = render(
		<form>
			<PictureField
				layout="field"
				src={CURRENT}
				initials="JD"
				removable={props.removable ?? true}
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
		remove: container.querySelector<HTMLInputElement>("input[type=checkbox]")!,
		src: () => container.querySelector("img")?.getAttribute("src") ?? null,
		error: () => container.querySelector("[role=alert]")?.textContent ?? null,
	};
}

/** A real picture of a size, as a phone would hand over. */
async function photo(width: number, height: number, type = "image/jpeg"): Promise<File> {
	let canvas = new OffscreenCanvas(width, height);
	canvas.getContext("2d")!.fillRect(0, 0, width, height);
	return new File([await canvas.convertToBlob({ type })], "photo.jpg", { type });
}

describe("PictureField", () => {
	test("shows a chosen picture at once, and sends it as it is", async () => {
		let field = mount();
		let chosen = await photo(60, 40);

		await userEvent.upload(field.file, chosen);

		await expect.poll(field.src).toMatch(/^data:image\/(webp|png)/);
		expect(field.file.files?.[0]?.size).toBe(chosen.size);
	});

	test("sends a smaller file for a photo over the pixel limit", async () => {
		let field = mount();

		await userEvent.upload(field.file, await photo(4000, 3000));

		await expect.poll(() => field.file.files?.[0]?.name).toBe("picture.png");
		let bitmap = await createImageBitmap(field.file.files![0]!);
		expect([bitmap.width, bitmap.height]).toEqual([512, 512]);
	});

	test("refuses a file it cannot use, in place, and empties the input", async () => {
		let field = mount();

		await userEvent.upload(field.file, new File(["hi"], "notes.txt", { type: "text/plain" }));
		await expect.poll(field.error).toBe("Wrong type.");
		expect(field.file.files).toHaveLength(0);
		expect(field.file.getAttribute("aria-invalid")).toBe("true");
		expect(field.src()).toBe(CURRENT);

		await userEvent.upload(field.file, new File(["hi"], "photo.png", { type: "image/png" }));
		await expect.poll(field.error).toBe("Damaged.");
	});

	test("shows the initials once the picture is marked to be removed, and drops the file", async () => {
		let field = mount();
		await userEvent.upload(field.file, await photo(20, 20));
		await expect.poll(field.src).not.toBe(CURRENT);

		await userEvent.click(field.remove.closest("label")!);

		await expect.poll(field.src).toBeNull();
		expect(field.file.files).toHaveLength(0);
		expect(field.container.textContent).toContain("JD");
	});

	test("unmarks the removal when another picture is chosen", async () => {
		let field = mount();
		await userEvent.click(field.remove.closest("label")!);
		await expect.poll(field.src).toBeNull();

		await userEvent.upload(field.file, await photo(20, 20));

		await expect.poll(() => field.remove.checked).toBe(false);
		expect(field.src()).toMatch(/^data:image/);
	});

	test("takes back a first picture before it is saved", async () => {
		let field = mount({ removable: false });
		expect(field.remove).toBeNull();
		await userEvent.upload(field.file, await photo(20, 20));
		await expect.poll(() => field.container.textContent).toContain("Change photo");

		let remove = field.container.querySelector<HTMLInputElement>("input[type=checkbox]")!;
		await userEvent.click(remove.closest("label")!);

		await expect.poll(field.src).toBe(CURRENT);
		expect(field.file.files).toHaveLength(0);
		expect(field.container.querySelector("input[type=checkbox]")).toBeNull();
		expect(field.container.textContent).toContain("Add a photo");
	});

	test("links the server's refusal to the input until another picture is chosen", async () => {
		let field = mount({ error: "Too large.", removable: false });
		let ids = field.file.getAttribute("aria-describedby")!.split(" ");
		expect(ids.map((id) => document.getElementById(id)?.textContent)).toEqual([
			"PNG, JPEG or WebP.",
			"Too large.",
		]);
		expect(field.remove).toBeNull();

		await userEvent.upload(field.file, await photo(20, 20));
		await expect.poll(field.error).toBeNull();
	});

	test("shares the two columns of a settings card with the fields after it", async () => {
		await page.viewport(1000, 600);
		result = render(
			<SettingsSection save="none">
				<SettingsSection.Card>
					<PictureField
						layout="field"
						src={CURRENT}
						initials="JD"
						removable
						removing={false}
						labels={LABELS}
						error={null}
						focusOnLoad={false}
					/>
					<UsernameField
						label="Username"
						description="A name only you have."
						placeholder=""
						value="jane"
						current="jane"
						checkHref="/usernames/availability"
						required
						autoComplete="off"
						labels={{ available: "Available.", taken: "Taken." }}
						error={null}
						focusOnLoad={false}
					/>
				</SettingsSection.Card>
			</SettingsSection>,
		);

		let hosts = [...result.container.querySelectorAll("[data-caption]")].map(
			(caption) => caption.parentElement!,
		);
		expect(hosts.map((host) => getComputedStyle(host).display)).toEqual(["grid", "grid"]);
	});
});
