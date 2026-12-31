/**
 * Steps in order: three numbered ones side by side, and an incident told down a timeline, with
 * and without a picture beside each step.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { storyPhoto } from "../test/story-page.js";

import { StepList } from "./step-list.js";

/** A day's walk, with the color of each stop's picture. */
const WALK = [
	{ time: "08:00", title: "Leave the hut", body: "Coffee, then north along the ridge.", hue: 30 },
	{ time: "11:30", title: "The lake", body: "Cold water and an hour of shade.", hue: 200 },
	{ time: "16:00", title: "Down to the valley", body: "The bus back leaves at five.", hue: 130 },
] as const;

export default {
	numbered: () => (
		<StepList>
			<StepList.Item>
				<StepList.Title>Add a monitor</StepList.Title>
				<StepList.Body>Paste the URL you want watched.</StepList.Body>
			</StepList.Item>
			<StepList.Item>
				<StepList.Title>Pick who gets paged</StepList.Title>
				<StepList.Body>Route alerts to a person or a rotation.</StepList.Body>
			</StepList.Item>
			<StepList.Item>
				<StepList.Title>Share the status page</StepList.Title>
				<StepList.Body>Customers subscribe to updates.</StepList.Body>
			</StepList.Item>
		</StepList>
	),
	timeline: () => (
		<StepList variant="timeline">
			<StepList.Item>
				<StepList.Meta>14:02 UTC</StepList.Meta>
				<StepList.Title>Checkout starts failing</StepList.Title>
				<StepList.Body>
					Probes in eu-west and us-east both see <strong>503s from checkout</strong>, so the failure
					is confirmed in 3 seconds.
				</StepList.Body>
			</StepList.Item>
			<StepList.Item>
				<StepList.Meta>14:04 UTC</StepList.Meta>
				<StepList.Title>On-call acknowledges</StepList.Title>
				<StepList.Body>
					Ana gets the page with the failing region, the response body and the last deploy.
				</StepList.Body>
			</StepList.Item>
			<StepList.Item>
				<StepList.Meta>14:19 UTC</StepList.Meta>
				<StepList.Title>Back to green</StepList.Title>
				<StepList.Body>
					The rollback lands, every region passes, and subscribers get the all-clear.
				</StepList.Body>
			</StepList.Item>
		</StepList>
	),
	timelineWithPictures: () => (
		<StepList variant="timeline">
			{WALK.map((stop) => (
				<StepList.Item key={stop.time}>
					<StepList.Meta>{stop.time}</StepList.Meta>
					<StepList.Title>{stop.title}</StepList.Title>
					<StepList.Body>{stop.body}</StepList.Body>
					<StepList.Media>
						<img
							src={storyPhoto(stop.hue, 1200, 600)}
							alt=""
							mix={css({ display: "block", inlineSize: "100%", borderRadius: "0.75rem" })}
						/>
					</StepList.Media>
				</StepList.Item>
			))}
		</StepList>
	),
} satisfies Stories;
