/**
 * The three heading sizes, an outline whose levels come from nested scopes, and a title long
 * enough to wrap.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { vstack } from "@sdxc/u/layout";
import { maxIs, pis } from "@sdxc/u/size";

import { HeadingScope } from "./heading-scope.js";
import { Heading } from "./heading.js";
import { Text } from "./text.js";

export default {
	sizes: () => (
		<div mix={vstack({ gap: 6, align: "stretch" })}>
			<Heading size="display">Know before your customers do</Heading>
			<Heading size="chapter">Tell customers before they ask</Heading>
			<Heading>Billing settings</Heading>
		</div>
	),
	outline: () => (
		<HeadingScope mix={[vstack({ gap: 2, align: "stretch" }), maxIs("26rem")]}>
			<Heading>Deploying to the edge</Heading>
			<Text>Rendered as &lt;h1&gt;: no scope wraps this one.</Text>
			<HeadingScope mix={[vstack({ gap: 2, align: "stretch" }), pis(4)]}>
				<Heading>Choosing a region</Heading>
				<Text>Rendered as &lt;h2&gt;: one level past the scope above.</Text>
				<HeadingScope mix={[vstack({ gap: 2, align: "stretch" }), pis(4)]}>
					<Heading>Latency budgets</Heading>
					<Text>Rendered as &lt;h3&gt;.</Text>
					<Heading level={6}>A fine-print aside</Heading>
					<Text>Rendered as &lt;h6&gt;: an explicit level always wins.</Text>
				</HeadingScope>
			</HeadingScope>
		</HeadingScope>
	),
	longTitle: () => (
		<Heading size="chapter" mix={maxIs("32rem")}>
			What we learned moving four hundred monitors to a new region without missing a single check
		</Heading>
	),
} satisfies Stories;
