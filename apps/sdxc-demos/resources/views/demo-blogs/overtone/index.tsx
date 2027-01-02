/**
 * Overtone, an invented personal blog by an audio developer about sound in the browser, laid
 * out like a desktop app: a sidebar of sections, a list of posts and the post beside it. Its
 * posts are the Markdown files in `posts/`, named by their slug.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DemoBlogSite } from "~/resources/views/demo-blogs";

import { OvertoneAbout } from "~/resources/views/demo-blogs/overtone/about";
import { DETAIL_FRAME, SPLIT_COOKIE } from "~/resources/views/demo-blogs/overtone/frame";
import { OvertonePage } from "~/resources/views/demo-blogs/overtone/pages";

/** Every post's source, keyed by its path relative to this file. */
const POST_MODULES = import.meta.glob<string>("./posts/*.md", {
	query: "?raw",
	import: "default",
});

/** A signal violet at hue 290, saturated enough to carry a selected row as a solid pill. */
const BRAND = [
	"oklch(0.977 0.013 290)",
	"oklch(0.945 0.03 290)",
	"oklch(0.89 0.062 290)",
	"oklch(0.81 0.105 290)",
	"oklch(0.7 0.155 290)",
	"oklch(0.6 0.19 290)",
	"oklch(0.52 0.2 290)",
	"oklch(0.45 0.18 290)",
	"oklch(0.38 0.15 290)",
	"oklch(0.3 0.11 290)",
	"oklch(0.22 0.07 290)",
] as const;

/** Graphite neutrals leaning faintly violet, so the chrome reads as one material with the brand. */
const NEUTRAL = [
	"oklch(0.985 0.002 285)",
	"oklch(0.965 0.004 285)",
	"oklch(0.92 0.006 285)",
	"oklch(0.85 0.008 285)",
	"oklch(0.72 0.01 285)",
	"oklch(0.58 0.012 285)",
	"oklch(0.48 0.012 285)",
	"oklch(0.38 0.012 285)",
	"oklch(0.28 0.01 285)",
	"oklch(0.2 0.008 285)",
	"oklch(0.145 0.006 285)",
] as const;

/** The platform's own interface face, so the blog's chrome reads like a native app's. */
const SYSTEM_SANS =
	"system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI Variable Text', 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif";

/** The Overtone mark: an app icon holding a fundamental and its first overtone. */
function mark() {
	return (
		<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
			<rect x="1" y="1" width="22" height="22" rx="6" fill="var(--ui-color-brand-600)" />
			<path
				d="M4.5 12c1.25-4.5 2.5-4.5 3.75 0s2.5 4.5 3.75 0 2.5-4.5 3.75 0 2.5 4.5 3.75 0"
				fill="none"
				stroke="white"
				stroke-width="1.75"
				stroke-linecap="round"
			/>
			<path
				d="M4.5 12c2.5-6 5-6 7.5 0s5 6 7.5 0"
				fill="none"
				stroke="white"
				stroke-opacity="0.45"
				stroke-width="1.25"
				stroke-linecap="round"
			/>
		</svg>
	);
}

/**
 * The blog: five kinds labelled as the app's sections, an audio tag vocabulary and an author
 * who links out to two profiles. The kinds' order is the order the sidebar lists them.
 */
const OVERTONE: DemoBlogSite = {
	name: "Overtone",
	kind: "Personal blog",
	tagline: "Sound in the browser, by Noor Halvorsen.",
	artDirection: "A desktop app shell, graphite chrome and a signal violet",
	description:
		"Writing, guides, notes, bookmarks and a glossary about Web Audio, AudioWorklet and latency, by an invented audio developer.",
	mark,
	theme: {
		brand: BRAND,
		neutral: NEUTRAL,
		tokens: {
			"--ui-font-sans": SYSTEM_SANS,
			"--demo-blog-heading-font": SYSTEM_SANS,
			"--demo-blog-heading-weight": "650",
			"--demo-blog-reading-font": SYSTEM_SANS,
			"--ui-radius-md": "0.375rem",
			"--ui-radius-lg": "0.5rem",
		},
	},
	author: {
		name: "Noor Halvorsen",
		role: "Audio developer in Bergen",
		initials: "NH",
		bio: "I build instruments and audio tools that run in a browser tab, and spend most of my time making sure they never click. Overtone is where I write down what the audio thread taught me.",
		links: [
			{ label: "Mastodon", href: "https://mastodon.example/@noor" },
			{ label: "GitHub", href: "https://code.example/noor" },
		],
	},
	kinds: {
		articles: {
			label: "Writing",
			singular: "Essay",
			description: "Long-form essays on how sound works in a browser and why it breaks.",
		},
		tutorials: {
			label: "Guides",
			singular: "Guide",
			description: "Step-by-step builds to follow in a tab, some of them in parts.",
		},
		notes: {
			label: "Notes",
			singular: "Note",
			description: "Short things the audio thread taught me this week.",
			layout: "note",
		},
		links: {
			label: "Bookmarks",
			singular: "Bookmark",
			description: "Specs, guides and books elsewhere, each with why I keep it.",
			layout: "bookmark",
		},
		glossary: {
			label: "Glossary",
			singular: "Term",
			description: "The words audio programming leans on, defined once and linked everywhere.",
			layout: "term",
		},
	},
	tags: {
		"web-audio": "The Web Audio API: contexts, nodes, params and the graph between them.",
		audioworklet: "Your own code on the rendering thread, and what it must never do there.",
		latency: "The milliseconds between an action and the sound it makes.",
		dsp: "The maths of samples: levels, filters and sample rates.",
		synthesis: "Making sound from oscillators, envelopes and filters.",
		midi: "Controllers, keyboards and the Web MIDI API.",
		wasm: "Compiled DSP in WebAssembly, inside the audio thread's budget.",
	},
	posts: Object.fromEntries(
		Object.entries(POST_MODULES).map(([key, load]) => [key.slice("./posts/".length, -3), load]),
	),
	about: () => <OvertoneAbout />,
	pageSize: 12,
	render: (view, context) => <OvertonePage view={view} context={context} />,
	frames: [DETAIL_FRAME],
	cookies: [SPLIT_COOKIE],
};

export default OVERTONE;
