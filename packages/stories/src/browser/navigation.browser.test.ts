/**
 * Tests which navigations leave a story, in an iframe that really navigates, with a second
 * listener standing where Remix registers its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, onTestFinished, test } from "vitest";

import { stopNavigation } from "./navigation.js";

/** An iframe that stops navigations, and the ones that reached the listener after it. */
async function openStory() {
	let iframe = document.createElement("iframe");
	let loaded = nextLoad(iframe);
	iframe.src = "/favicon.ico?story";
	document.body.append(iframe);
	onTestFinished(() => iframe.remove());
	await loaded;

	let reached: string[] = [];
	let story = iframe.contentWindow!;
	story.navigation.addEventListener("navigate", stopNavigation);
	story.navigation.addEventListener("navigate", (event) => {
		reached.push(event.navigationType);
	});
	return { iframe, story, reached };
}

/** Resolves when `iframe` finishes loading a document. */
function nextLoad(iframe: HTMLIFrameElement) {
	return new Promise((resolve) => iframe.addEventListener("load", resolve, { once: true }));
}

test("leaves a reload to the browser alone", async () => {
	let { iframe, story, reached } = await openStory();
	let loaded = nextLoad(iframe);
	story.location.reload();
	await loaded;
	expect(reached).toEqual([]);
});

test("keeps the story in place when a link is followed", async () => {
	let { story, reached } = await openStory();
	let before = story.location.href;
	let link = story.document.createElement("a");
	link.href = "/invoices";
	story.document.body.append(link);
	link.click();
	expect(story.location.href).toBe(before);
	expect(reached).toEqual([]);
});

test("lets a hash link move within the story", async () => {
	let { story, reached } = await openStory();
	story.location.hash = "details";
	expect(story.location.hash).toBe("#details");
	expect(reached).toHaveLength(1);
});
