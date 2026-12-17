/**
 * Takes a photo with the device's camera from inside the page: a camera button, shown where
 * there is a camera to use, and the dialog it opens, which shows the picture live, takes it and
 * lets the person take it again before they keep it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "remix/component";

import { CameraIcon, CameraOffIcon } from "@sdxc/icons";
import { iife } from "@sdxc/iife";
import { isFailure, wrap } from "@sdxc/result";
import { bg, fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { grid } from "@sdxc/u/layout";
import { overflow } from "@sdxc/u/overflow";
import { circle, is, maxIs } from "@sdxc/u/size";
import { textAlign } from "@sdxc/u/typography";
import { Button, Dialog } from "@sdxc/ui";
import { on } from "remix/component";

import { PICTURE_SIZE } from "~/config/pictures";

/** The event a kept photo is announced with; it bubbles from the dialog. */
export const PHOTO_TAKEN_EVENT = "photo-taken";

declare global {
	interface HTMLElementEventMap {
		[PHOTO_TAKEN_EVENT]: PhotoTakenEvent;
	}
}

/** Carries the photo a person decided to keep, ready to be sent in a form. */
export class PhotoTakenEvent extends Event {
	/** A square PNG at the size the server keeps. */
	readonly file: File;

	/** @param file - The photo that was kept. */
	constructor(file: File) {
		super(PHOTO_TAKEN_EVENT, { bubbles: true });
		this.file = file;
	}
}

/** Where the dialog is: waiting for leave to use the camera, showing it, or explaining why not. */
type Stage = "starting" | "live" | "taken" | "blocked" | "unavailable";

export namespace CameraCapture {
	export interface Labels {
		/** Names the camera button and the dialog. */
		title: string;
		/** What to do or what went wrong, at each stage. */
		stages: Record<Stage, string>;
		take: string;
		use: string;
		retake: string;
		tryAgain: string;
		cancel: string;
	}

	export interface Props {
		labels: Labels;
		/** Styles the camera button, which the field places over the picture. */
		mix: TagProps<"button">["mix"];
	}
}

/** A photo to send, and its `data:` address, which the page's policy lets an image show. */
interface Photo {
	file: File;
	src: string;
}

/** Takes the middle of what the camera shows now, the right way round for everyone else. */
async function takeSquare(video: HTMLVideoElement): Promise<Photo | null> {
	let crop = Math.min(video.videoWidth, video.videoHeight);
	let canvas = document.createElement("canvas");
	canvas.width = canvas.height = Math.min(crop, PICTURE_SIZE);
	let context = canvas.getContext("2d");
	if (!context || crop === 0) return null;

	context.imageSmoothingQuality = "high";
	let left = (video.videoWidth - crop) / 2;
	let top = (video.videoHeight - crop) / 2;
	context.drawImage(video, left, top, crop, crop, 0, 0, canvas.width, canvas.height);
	let blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
	if (!blob) return null;
	let file = new File([blob], "camera.png", { type: "image/png" });
	return { file, src: canvas.toDataURL("image/webp", 0.8) };
}

/**
 * Renders nothing until it knows the device has a camera. The camera runs only while the dialog
 * is open, so its light goes off as soon as the person is done.
 */
