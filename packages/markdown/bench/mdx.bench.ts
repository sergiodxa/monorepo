/**
 * Component-rich content two ways: MDX with React components, and this package's
 * registered tags drawn by `toHTML` tag renderers or by Remix components. Compiling,
 * rendering and both together are measured apart, since MDX usually compiles ahead of time.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { RunOptions } from "@mdx-js/mdx";
import type { FunctionComponent, ReactNode } from "react";

import { compile, evaluate, run } from "@mdx-js/mdx";
import { renderToString as renderRemix } from "@remix-run/component/server";
import * as s from "@remix-run/data-schema";
import { unwrap } from "@sdxc/result";
import { createElement } from "react";
import { renderToString as renderReact } from "react-dom/server";
import * as runtime from "react/jsx-runtime";
import remarkGfm from "remark-gfm";
import { bench, describe } from "vitest";

import type { HTMLOptions } from "../src/html/index.js";

import { toHTML } from "../src/html/index.js";
import { Markdown } from "../src/index.js";
import { toRemix } from "../src/remix/index.js";

import { Badge, Callout } from "./components.js";
import { COMPONENT_DOCUMENTS } from "./documents.js";

/** How long each case runs; MDX's compiler needs the time to settle. */
const BENCH_TIME_MS = 1_000;

/** The tags the documents use, registered with the schemas their attributes follow. */
const OPTIONS = {
	tags: {
		callout: { attributes: s.object({ type: s.string() }) },
		badge: { content: "inline", attributes: s.object({ tone: s.string() }) },
	},
} satisfies Markdown.Options;

/**
 * @param value - An attribute value the tag's schema declared a string
 * @returns The string, or nothing for any other value
 */
function text(value: Markdown.AttributeValue | undefined): string {
	return typeof value === "string" ? value : "";
}

/** The same two components as `toHTML` tag renderers. */
const HTML_OPTIONS: HTMLOptions = {
	tags: {
		callout: (tag) => `<aside class="callout ${text(tag.attributes.type)}">${tag.children}</aside>`,
		badge: (tag) => `<span class="badge ${text(tag.attributes.tone)}">${tag.children}</span>`,
	},
};

const REMIX_COMPONENTS = { callout: Callout, badge: Badge };

/** MDX reads GFM through remark-gfm, the plugin every MDX site that uses tables adds. */
const MDX_OPTIONS = { remarkPlugins: [remarkGfm] };

/**
 * The run options MDX needs to turn compiled code into a React component. React's
 * runtime types and MDX's own describe the same functions differently, so one cast
 * reconciles them.
 */
const MDX_RUNTIME = { ...runtime, baseUrl: import.meta.url } as RunOptions;

/** The component MDX compiles a document into. */
type MDXContent = Awaited<ReturnType<typeof run>>["default"];

/** The same two components for React, as MDX receives them. */
const REACT_COMPONENTS = {
	Callout: (props: { type: string; children?: ReactNode }) =>
		createElement("aside", { className: `callout ${props.type}` }, props.children),
	Badge: (props: { tone: string; children?: ReactNode }) =>
		createElement("span", { className: `badge ${props.tone}` }, props.children),
};

/**
 * `@types/mdx` types components through a global JSX namespace React 19 no longer
 * declares, so the compiled content is read as the React function component it is.
 *
 * @param content - The component MDX compiled the document into
 * @returns The document as HTML, with the React components drawn
 */
function renderMDX(content: MDXContent): string {
	let component = content as unknown as FunctionComponent<{
		components: typeof REACT_COMPONENTS;
	}>;
	return renderReact(createElement(component, { components: REACT_COMPONENTS }));
}

for (let { name, markdown, mdx } of COMPONENT_DOCUMENTS) {
	let options = { time: BENCH_TIME_MS };
	let document = unwrap(Markdown.parse(markdown, OPTIONS)).document;
	let compiled = String(await compile(mdx, { ...MDX_OPTIONS, outputFormat: "function-body" }));
	let content = (await run(compiled, MDX_RUNTIME)).default;

	describe(`${name} with components: compile or parse`, () => {
		bench(
			"@sdxc/markdown (registered tags)",
			() => void Markdown.parse(markdown, OPTIONS),
			options,
		);
		bench("MDX (compile)", async () => void (await compile(mdx, MDX_OPTIONS)), options);
	});

	describe(`${name} with components: render an already compiled document`, () => {
		bench("@sdxc/markdown (toHTML)", () => void toHTML(document, HTML_OPTIONS), options);
		bench(
			"@sdxc/markdown (Remix components)",
			async () => void (await renderRemix(toRemix(document, { components: REMIX_COMPONENTS }))),
			options,
		);
		bench("MDX (React render of a component already run)", () => void renderMDX(content), options);
		bench(
			"MDX (run + React)",
			async () => void renderMDX((await run(compiled, MDX_RUNTIME)).default),
			options,
		);
	});

	describe(`${name} with components: source to HTML`, () => {
		bench(
			"@sdxc/markdown (toHTML)",
			() => void toHTML(unwrap(Markdown.parse(markdown, OPTIONS)).document, HTML_OPTIONS),
			options,
		);
		bench(
			"@sdxc/markdown (Remix components)",
			async () => {
				let parsed = unwrap(Markdown.parse(markdown, OPTIONS)).document;
				await renderRemix(toRemix(parsed, { components: REMIX_COMPONENTS }));
			},
			options,
		);
		bench(
			"MDX (evaluate + React)",
			async () => void renderMDX((await evaluate(mdx, { ...MDX_OPTIONS, ...MDX_RUNTIME })).default),
			options,
		);
	});
}
