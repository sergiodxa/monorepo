/**
 * The languages the CMS editor offers a code block, named the way a post's fences name them,
 * so a picked language writes the fence the published page highlights and titles the same way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Each language's fence name and the name the picker shows, most written first. */
export const CODE_LANGUAGES: readonly { value: string; label: string }[] = [
	{ value: "ts", label: "TypeScript" },
	{ value: "tsx", label: "TSX" },
	{ value: "js", label: "JavaScript" },
	{ value: "jsx", label: "JSX" },
	{ value: "sh", label: "Shell" },
	{ value: "json", label: "JSON" },
	{ value: "css", label: "CSS" },
	{ value: "html", label: "HTML" },
	{ value: "md", label: "Markdown" },
	{ value: "yaml", label: "YAML" },
	{ value: "sql", label: "SQL" },
	{ value: "graphql", label: "GraphQL" },
	{ value: "http", label: "HTTP" },
	{ value: "diff", label: "Diff" },
	{ value: "python", label: "Python" },
	{ value: "ruby", label: "Ruby" },
	{ value: "mermaid", label: "Mermaid diagram" },
];
