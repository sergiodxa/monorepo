/**
 * A product tour that shows one slide at a time with dots and a count, and a strip of photos where
 * the next ones peek in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { hstack, justify, vstack } from "@sdxc/u/layout";
import { bs, fit, is, m, maxIs } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

import { storyPhoto } from "../test/story-page.js";

import { Carousel, CarouselSync } from "./carousel.js";

/** One screen of the tour: its picture's color, its heading and the line under it. */
const SLIDES = [
	{ id: "inbox", title: "Shared inbox", caption: "Every reply in one thread", hue: 239 },
	{ id: "macros", title: "Macros", caption: "Answer the top twenty in a keystroke", hue: 189 },
	{ id: "sla", title: "SLA timers", caption: "See what is about to breach", hue: 142 },
	{ id: "reports", title: "Reports", caption: "Volume, first response, backlog", hue: 25 },
	{ id: "handoff", title: "Handoff", caption: "Move a case without losing context", hue: 330 },
];

export default {
	productTour: () => (
		<Carousel
			aria-label="Product tour"
			mix={maxIs("32rem")}
			style={{ "--ui-carousel-slide-size": "100%", "--ui-carousel-gap": "0px" }}
		>
			<Carousel.Viewport id="tour">
				<Carousel.Track>
					{SLIDES.map((slide) => (
						<Carousel.Slide key={slide.id} aria-label={slide.title}>
							<figure mix={[vstack({ gap: 2, align: "stretch" }), m(0)]}>
								<img
									src={storyPhoto(slide.hue)}
									alt={`${slide.title} screenshot`}
									mix={[is("100%"), bs("14rem"), fit("cover"), rounded("lg")]}
								/>
								<figcaption mix={vstack({ gap: 0, align: "start" })}>
									<span mix={[text("sm"), weight("medium")]}>{slide.title}</span>
									<span mix={[text("xs"), fg("neutral")]}>{slide.caption}</span>
								</figcaption>
							</figure>
						</Carousel.Slide>
					))}
				</Carousel.Track>
			</Carousel.Viewport>
			<Carousel.Controls mix={justify("between")}>
				<Carousel.Previous commandfor="tour" aria-label="Previous slide" />
				<div mix={hstack({ gap: 4, align: "center" })}>
					<Carousel.Dots
						commandfor="tour"
						count={SLIDES.length}
						label={(index) => `Go to ${SLIDES[index]?.title}`}
					/>
					<Carousel.Count viewport="tour" total={SLIDES.length} mix={[text("xs"), fg("neutral")]} />
				</div>
				<Carousel.Next commandfor="tour" aria-label="Next slide" />
			</Carousel.Controls>
			<CarouselSync />
		</Carousel>
	),
	photoStrip: () => (
		<Carousel aria-label="Photos of the cabin" style={{ "--ui-carousel-slide-size": "16rem" }}>
			<Carousel.Viewport id="photos">
				<Carousel.Track>
					{Array.from({ length: 8 }, (_, index) => (
						<Carousel.Slide key={index} aria-label={`Photo ${index + 1} of 8`}>
							<img
								src={storyPhoto(200 + index * 20)}
								alt=""
								mix={[is("100%"), bs("11rem"), fit("cover"), rounded("lg")]}
							/>
						</Carousel.Slide>
					))}
				</Carousel.Track>
			</Carousel.Viewport>
			<Carousel.Controls>
				<Carousel.Previous commandfor="photos" aria-label="Previous photo" />
				<Carousel.Next commandfor="photos" aria-label="Next photo" />
			</Carousel.Controls>
			<CarouselSync />
		</Carousel>
	),
} satisfies Stories;
