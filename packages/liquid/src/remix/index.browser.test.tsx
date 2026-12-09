/**
 * Renders Liquid output through `toRemix` in a real browser, proving data stays text, plain
 * elements keep only safe attributes, registered components receive the values a template
 * printed after their schema passed, and a value inside a tag's structure is refused.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Handle, RemixNode } from "@remix-run/component";
import type { RenderResult } from "@remix-run/component/test";
import type { StandardSchemaV1 } from "@standard-schema/spec";

import { render } from "@remix-run/component/test";
import * as s from "@remix-run/data-schema";
import * as coerce from "@remix-run/data-schema/coerce";
import { isFailure, unwrap } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import { Liquid, LiquidRenderError } from "../index.js";

import type { RemixOptions } from "./index.js";

import { toRemix } from "./index.js";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Evaluates `source` with `variables` into segments. */
function segments(source: string, variables: Record<string, unknown> = {}): Liquid.Segment[] {
	return unwrap(Liquid.evaluate(unwrap(Liquid.parse(source)), { variables }));
}

/** Renders a template through `toRemix` and returns the element it mounted into. */
function mount(
	source: string,
	variables: Record<string, unknown> = {},
	options?: RemixOptions,
): HTMLElement {
	let host = document.createElement("div");
	document.body.appendChild(host);
	mounted = render(unwrap(toRemix(segments(source, variables), options)), { container: host });
	return host;
}

/** Props the test component received, recorded so a test can read the original values. */
let received: Record<string, unknown> | null = null;

/** Renders a status with no children, so its props declare none. */
function StatusBadge(handle: Handle<{ status: string }>) {
	return () => {
		received = { ...handle.props };
		return <span data-badge="">{handle.props.status}</span>;
	};
}

/** Records its props and renders its children inside a marked element. */
function MonitorCard(handle: Handle<{ monitor?: unknown; children?: RemixNode }>) {
	return () => {
		received = { ...handle.props };
		let monitor = handle.props.monitor as { name: string };
		return (
			<section data-card="">
				<h2>{monitor.name}</h2>
				{handle.props.children}
			</section>
		);
	};
}

