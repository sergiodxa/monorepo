/**
 * Renders `CommentThread` in a real browser: parts in any order and any subset, depth read
 * through nested replies, the author's comments marked, and the custom properties reaching
 * the parts they restyle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, beforeEach, describe, expect, test } from "vitest";

import { CommentThread } from "./comment-thread.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

let mounted: RenderResult | undefined;

/**
 * The palette an app defines and the theme's tones read at the root; without it every tone
 * resolves to nothing.
 */
const PALETTE = {
	"--ui-color-brand-50": "rgb(240, 240, 255)",
	"--ui-color-brand-600": "rgb(60, 60, 200)",
	"--ui-color-neutral-200": "rgb(200, 200, 200)",
};

beforeEach(() => {
	for (let [name, value] of Object.entries(PALETTE)) {
		document.documentElement.style.setProperty(name, value);
	}
});

afterEach(() => {
	for (let name of Object.keys(PALETTE)) document.documentElement.style.removeProperty(name);
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts `node` into a fresh host and returns the host. */
function mount(node: JSX.Element): HTMLElement {
	let host = document.createElement("div");
	host.style.width = "480px";
	document.body.appendChild(host);
	mounted = render(node, { container: host });
	return host;
}

/** The comment `<li>` with `id`. */
function comment(host: HTMLElement, id: string): HTMLElement {
	return host.querySelector<HTMLElement>(`#${id}`)!;
}

describe("CommentThread", () => {
	test("renders an unmarked ordered list of comments with their parts", () => {
		let host = mount(
			<CommentThread aria-label="Comments">
				<CommentThread.Comment id="comment-1">
					<CommentThread.Header>
						<CommentThread.Author href="https://ada.example.com">Ada</CommentThread.Author>
						<CommentThread.Permalink href="#comment-1">
							<CommentThread.Date dateTime="2026-11-04T10:05">November 4, 2026</CommentThread.Date>
						</CommentThread.Permalink>
					</CommentThread.Header>
					<CommentThread.Body>
						<p>First.</p>
						<p>Second.</p>
					</CommentThread.Body>
					<CommentThread.Footer>
						<a href="#reply">Reply</a>
					</CommentThread.Footer>
				</CommentThread.Comment>
			</CommentThread>,
		);
		let list = host.querySelector("ol")!;
		expect(list.getAttribute("aria-label")).toBe("Comments");
		expect(getComputedStyle(list).listStyleType).toBe("none");
		let item = comment(host, "comment-1");
		expect(item.tagName).toBe("LI");
		expect(item.dataset.depth).toBe("0");
		let author = item.querySelector("[data-slot=comment-thread-author]")!;
		expect(author.tagName).toBe("A");
		expect(author.getAttribute("href")).toBe("https://ada.example.com");
		let time = item.querySelector("time")!;
		expect(time.getAttribute("datetime")).toBe("2026-11-04T10:05");
		expect(time.closest("a")?.getAttribute("href")).toBe("#comment-1");
		expect(item.querySelector("header")).not.toBeNull();
		expect(item.querySelector("footer")?.textContent).toBe("Reply");
	});

	test("spaces the body's paragraphs with no margin outside them", () => {
		let body = mount(
			<CommentThread.Body>
				<p>First.</p>
				<p>Second.</p>
			</CommentThread.Body>,
		).querySelector<HTMLElement>("[data-slot=comment-thread-body]")!;
		let [first, second] = body.querySelectorAll("p");
		expect(getComputedStyle(first!).marginTop).toBe("0px");
		expect(getComputedStyle(second!).marginBottom).toBe("0px");
		expect(Number.parseFloat(getComputedStyle(second!).marginTop)).toBeGreaterThan(0);
		let bodyBox = body.getBoundingClientRect();
		expect(first!.getBoundingClientRect().top).toBe(bodyBox.top);
	});

	test("renders the author as a span without an href", () => {
		let author = mount(<CommentThread.Author>Anonymous</CommentThread.Author>).querySelector(
			"[data-slot=comment-thread-author]",
		)!;
		expect(author.tagName).toBe("SPAN");
		expect(getComputedStyle(author).fontWeight).toBe("600");
	});

	test("lays parts out in the order written, and a missing part leaves no gap", () => {
		let host = mount(
			<CommentThread>
				<CommentThread.Comment id="a">
					<CommentThread.Body>
						<p>Body first.</p>
					</CommentThread.Body>
					<CommentThread.Header>
						<CommentThread.Author>Bo</CommentThread.Author>
					</CommentThread.Header>
				</CommentThread.Comment>
				<CommentThread.Comment id="b">
					<CommentThread.Body>
						<p>Only a body.</p>
					</CommentThread.Body>
				</CommentThread.Comment>
			</CommentThread>,
		);
		let a = comment(host, "a");
		let body = a.querySelector("[data-slot=comment-thread-body]")!;
		let header = a.querySelector("header")!;
		expect(body.getBoundingClientRect().top).toBeLessThan(header.getBoundingClientRect().top);
		let b = comment(host, "b");
		let onlyBody = b.querySelector("[data-slot=comment-thread-body]")!;
		expect(b.childElementCount).toBe(1);
		expect(onlyBody.getBoundingClientRect().height).toBe(b.getBoundingClientRect().height);
	});

	test("counts depth through nested replies, indenting each past a rule", () => {
		let host = mount(
			<CommentThread>
				<CommentThread.Comment id="top">
					<CommentThread.Body>Top</CommentThread.Body>
					<CommentThread.Replies>
						<CommentThread.Comment id="reply">
							<CommentThread.Body>Reply</CommentThread.Body>
							<CommentThread.Replies>
								<CommentThread.Comment id="deeper">
									<CommentThread.Body>Deeper</CommentThread.Body>
								</CommentThread.Comment>
							</CommentThread.Replies>
						</CommentThread.Comment>
					</CommentThread.Replies>
				</CommentThread.Comment>
				<CommentThread.Comment id="sibling">
					<CommentThread.Body>Sibling</CommentThread.Body>
				</CommentThread.Comment>
			</CommentThread>,
		);
		expect(comment(host, "top").dataset.depth).toBe("0");
		expect(comment(host, "reply").dataset.depth).toBe("1");
		expect(comment(host, "deeper").dataset.depth).toBe("2");
		expect(comment(host, "sibling").dataset.depth).toBe("0");
		let replies = comment(host, "top").querySelector<HTMLElement>(
			"[data-slot=comment-thread-replies]",
		)!;
		expect(replies.tagName).toBe("OL");
		let style = getComputedStyle(replies);
		expect(style.borderLeftStyle).toBe("solid");
		expect(style.borderLeftWidth).toBe("2px");
		expect(style.paddingLeft).toBe("16px");
		expect(
			comment(host, "reply").getBoundingClientRect().left -
				comment(host, "top").getBoundingClientRect().left,
		).toBeGreaterThan(0);
	});

	test("sets a reply list as far below the footer as two comments sit apart", () => {
		let host = mount(
			<CommentThread>
				<CommentThread.Comment id="first">
					<CommentThread.Body>First</CommentThread.Body>
					<CommentThread.Footer>
						<a href="#reply">Reply</a>
					</CommentThread.Footer>
					<CommentThread.Replies>
						<CommentThread.Comment id="answer">
							<CommentThread.Body>Answer</CommentThread.Body>
						</CommentThread.Comment>
					</CommentThread.Replies>
				</CommentThread.Comment>
				<CommentThread.Comment id="second">
					<CommentThread.Body>Second</CommentThread.Body>
				</CommentThread.Comment>
			</CommentThread>,
		);
		let footer = comment(host, "first").querySelector("[data-slot=comment-thread-footer]")!;
		let replies = comment(host, "first").querySelector("[data-slot=comment-thread-replies]")!;
		let toReplies = replies.getBoundingClientRect().top - footer.getBoundingClientRect().bottom;
		let betweenComments =
			comment(host, "second").getBoundingClientRect().top -
			comment(host, "first").getBoundingClientRect().bottom;
		expect(toReplies).toBe(betweenComments);
	});

	test("draws a comment alone at depth zero", () => {
		let item = mount(
			<CommentThread.Comment id="solo">
				<CommentThread.Body>Alone</CommentThread.Body>
			</CommentThread.Comment>,
		).querySelector<HTMLElement>("#solo")!;
		expect(item.dataset.depth).toBe("0");
	});

	test("marks the author's comment with a tinted, rounded surface and no rule of its own", () => {
		let host = mount(
			<CommentThread>
				<CommentThread.Comment id="reader">
					<CommentThread.Body>Reader</CommentThread.Body>
				</CommentThread.Comment>
				<CommentThread.Comment id="author" byAuthor>
					<CommentThread.Body>Author</CommentThread.Body>
				</CommentThread.Comment>
			</CommentThread>,
		);
		let reader = getComputedStyle(comment(host, "reader"));
		let author = getComputedStyle(comment(host, "author"));
		expect(reader.backgroundColor).toBe("rgba(0, 0, 0, 0)");
		expect(reader.borderLeftWidth).toBe("0px");
		expect(author.backgroundColor).toBe("rgb(240, 240, 255)");
		expect(author.borderLeftWidth).toBe("0px");
		expect(parseFloat(author.borderTopLeftRadius)).toBeGreaterThan(0);
		expect(comment(host, "author").hasAttribute("data-by-author")).toBe(true);
	});
});

describe("CommentThread custom properties", () => {
	test("restyle the parts from the thread's root", () => {
		let host = mount(
			<CommentThread
				style={{
					"--ui-comment-thread-author-bg": "rgb(1, 2, 3)",
					"--ui-comment-thread-author-radius": "3px",
					"--ui-comment-thread-rule-color": "rgb(7, 8, 9)",
					"--ui-comment-thread-body-font-family": "serif",
				}}
			>
				<CommentThread.Comment id="top" byAuthor>
					<CommentThread.Body>Top</CommentThread.Body>
					<CommentThread.Replies>
						<CommentThread.Comment id="reply">
							<CommentThread.Body>Reply</CommentThread.Body>
						</CommentThread.Comment>
					</CommentThread.Replies>
				</CommentThread.Comment>
			</CommentThread>,
		);
		let top = comment(host, "top");
		expect(getComputedStyle(top).backgroundColor).toBe("rgb(1, 2, 3)");
		expect(getComputedStyle(top).borderTopLeftRadius).toBe("3px");
		expect(
			getComputedStyle(top.querySelector("[data-slot=comment-thread-replies]")!).borderLeftColor,
		).toBe("rgb(7, 8, 9)");
		expect(getComputedStyle(top.querySelector("[data-slot=comment-thread-body]")!).fontFamily).toBe(
			"serif",
		);
	});
});
