/**
 * Placeholders tracing what is about to load: a comment card built by hand, a table's body, stat
 * cards, a list with avatars, and real copy drawn as bars.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import { rounded } from "@sdxc/u/effects";
import { grow, hstack, shrink, vstack } from "@sdxc/u/layout";
import { bs, is, maxIs } from "@sdxc/u/size";

import { pulse } from "../animations/index.js";
import { Button } from "../components/button.js";
import { Card } from "../components/card.js";

import { Skeleton } from "./skeleton.js";
import { Table } from "./table.js";

export default {
	commentCard: () => (
		<Card aria-busy="true" aria-label="Loading comments" mix={[is("100%"), maxIs("34rem")]}>
			<Card.Content mix={vstack({ gap: 5, align: "stretch" })}>
				<div mix={hstack({ gap: 3, align: "center" })}>
					<Skeleton mix={[pulse(), is("2.5rem"), bs("2.5rem"), rounded("full"), shrink(0)]} />
					<div mix={[vstack({ gap: 2, align: "stretch" }), grow()]}>
						<Skeleton mix={[pulse(), is("9rem")]} />
						<Skeleton mix={[pulse(), is("5rem"), bs("0.75rem")]} />
					</div>
				</div>
				<div mix={vstack({ gap: 2, align: "stretch" })}>
					<Skeleton mix={pulse()} />
					<Skeleton mix={pulse()} />
					<Skeleton mix={[pulse(), is("60%")]} />
				</div>
			</Card.Content>
		</Card>
	),
	table: () => (
		<Table.Container>
			<Table>
				<Table.Header>
					<Table.Row>
						<Table.Column>Monitor</Table.Column>
						<Table.Column>Status</Table.Column>
						<Table.Column>Uptime</Table.Column>
						<Table.Column>Last check</Table.Column>
					</Table.Row>
				</Table.Header>
				<Skeleton.Table rows={5} columns={4} label="Loading monitors" />
			</Table>
		</Table.Container>
	),
	stats: () => (
		<div
			role="status"
			aria-busy="true"
			aria-label="Loading stats"
			mix={hstack({ gap: 3, align: "start" })}
		>
			<Skeleton.Stat delta />
			<Skeleton.Stat delta chart />
		</div>
	),
	list: () => <Skeleton.List rows={4} avatar label="Loading conversations" />,
	text: () => (
		<div
			aria-busy="true"
			aria-label="Loading profile"
			mix={[vstack({ gap: 2, align: "start" }), is("full"), maxIs("22rem")]}
		>
			<strong>
				<Skeleton.Text>Priya Raman</Skeleton.Text>
			</strong>
			<p mix={css({ margin: "0", lineHeight: "1.45" })}>
				<Skeleton.Text>
					Browser engineer. Layout, text and the CSS you didn't know shipped. Threads about the
					platform.
				</Skeleton.Text>
			</p>
			<Skeleton.Text block>
				<Button size="sm" tabIndex={-1}>
					Follow
				</Button>
			</Skeleton.Text>
		</div>
	),
} satisfies Stories;
