/**
 * Live preview for `Curriculum`: a typography book's three parts side by side under its
 * totals, with a free sample chapter, a preview, and lessons that open onto their
 * subtopics; on a phone the parts stack.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Link } from "@sdxc/ui";
import {
	CheckList,
	CheckRow,
	Curriculum,
	LandingHeader,
	LandingSection,
	StatStrip,
} from "@sdxc/ui/landing";

/** The source the page shows, matching the markup below. */
const CODE = `<Curriculum>
	<StatStrip>
		<StatStrip.Item>
			<StatStrip.Figure>12</StatStrip.Figure>
			<StatStrip.Label>Chapters</StatStrip.Label>
		</StatStrip.Item>
		<StatStrip.Item>
			<StatStrip.Figure>286</StatStrip.Figure>
			<StatStrip.Label>Pages</StatStrip.Label>
		</StatStrip.Item>
		<StatStrip.Item>
			<StatStrip.Figure>18</StatStrip.Figure>
			<StatStrip.Label>Videos</StatStrip.Label>
		</StatStrip.Item>
		<StatStrip.Item>
			<StatStrip.Figure>4.5</StatStrip.Figure>
			<StatStrip.Label>Hours of video</StatStrip.Label>
		</StatStrip.Item>
	</StatStrip>
	<Curriculum.Parts>
		<Curriculum.Part>
			<Curriculum.PartHeader>
				<Curriculum.PartTitle>Foundations</Curriculum.PartTitle>
				<Curriculum.PartMeta>4 chapters · 86 pages</Curriculum.PartMeta>
			</Curriculum.PartHeader>
			<Curriculum.Lessons>
				<Curriculum.Lesson expandable>
					<Curriculum.Row>
						<Curriculum.Number>01</Curriculum.Number>
						<Curriculum.Title>
							Why type is code<Curriculum.Badge>Free</Curriculum.Badge>
						</Curriculum.Title>
						<Curriculum.Meta>18 pages</Curriculum.Meta>
					</Curriculum.Row>
					<Curriculum.Body>
						<CheckList>
							<CheckRow>Glyphs, fonts and the files that carry them</CheckRow>
							<CheckRow>What a browser does between bytes and pixels</CheckRow>
						</CheckList>
						<Link href="/sample.pdf">Read the chapter</Link>
					</Curriculum.Body>
				</Curriculum.Lesson>
				<Curriculum.Lesson>
					<Curriculum.Row>
						<Curriculum.Number>02</Curriculum.Number>
						<Curriculum.Title>The measure</Curriculum.Title>
						<Curriculum.Meta>22 pages</Curriculum.Meta>
					</Curriculum.Row>
				</Curriculum.Lesson>
				…
			</Curriculum.Lessons>
		</Curriculum.Part>
		…
	</Curriculum.Parts>
</Curriculum>

<Curriculum layout="stack">…</Curriculum>`;

/** One lesson's shape in the preview's data. */
interface Lesson {
	number: string;
	title: string;
	meta: string;
	badge?: string;
	topics?: readonly string[];
}

/** One part's shape in the preview's data. */
interface Part {
	title: string;
	meta: string;
	lessons: readonly Lesson[];
}

/** The book's contents. */
const PARTS: readonly Part[] = [
	{
		title: "Foundations",
		meta: "4 chapters · 86 pages",
		lessons: [
			{
				number: "01",
				title: "Why type is code",
				meta: "18 pages",
				badge: "Free",
				topics: [
					"Glyphs, fonts and the files that carry them",
					"What a browser does between bytes and pixels",
				],
			},
			{
				number: "02",
				title: "The measure",
				meta: "22 pages",
				topics: ["Characters per line", "When a column is too wide"],
			},
			{ number: "03", title: "Vertical rhythm and the baseline grid", meta: "24 pages" },
			{ number: "04", title: "Pairing", meta: "22 pages" },
		],
	},
	{
		title: "Systems",
		meta: "4 chapters · 104 pages",
		lessons: [
			{
				number: "05",
				title: "Modular scales that survive a redesign",
				meta: "28 pages",
				badge: "Preview",
				topics: ["Ratios and steps", "Fluid sizes with clamp()"],
			},
			{ number: "06", title: "Tokens", meta: "24 pages" },
			{ number: "07", title: "Spacing", meta: "26 pages" },
			{ number: "08", title: "Dark mode", meta: "26 pages" },
		],
	},
	{
		title: "Shipping",
		meta: "4 chapters · 96 pages",
		lessons: [
			{
				number: "09",
				title: "Variable fonts",
				meta: "26 pages",
				topics: ["Axes and instances", "Subsetting for the web"],
			},
			{ number: "10", title: "Loading without layout shift", meta: "22 pages" },
			{ number: "11", title: "Accessibility", meta: "24 pages" },
			{ number: "12", title: "Auditing a live site", meta: "24 pages" },
		],
	},
];

