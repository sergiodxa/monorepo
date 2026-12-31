/**
 * Pictures and the initials that stand in for them, by size and shape, in a roster where one
 * picture fails to load, and stacked in a group.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { clientEntry } from "@remix-run/component";
import { flexWrap, hstack, vstack } from "@sdxc/u/layout";
import { maxIs } from "@sdxc/u/size";

import { imageFallback } from "../mixins/index.js";

import { Header } from "./header.js";
import { ImagePlaceholder } from "./image-placeholder.js";
import { Item } from "./item.js";

/** Every size a placeholder takes. */
const SIZES = ["sm", "md", "lg"] as const;

/** The people on the project; Luis's picture is an address that holds no image. */
const MEMBERS = [
	{
		name: "Ana Beltrán",
		role: "Design",
		initials: "AB",
		src: portrait("#c7d2fe", "#4f46e5"),
		online: false,
	},
	{
		name: "Luis Medina",
		role: "Platform",
		initials: "LM",
		src: "data:image/png;base64,bWlzc2luZw==",
		online: false,
	},
	{
		name: "Priya Raman",
		role: "Support",
		initials: "PR",
		src: portrait("#bbf7d0", "#15803d"),
		online: true,
	},
];

/** A flat portrait as a `data:` address, so a picture loads from the page itself. */
function portrait(background: string, figure: string): string {
	return `data:image/svg+xml,${encodeURIComponent(
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${background}"/><circle cx="32" cy="24" r="12" fill="${figure}"/><path d="M8 64c4-14 12-20 24-20s20 6 24 20z" fill="${figure}"/></svg>`,
	)}`;
}

/** The roster as an island, since only a script notices that a picture failed to load. */
export const Members = clientEntry(import.meta.url, function Members() {
	return () => (
		<div mix={[vstack({ gap: 4, align: "stretch" }), maxIs("24rem")]}>
			<div mix={vstack({ gap: 2, align: "stretch" })}>
				<Header>Project members</Header>
				{MEMBERS.map((member) => (
					<Item key={member.name}>
						<Item.Media>
							<ImagePlaceholder>
								<ImagePlaceholder.Image src={member.src} alt={member.name} mix={imageFallback()} />
								<ImagePlaceholder.Fallback>{member.initials}</ImagePlaceholder.Fallback>
								{member.online ? <ImagePlaceholder.Badge /> : null}
							</ImagePlaceholder>
						</Item.Media>
						<Item.Content>
							<Item.Title>{member.name}</Item.Title>
							<Item.Description>{member.role}</Item.Description>
						</Item.Content>
					</Item>
				))}
			</div>
			<div mix={vstack({ gap: 2, align: "start" })}>
				<Header>Everyone on the project</Header>
				<ImagePlaceholder.Group>
					{MEMBERS.map((member) => (
						<ImagePlaceholder key={member.name} size="sm">
							<ImagePlaceholder.Image src={member.src} alt={member.name} mix={imageFallback()} />
							<ImagePlaceholder.Fallback>{member.initials}</ImagePlaceholder.Fallback>
						</ImagePlaceholder>
					))}
					<ImagePlaceholder.GroupCount>+7</ImagePlaceholder.GroupCount>
				</ImagePlaceholder.Group>
			</div>
		</div>
	);
});

export default {
	sizesAndShapes: () => (
		<div mix={vstack({ gap: 4, align: "start" })}>
			<div mix={[hstack({ gap: 3, align: "center" }), flexWrap()]}>
				{SIZES.map((size) => (
					<ImagePlaceholder key={size} size={size}>
						<ImagePlaceholder.Image src={portrait("#c7d2fe", "#4f46e5")} alt="Ana Beltrán" />
						<ImagePlaceholder.Badge />
					</ImagePlaceholder>
				))}
				{SIZES.map((size) => (
					<ImagePlaceholder key={size} size={size}>
						<ImagePlaceholder.Fallback>AB</ImagePlaceholder.Fallback>
					</ImagePlaceholder>
				))}
			</div>
			<div mix={[hstack({ gap: 3, align: "center" }), flexWrap()]}>
				{SIZES.map((size) => (
					<ImagePlaceholder key={size} size={size} shape="square">
						<ImagePlaceholder.Image src={portrait("#bbf7d0", "#15803d")} alt="Priya Raman" />
						<ImagePlaceholder.Badge />
					</ImagePlaceholder>
				))}
				{SIZES.map((size) => (
					<ImagePlaceholder key={size} size={size} shape="square">
						<ImagePlaceholder.Fallback>PR</ImagePlaceholder.Fallback>
					</ImagePlaceholder>
				))}
			</div>
		</div>
	),
	memberList: () => <Members />,
} satisfies Stories;
