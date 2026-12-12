/**
 * Live preview for `CodeEditor`: a labelled HTML template in a form, with a button that sends
 * the editor to a line. Once the page hydrates the text highlights, the gutter numbers each
 * line and Tab indents.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { vstack } from "@sdxc/u/layout";
import { is } from "@sdxc/u/size";
import { Button } from "@sdxc/ui";
import { CODE_EDITOR_GO_TO_LINE, CodeEditor } from "@sdxc/ui/app/code-editor";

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

/** The source the page shows, matching the markup below. */
const CODE = `<form>
	<span id="template-label">Template</span>
	<CodeEditor id="template" aria-labelledby="template-label" name="body" language="html" defaultValue={page.body} indent="tab" rows={8} />
	<Button type="button" commandfor="template" command={CODE_EDITOR_GO_TO_LINE} value="4:2">
		Go to the tag loop
	</Button>
</form>`;

/** What the preview registry reads: the source to show, and the form to draw. */
export default {
	code: CODE,
	render: () => (
		<form mix={[vstack({ gap: 3, align: "start" }), is("full")]}>
			<span id="preview-code-editor-label">Template</span>
			<div mix={[is("full")]}>
				<CodeEditor
					id="preview-code-editor"
					aria-labelledby="preview-code-editor-label"
					name="body"
					language="html"
					defaultValue={TEMPLATE}
					indent="tab"
					rows={8}
				/>
			</div>
			<Button
				type="button"
				commandfor="preview-code-editor"
				command={CODE_EDITOR_GO_TO_LINE}
				value="4:2"
			>
				Go to the tag loop
			</Button>
		</form>
	),
};
