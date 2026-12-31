/**
 * What a book holds: three parts side by side under its totals, and the same parts stacked with
 * one lesson open on its topics.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { HeadingScope } from "../components/heading-scope.js";
import { Link } from "../components/link.js";
import { StoryPage } from "../test/story-page.js";

import { CheckList, CheckRow } from "./check-row.js";
import { Curriculum } from "./curriculum.js";
import { LandingHeader } from "./landing-header.js";
import { LandingSection } from "./landing-section.js";
import { StatStrip } from "./stat-strip.js";

/** One lesson's shape in the contents. */
interface Lesson {
	number: string;
	title: string;
	meta: string;
	badge?: string;
	topics?: readonly string[];
}

/** One part's shape in the contents. */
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
	/** The number of the lesson that starts open. */
	open?: string;
}

/** The totals, then every part and lesson from {@link PARTS}. */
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
								<Curriculum.Lesson
									key={lesson.number}
									expandable={lesson.topics !== undefined}
									open={lesson.number === handle.props.open}
								>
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
													<Link href="/sample">Read the chapter</Link>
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

export default {
	columns: () => (
		<StoryPage>
			<HeadingScope>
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
			</HeadingScope>
		</StoryPage>
	),
	stackedWithOneOpen: () => (
		<StoryPage>
			<HeadingScope>
				<LandingSection>
					<LandingHeader>
						<LandingHeader.Eyebrow>Course outline</LandingHeader.Eyebrow>
						<LandingHeader.Title>Three parts, read from the top</LandingHeader.Title>
					</LandingHeader>
					<Contents layout="stack" open="01" />
				</LandingSection>
			</HeadingScope>
		</StoryPage>
	),
} satisfies Stories;