describe("toRemix", () => {
	test("prints data as text, never as markup", () => {
		let host = mount("<p>{{ html }}</p>", { html: "<b>x</b>" });

		expect(host.querySelector("b")).toBeNull();
		expect(host.querySelector("p")!.textContent).toBe("<b>x</b>");
	});

	test("renders author markup as elements with their attributes", () => {
		let host = mount('<ul class="list"><li>One<li data-n=2>Two</ul>');

		let items = host.querySelectorAll("ul.list > li");
		expect(items).toHaveLength(2);
		expect(items[1]!.getAttribute("data-n")).toBe("2");
		expect(items[1]!.textContent).toBe("Two");
	});

	test("decodes escaped filter output once instead of escaping it again", () => {
		let host = mount("<p>{{ text | escape }}</p><p>Fish &amp; chips</p>", { text: "a < b & c" });

		let paragraphs = host.querySelectorAll("p");
		expect(paragraphs[0]!.textContent).toBe("a < b & c");
		expect(paragraphs[1]!.textContent).toBe("Fish & chips");
	});

	test("turns newline_to_br into line breaks around escaped lines", () => {
		let host = mount("<p>{{ text | newline_to_br }}</p>", { text: "<i>one</i>\ntwo" });

		let paragraph = host.querySelector("p")!;
		expect(paragraph.querySelectorAll("br")).toHaveLength(1);
		expect(paragraph.querySelector("i")).toBeNull();
		expect(paragraph.textContent).toBe("<i>one</i>\ntwo");
	});

	test("joins mixed attribute text and keeps a lone value's original type", () => {
		let host = mount('<a href="/m/{{ id }}" title={{ title }} hidden>x</a>', {
			id: 7,
			title: "Up",
		});

		let link = host.querySelector("a")!;
		expect(link.getAttribute("href")).toBe("/m/7");
		expect(link.getAttribute("title")).toBe("Up");
		expect(link.hidden).toBe(true);
	});

	test("renders a registered component with an object prop and its children", () => {
		received = null;
		let host = mount(
			"{% for m in monitors %}<monitor-card monitor={{ m }} compact><p>{{ m.latency }}ms</p></monitor-card>{% endfor %}",
			{ monitors: [{ name: "API", latency: 42 }] },
			{ components: { "monitor-card": { component: MonitorCard } } },
		);

		let card = host.querySelector("section[data-card]")!;
		expect(card.querySelector("h2")!.textContent).toBe("API");
		expect(card.querySelector("p")!.textContent).toBe("42ms");
		expect(received!.monitor).toEqual({ name: "API", latency: 42 });
		expect(received!.compact).toBe(true);
		expect(host.querySelector("monitor-card")).toBeNull();
	});

	test("closes a self-closing registered element and a self-closing custom element", () => {
		received = null;
		let host = mount(
			"<div><monitor-card monitor={{ m }} /><status-bar /><p>after</p></div>",
			{ m: { name: "API" } },
			{ components: { "monitor-card": { component: MonitorCard } } },
		);

		expect(received!.monitor).toEqual({ name: "API" });
		expect(host.querySelector("section[data-card] p")).toBeNull();
		expect(host.querySelector("status-bar")!.childNodes).toHaveLength(0);
		expect(host.querySelector("div > p")!.textContent).toBe("after");
	});

	test("leaves an unregistered custom element in place", () => {
		let host = mount("<status-bar data-id=1><span>child</span></status-bar>");

		let element = host.querySelector("status-bar")!;
		expect(element.getAttribute("data-id")).toBe("1");
		expect(element.querySelector("span")!.textContent).toBe("child");
	});

	test("keeps script contents as text when scripts are allowed, and drops comments and doctypes", () => {
		let host = mount(
			"<!doctype html><!-- note --><script>let a = 1 < 2;</script><p>x</p>",
			{},
			{ allowScripts: true },
		);

		expect(host.querySelector("script")!.textContent).toBe("let a = 1 < 2;");
		expect(host.innerHTML).not.toContain("note");
	});

	test("leaves out the scripts a template writes by default", () => {
		let host = mount("<script>window.ran = 1;</script><svg><script>x()</script></svg><p>x</p>");

		expect(host.querySelector("script")).toBeNull();
		expect(host.querySelector("p")!.textContent).toBe("x");
	});

	test("gives a plain element no event handlers, renderer props or raw HTML", () => {
		let host = mount(
			'<div innerHTML="<b>x</b>" onclick="steal()" ONLOAD=x mix="a" key=k srcdoc="<b>" data-ok="1">y</div>',
		);

		let div = host.querySelector("div")!;
		expect(div.querySelector("b")).toBeNull();
		expect(div.textContent).toBe("y");
		expect(div.getAttributeNames()).toEqual(["data-ok"]);
	});

	test("gives a plain element no innerHTML from a printed value", () => {
		let host = mount("<div innerHTML={{ html }}>y</div>", { html: "<b>x</b>" });

		expect(host.querySelector("b")).toBeNull();
		expect(host.querySelector("div")!.textContent).toBe("y");
	});

	test("drops attribute names a browser would refuse", () => {
		let host = mount('<p a<b="1" "q"=2 title="ok">x</p>');

		expect(host.querySelector("p")!.getAttributeNames()).toEqual(["title"]);
	});

	test("drops URLs that run script from links, sources and forms", () => {
		let host = mount(
			'<a href=" JaVa&#x09;script:alert(1)">a</a><a href="{{ url }}">b</a><img src="javascript:x"><form action="vbscript:x"><button formaction="javascript:x">c</button></form><a href="/ok">d</a>',
			{ url: "javascript:alert(1)" },
		);

		let links = host.querySelectorAll("a");
		expect(links[0]!.hasAttribute("href")).toBe(false);
		expect(links[1]!.hasAttribute("href")).toBe(false);
		expect(links[2]!.getAttribute("href")).toBe("/ok");
		expect(host.querySelector("img")!.hasAttribute("src")).toBe(false);
		expect(host.querySelector("form")!.hasAttribute("action")).toBe(false);
		expect(host.querySelector("button")!.hasAttribute("formaction")).toBe(false);
	});

	test("passes a registered component the attributes a plain element would lose", () => {
		received = null;
		mount(
			'<monitor-card monitor={{ m }} onselect="pick" innerhtml="raw"></monitor-card>',
			{ m: { name: "API" } },
			{ components: { "monitor-card": { component: MonitorCard } } },
		);

		expect(received!.onselect).toBe("pick");
		expect(received!.innerhtml).toBe("raw");
	});

	test("passes the original value of a lone attribute that prints as nothing", () => {
		received = null;
		mount(
			'<monitor-card monitor={{ m }} history={{ list }} note={{ missing }} label="{{ none }}"></monitor-card>',
			{ m: { name: "API" }, list: [], none: null },
			{ components: { "monitor-card": { component: MonitorCard } } },
		);

		expect(received!.history).toEqual([]);
		expect(received!.note).toBeUndefined();
		expect(received!.label).toBeNull();
	});

	test("skips a value that prints as nothing outside an attribute value", () => {
		let host = mount("<div {{ none }} class=a>{{ list }}x</div>", { none: null, list: [] });

		expect(host.querySelector("div.a")!.textContent).toBe("x");
	});

	test("registers a component whose props declare no children", () => {
		received = null;
		let host = mount(
			'<status-badge status="up"></status-badge>',
			{},
			{
				components: { "status-badge": { component: StatusBadge } },
			},
		);

		expect(host.querySelector("span[data-badge]")!.textContent).toBe("up");
		expect(received!.status).toBe("up");
	});

	test("refuses a value printed where an attribute name goes", () => {
		let result = toRemix(segments("<div {{ attrs }}>x</div>", { attrs: 'onclick="steal()"' }));

		expect(isFailure(result)).toBe(true);
		if (!isFailure(result)) return;
		expect(result.error.code).toBe("value-in-tag");
		expect(result.error.details).toEqual({ text: 'onclick="steal()"' });
		expect(result.error.message).toContain("inside a tag");
	});

	test("accepts a value labeled markup in an attribute position", () => {
		let host = mount("<div {{ attrs | raw }}>x</div>", { attrs: 'data-block="1"' });

		expect(host.querySelector("div")!.getAttribute("data-block")).toBe("1");
	});

	test("passes the schema's output to the component, coercing literal text", () => {
		received = null;
		let attributes = s.object({
			monitor: s.object({ name: s.string() }),
			size: coerce.number(),
		});
		mount(
			'<monitor-card monitor={{ m }} size="3"></monitor-card>',
			{ m: { name: "API" } },
			{ components: { "monitor-card": { component: MonitorCard, attributes } } },
		);

		expect(received!.size).toBe(3);
		expect(received!.monitor).toEqual({ name: "API" });
	});

	test("fails naming the element and the issues when the schema rejects its attributes", () => {
		let attributes = s.object({ monitor: s.object({ name: s.string() }) });
		let result = toRemix(segments('<div><monitor-card monitor="API"></monitor-card></div>'), {
			components: { "monitor-card": { component: MonitorCard, attributes } },
		});

		expect(isFailure(result)).toBe(true);
		if (!isFailure(result)) return;
		expect(result.error).toBeInstanceOf(LiquidRenderError);
		expect(result.error.message).toBe(
			"Invalid attributes for <monitor-card>: monitor: Expected object",
		);
		expect(result.error.issues).toHaveLength(1);
		expect(result.error.code).toBe("invalid-attributes");
		expect(result.error.details).toEqual({ element: "monitor-card" });
	});

	test("fails on an element still open at the end when its schema rejects it", () => {
		let attributes = s.object({ monitor: s.object({ name: s.string() }) });
		let result = toRemix(segments("<monitor-card>"), {
			components: { "monitor-card": { component: MonitorCard, attributes } },
		});

		expect(isFailure(result)).toBe(true);
	});

	test("fails when an attribute schema answers asynchronously", () => {
		let attributes: StandardSchemaV1 = {
			"~standard": {
				version: 1,
				vendor: "test",
				validate: async (value) => ({ value }),
			},
		};
		let result = toRemix(segments("<monitor-card></monitor-card>"), {
			components: { "monitor-card": { component: MonitorCard, attributes } },
		});

		expect(isFailure(result)).toBe(true);
		if (isFailure(result)) expect(result.error.message).toContain("asynchronous");
	});
});
