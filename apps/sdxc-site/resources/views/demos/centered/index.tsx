/**
 * The course demo at `/showcase/centered/demo`: a landing for Centered, an invented wheel-throwing
 * video course, centred on its curriculum and led by a lesson playing in a dark screening
 * stage set into a bright, friendly page of cobalt glaze and soft white.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { when } from "@sdxc/u/state";

import type { DemoLanding } from "~/resources/views/demos";

import DemoMiniature from "~/resources/components/demo-miniature";
import DemoTheme from "~/resources/components/demo-theme";
import { CourseCertificate } from "~/resources/views/demos/centered/certificate";
import { CourseFooter, CourseHeader } from "~/resources/views/demos/centered/chrome";
import { CourseClosing } from "~/resources/views/demos/centered/closing";
import { CourseCurriculum } from "~/resources/views/demos/centered/curriculum";
import { CourseFaq } from "~/resources/views/demos/centered/faq";
import { CourseHero } from "~/resources/views/demos/centered/hero";
import { CourseInstructor } from "~/resources/views/demos/centered/instructor";
import { CoursePath } from "~/resources/views/demos/centered/path";
import { CoursePricing } from "~/resources/views/demos/centered/pricing";
import { CourseRefunds } from "~/resources/views/demos/centered/refunds";
import { CENTERED_THEME } from "~/resources/views/demos/centered/theme";
import CenteredThumbnail from "~/resources/views/demos/centered/thumbnail";
import { CourseWork } from "~/resources/views/demos/centered/work";

/** What `/showcase/centered/demo` serves: Centered's head metadata and its whole page. */
export default {
	title: "Centered — Wheel-throwing, from a lump of clay to a lidded jar",
	kind: "Course landing",
	tagline: "A wheel-throwing video course.",
	artDirection: "Bright page, dark screening room, cobalt glaze.",
	description:
		"Centered is a video course in wheel-throwing pottery: 24 lessons in six modules with chapters and transcripts, self-paced or with a cohort, ending in a lidded jar.",
	thumbnail: () => (
		<DemoMiniature {...CENTERED_THEME}>
			<CenteredThumbnail />
		</DemoMiniature>
	),
	render: () => (
		<DemoTheme {...CENTERED_THEME}>
			<CourseHeader />
			<main mix={[when("& [id]", raw({ scrollMarginBlockStart: "5rem" }))]}>
				<CourseHero />
				<CourseCurriculum />
				<CoursePath />
				<CourseInstructor />
				<CourseWork />
				<CoursePricing />
				<CourseCertificate />
				<CourseRefunds />
				<CourseFaq />
				<CourseClosing />
			</main>
			<CourseFooter />
		</DemoTheme>
	),
} satisfies DemoLanding;