export function CameraCapture(handle: Handle<CameraCapture.Props>) {
	let dialogId = `${handle.id}-dialog`;
	let titleId = `${handle.id}-title`;

	let available = false;
	let stage: Stage = "starting";
	let stream: MediaStream | null = null;
	let taken: Photo | null = null;

	handle.queueTask(async () => {
		let devices = await wrap(() => navigator.mediaDevices.enumerateDevices());
		if (handle.signal.aborted || isFailure(devices)) return;
		available = devices.data.some((device) => device.kind === "videoinput");
		if (available) void handle.update();
	});
	handle.signal.addEventListener("abort", stop);

	/** Moves to a stage and shows it. */
	function show(next: Stage) {
		stage = next;
		void handle.update();
	}

	/** Turns the camera off. */
	function stop() {
		for (let track of stream?.getTracks() ?? []) track.stop();
		stream = null;
		taken = null;
	}

	/** Asks for the camera and shows it; a dialog closed meanwhile turns it straight off. */
	async function start(dialog: HTMLDialogElement) {
		stop();
		show("starting");
		let opened = await wrap(() =>
			navigator.mediaDevices.getUserMedia({
				audio: false,
				video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
			}),
		);
		if (isFailure(opened)) {
			return show(opened.error.name === "NotAllowedError" ? "blocked" : "unavailable");
		}

		stream = opened.data;
		if (!dialog.open || handle.signal.aborted) return stop();
		let video = dialog.querySelector("video")!;
		video.srcObject = stream;
		let playing = await wrap(() => video.play());
		if (dialog.open) show(isFailure(playing) ? "unavailable" : "live");
	}

	/** Takes the photo, keeps it, or asks for the camera again, whichever the stage calls for. */
	async function advance(event: MouseEvent & { currentTarget: HTMLButtonElement }) {
		let dialog = event.currentTarget.closest("dialog");
		if (!dialog || event.detail > 1) return;

		if (taken) {
			dialog.dispatchEvent(new PhotoTakenEvent(taken.file));
			return dialog.close();
		}
		if (stage !== "live") return await start(dialog);

		let photo = await takeSquare(dialog.querySelector("video")!);
		if (!photo || !dialog.open) return;
		taken = photo;
		show("taken");
	}

	/** Returns to the live picture from a photo, or leaves. */
	function goBack(event: MouseEvent & { currentTarget: HTMLButtonElement }) {
		if (!taken) return event.currentTarget.closest("dialog")?.close();
		taken = null;
		show("live");
	}

	return () => {
		if (!available) return null;
		let { labels } = handle.props;
		let off = stage === "blocked" || stage === "unavailable";
		let primary = iife(() => {
			if (stage === "taken") return labels.use;
			return off ? labels.tryAgain : labels.take;
		});

		return (
			<>
				<button
					type="button"
					commandfor={dialogId}
					command="show-modal"
					aria-label={labels.title}
					title={labels.title}
					mix={handle.props.mix}
				>
					<CameraIcon size={16} aria-hidden="true" />
				</button>
				<Dialog
					id={dialogId}
					aria-labelledby={titleId}
					mix={[
						maxIs("24rem"),
						on<HTMLDialogElement, "toggle">("toggle", (event) => {
							if (event.newState === "open") void start(event.currentTarget);
							else stop();
						}),
					]}
				>
					<Dialog.Header mix={[textAlign("center")]}>
						<Dialog.Title id={titleId}>{labels.title}</Dialog.Title>
						<Dialog.Description role="status">{labels.stages[stage]}</Dialog.Description>
					</Dialog.Header>
					<div
						mix={[
							grid(),
							circle(),
							overflow("hidden"),
							is("full"),
							maxIs("18rem"),
							bg("color-mix(in srgb, currentColor 10%, transparent)"),
							fg("neutral.muted"),
							raw({
								aspectRatio: "1",
								placeItems: "center",
								marginInline: "auto",
								"& > *": { gridArea: "1 / 1" },
								"& > :is(video, img)": {
									inlineSize: "100%",
									blockSize: "100%",
									objectFit: "cover",
								},
								"& > video": { transform: "scaleX(-1)" },
								"& > video[hidden]": { display: "none" },
							}),
						]}
					>
						{off && <CameraOffIcon size={32} aria-hidden="true" />}
						<video muted playsInline hidden={stage !== "live"} aria-hidden="true" />
						{taken && <img src={taken.src} alt="" />}
					</div>
					<Dialog.Footer>
						<Button
							type="button"
							color="neutral"
							variant="surface"
							mix={[on<HTMLButtonElement, "click">("click", goBack)]}
						>
							{stage === "taken" ? labels.retake : labels.cancel}
						</Button>
						<Button
							type="button"
							color="brand"
							disabled={stage === "starting"}
							mix={[on<HTMLButtonElement, "click">("click", advance)]}
						>
							{primary}
						</Button>
					</Dialog.Footer>
				</Dialog>
			</>
		);
	};
}

export default CameraCapture;
