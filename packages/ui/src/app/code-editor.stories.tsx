/**
 * An HTML template in a form, highlighted and numbered, with a button that sends the editor to a
 * line.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { vstack } from "@sdxc/u/layout";
import { is } from "@sdxc/u/size";

import { Button } from "../components/button.js";

import { CodeEditor } from "./code-editor.js";
import { CODE_EDITOR_GO_TO_LINE } from "./mixins/code-editor.js";

/** The template the editor opens with. */
const TEMPLATE = `<article class="post">
	<h1>{{ post.title }}</h1>
	<p class="meta">{{ post.date | date: "%B %-d, %Y" }}</p>
	{% for tag in post.tags %}
		<a href="/tags/{{ tag }}">#{{ tag }}</a>
	{% endfor %}
	{{ post.body }}
</article>
`;

export default {
	htmlTemplate: () => (
		<form mix={[vstack({ gap: 3, align: "start" }), is("full")]}>
			<span id="code-editor-label">Template</span>
			<div mix={[is("full")]}>
				<CodeEditor
					id="code-editor"
					aria-labelledby="code-editor-label"
					name="body"
					language="html"
					defaultValue={TEMPLATE}
					indent="tab"
					rows={8}
				/>
			</div>
			<Button type="button" commandfor="code-editor" command={CODE_EDITOR_GO_TO_LINE} value="4:2">
				Go to the tag loop
			</Button>
		</form>
	),
} satisfies Stories;
