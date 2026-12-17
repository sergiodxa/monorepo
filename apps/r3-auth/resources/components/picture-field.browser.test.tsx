/**
 * Browser tests of the picture control: a chosen file shows at once, one the server would
 * find too large is made smaller, one it cannot read is refused in place, the camera's photo is
 * sent like a file, and the file and "Remove" never disagree.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { SettingsSection } from "@sdxc/ui/app";
import { render } from "remix/component/test";
import { afterEach, describe, expect, onTestFinished, test, vi } from "vitest";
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
	camera: {
		title: "Take a photo",
		stages: {
			starting: "Allow the camera.",
			live: "Center your face.",
			taken: "Use it or take another.",
			blocked: "The camera is blocked.",
			unavailable: "The camera did not start.",
		},
		take: "Take photo",
		use: "Use photo",
		retake: "Take another",
		tryAgain: "Try again",
		cancel: "Cancel",
	},
	problems: { type: "Wrong type.", damaged: "Damaged." },
};

/** The drawing shown for a person without a picture. */
const FALLBACK = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E";

const CURRENT = "data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=";

let result: RenderResult | undefined;
afterEach(() => {
	result?.cleanup();
	vi.restoreAllMocks();
});

/** Mounts the control in a form, for a person who has a picture unless told otherwise. */
function mount(props: { removable?: boolean; error?: string } = {}) {
	result = render(
		<form>
			<PictureField
				layout="field"
				src={CURRENT}
				fallback={FALLBACK}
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

	test("shows the default drawing once the picture is marked to be removed, and drops the file", async () => {
		let field = mount();
		await userEvent.upload(field.file, await photo(20, 20));
		await expect.poll(field.src).not.toBe(CURRENT);

		await userEvent.click(field.remove.closest("label")!);

		await expect.poll(field.src).toBe(FALLBACK);
		expect(field.file.files).toHaveLength(0);
	});

	test("unmarks the removal when another picture is chosen", async () => {
		let field = mount();
		await userEvent.click(field.remove.closest("label")!);
		await expect.poll(field.src).toBe(FALLBACK);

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
						fallback={FALLBACK}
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
						labels={{ available: "Available.", taken: "Taken.", invalid: "Invalid." }}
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

/** Gives the browser a camera that shows a blank picture, or that the person blocked. */
function plugInCamera(blocked = false) {
	let canvas = document.createElement("canvas");
	[canvas.width, canvas.height] = [640, 480];
	let drawing = setInterval(() => canvas.getContext("2d")!.fillRect(0, 0, 640, 480), 30);
	onTestFinished(() => clearInterval(drawing));
	let streams: MediaStream[] = [];

	vi.spyOn(navigator.mediaDevices, "enumerateDevices").mockResolvedValue([
		{ kind: "videoinput", deviceId: "", groupId: "", label: "", toJSON: () => ({}) },
	]);
	vi.spyOn(navigator.mediaDevices, "getUserMedia").mockImplementation(async () => {
		if (blocked) throw new DOMException("Blocked", "NotAllowedError");
		let stream = canvas.captureStream(30);
		streams.push(stream);
		return stream;
	});
	return { off: () => streams.every((stream) => stream.getTracks()[0]!.readyState === "ended") };
}

describe("PictureField's camera", () => {
	let button = (name: string) => page.getByRole("button", { name, exact: true });

	test("offers the camera only on a device with one", async () => {
		vi.spyOn(navigator.mediaDevices, "enumerateDevices").mockResolvedValue([]);
		let field = mount();
		await new Promise((resolve) => setTimeout(resolve, 50));

		expect(field.container.querySelector("button")).toBeNull();
	});

	test("puts the photo a person keeps where a chosen file would be, and turns off", async () => {
		let camera = plugInCamera();
		let field = mount();
		await userEvent.click(button("Take a photo"));
		await expect.element(page.getByText("Center your face.")).toBeVisible();

		await userEvent.click(button("Take photo"));
		await userEvent.click(button("Take another"));
		await userEvent.click(button("Take photo"));
		await userEvent.click(button("Use photo"));

		await expect.poll(() => field.file.files?.[0]?.name).toBe("camera.png");
		let bitmap = await createImageBitmap(field.file.files![0]!);
		expect([bitmap.width, bitmap.height]).toEqual([480, 480]);
		await expect.poll(field.src).toMatch(/^data:image/);
		expect(field.container.querySelector("dialog")!.open).toBe(false);
		await expect.poll(camera.off).toBe(true);
	});

	test("turns off and keeps the old picture when the person cancels", async () => {
		let camera = plugInCamera();
		let field = mount();
		await userEvent.click(button("Take a photo"));
		await expect.element(page.getByText("Center your face.")).toBeVisible();

		await userEvent.click(button("Cancel"));

		await expect.poll(camera.off).toBe(true);
		expect(field.src()).toBe(CURRENT);
		expect(field.file.files).toHaveLength(0);
	});

	test("says the camera is blocked and lets the person try again", async () => {
		plugInCamera(true);
		mount();
		await userEvent.click(button("Take a photo"));
		await expect.element(page.getByText("The camera is blocked.")).toBeVisible();

		plugInCamera();
		await userEvent.click(button("Try again"));

		await expect.element(page.getByText("Center your face.")).toBeVisible();
	});
});