/** Props for {@link Contents}. */
interface ContentsProps {
	layout: Curriculum.Layout;
}

/**
 * The curriculum in one arrangement: totals above, then every part and lesson from {@link PARTS}.
 *
 * @param handle Runtime handle carrying the arrangement.
 * @returns The render function producing the curriculum.
 */
function Contents(handle: Handle<ContentsProps>) {
	return () => (
		<Curriculum layout={handle.props.layout}>
			<StatStrip>
				<StatStrip.Item>
					<StatStrip.Figure>12</StatStrip.Figure>
					<StatStrip.Label>Chapters</StatStrip.Label>
				</StatStrip.Item>
				<StatStrip.Item>
					<StatStrip.Figure>286</StatStrip.Figure>
					<StatStrip.Label>Pages</StatStrip.Label>
				</StatStrip.Item>
				<StatStrip.Item>
					<StatStrip.Figure>18</StatStrip.Figure>
					<StatStrip.Label>Videos</StatStrip.Label>
				</StatStrip.Item>
				<StatStrip.Item>
					<StatStrip.Figure>4.5</StatStrip.Figure>
					<StatStrip.Label>Hours of video</StatStrip.Label>
				</StatStrip.Item>
			</StatStrip>
			<Curriculum.Parts>
				{PARTS.map((part) => (
					<Curriculum.Part key={part.title}>
						<Curriculum.PartHeader>
							<Curriculum.PartTitle>{part.title}</Curriculum.PartTitle>
							<Curriculum.PartMeta>{part.meta}</Curriculum.PartMeta>
						</Curriculum.PartHeader>
						<Curriculum.Lessons>
							{part.lessons.map((lesson) => (
								<Curriculum.Lesson key={lesson.number} expandable={lesson.topics !== undefined}>
									<Curriculum.Row>
										<Curriculum.Number>{lesson.number}</Curriculum.Number>
										<Curriculum.Title>
											{lesson.title}
											{lesson.badge ? <Curriculum.Badge>{lesson.badge}</Curriculum.Badge> : null}
										</Curriculum.Title>
										<Curriculum.Meta>{lesson.meta}</Curriculum.Meta>
									</Curriculum.Row>
									{lesson.topics ? (
										<Curriculum.Body>
											<CheckList>
												{lesson.topics.map((topic) => (
													<CheckRow key={topic}>{topic}</CheckRow>
												))}
											</CheckList>
											{lesson.badge ? (
												<p>
													<Link href="/examples/sample">Read the chapter</Link>
												</p>
											) : null}
										</Curriculum.Body>
									) : null}
								</Curriculum.Lesson>
							))}
						</Curriculum.Lessons>
					</Curriculum.Part>
				))}
			</Curriculum.Parts>
		</Curriculum>
	);
}

/** What the preview registry reads: the source to show, and the two arrangements to draw. */
export default {
	code: CODE,
	viewports: true,
	render: () => (
		<>
			<LandingSection>
				<LandingHeader>
					<LandingHeader.Eyebrow>What's inside</LandingHeader.Eyebrow>
					<LandingHeader.Title>
						Twelve chapters from the glyph to the shipped page
					</LandingHeader.Title>
					<LandingHeader.Description>
						Three parts, read in order or dipped into.
					</LandingHeader.Description>
				</LandingHeader>
				<Contents layout="columns" />
			</LandingSection>
			<LandingSection tone="tinted">
				<LandingHeader>
					<LandingHeader.Eyebrow>Stacked</LandingHeader.Eyebrow>
					<LandingHeader.Title>The same course, one part under the other</LandingHeader.Title>
				</LandingHeader>
				<Contents layout="stack" />
			</LandingSection>
		</>
	),
};
