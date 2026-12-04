/**
 * The fields that file a post in the house, shared by every CMS form that saves one: the
 * collections it belongs to, its room and notebook section, and the outside work it is about.
 * Each control names the form it submits with, so the fields can sit outside it in a sidebar.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { text, weight } from "@sdxc/u/typography";
import { Checkbox, CheckboxGroup, Description, Input, Label, Link, Select } from "@sdxc/ui";

import type { PlacementViewModel } from "~/app/http/view-models/cms/placement";

import { EXTERNAL_PROVIDERS, EXTERNAL_TYPES } from "~/app/models/placement";
import { ROOM_SLUGS, ROOMS } from "~/config/rooms";
import routes from "~/routes/web";

/** Props accepted by {@link PlacementFields}. */
interface PlacementFieldsProps {
	/** The form the fields submit with, when they render outside it. */
	form?: string;
	placement: PlacementViewModel.Form;
}

/**
 * The collections as checkboxes grouped by type, the room as a select whose blank option keeps
 * the kind's own room, and the notebook section. With no collection saved yet, it links to
 * the form that creates one.
 */
export function PlacementFields(handle: Handle<PlacementFieldsProps>) {
	return () => {
		let { form, placement } = handle.props;
		let checked = new Set(placement.values.topics);

		return (
			<div mix={[vstack({ gap: 4, align: "stretch" })]}>
				<div mix={[vstack({ gap: 2, align: "stretch" })]}>
					<span id="collections-label" mix={[text("sm"), weight("medium")]}>
						Collections
					</span>
					{placement.groups.length === 0 ? (
						<Description>
							No collections yet.{" "}
							<Link href={`${routes.cms.topics.new.href()}?type=project`}>Create one</Link>
						</Description>
					) : (
						placement.groups.map((group) => (
							<CheckboxGroup
								key={group.type}
								aria-labelledby={`collections-label collections-${group.type}`}
							>
								<span
									id={`collections-${group.type}`}
									mix={[text("xs"), weight("semibold"), fg("neutral.muted")]}
								>
									{group.label}
								</span>
								{group.options.map((option) => (
									<Checkbox
										key={option.id}
										name="topics"
										value={option.id}
										form={form}
										defaultChecked={checked.has(option.id)}
									>
										{option.title}
									</Checkbox>
								))}
							</CheckboxGroup>
						))
					)}
				</div>
				<div mix={[vstack({ gap: 1.5, align: "stretch" })]}>
					<Label htmlFor="room">Room</Label>
					<Select id="room" name="room" form={form} aria-describedby="room-description">
						<Select.Option value="" selected={placement.values.room === ""}>
							Its kind's room
						</Select.Option>
						{ROOM_SLUGS.map((slug) => (
							<Select.Option key={slug} value={slug} selected={placement.values.room === slug}>
								{ROOMS[slug].name}
							</Select.Option>
						))}
					</Select>
					<Description id="room-description">The room it shows in first.</Description>
				</div>
				<div mix={[vstack({ gap: 1.5, align: "stretch" })]}>
					<Label htmlFor="section">Section</Label>
					<Input
						id="section"
						name="section"
						form={form}
						defaultValue={placement.values.section}
						autoComplete="off"
						aria-describedby="section-description"
					/>
					<Description id="section-description">
						The notebook separator it is filed behind.
					</Description>
				</div>
			</div>
		);
	};
}

/** Props accepted by {@link AboutFields}. */
interface AboutFieldsProps {
	/** The form the fields submit with, when they render outside it. */
	form?: string;
	about: PlacementViewModel.AboutValues;
}

/**
 * The outside work a post is about: the provider and what it points at, the provider's ids,
 * the title, address and image kept so the post still reads if the provider disappears, and
 * whether the post reveals the work's plot.
 */
export function AboutFields(handle: Handle<AboutFieldsProps>) {
	return () => {
		let { about, form } = handle.props;

		return (
			<div mix={[vstack({ gap: 4, align: "stretch" })]}>
				<div mix={[vstack({ gap: 1.5, align: "stretch" })]}>
					<Label htmlFor="external_provider">Provider</Label>
					<Select id="external_provider" name="external_provider" form={form}>
						<Select.Option value="" selected={about.external_provider === ""}>
							None
						</Select.Option>
						{EXTERNAL_PROVIDERS.map((provider) => (
							<Select.Option
								key={provider}
								value={provider}
								selected={about.external_provider === provider}
							>
								{provider === "anilist" ? "AniList" : "Apple Music"}
							</Select.Option>
						))}
					</Select>
				</div>
				<div mix={[vstack({ gap: 1.5, align: "stretch" })]}>
					<Label htmlFor="external_type">Type</Label>
					<Select id="external_type" name="external_type" form={form}>
						<Select.Option value="" selected={about.external_type === ""}>
							None
						</Select.Option>
						{EXTERNAL_TYPES.map((type) => (
							<Select.Option key={type} value={type} selected={about.external_type === type}>
								{type}
							</Select.Option>
						))}
					</Select>
				</div>
				<AboutInput form={form} name="external_title" label="Title" value={about.external_title} />
				<AboutInput
					form={form}
					name="external_url"
					label="Address"
					value={about.external_url}
					url
				/>
				<AboutInput
					form={form}
					name="external_image"
					label="Image"
					value={about.external_image}
					url
				/>
				<AboutInput form={form} name="external_id" label="Provider id" value={about.external_id} />
				<AboutInput
					form={form}
					name="external_activity_id"
					label="Activity id"
					value={about.external_activity_id}
				/>
				<AboutInput
					form={form}
					name="external_episode"
					label="Episode or chapter"
					value={about.external_episode}
					numeric
				/>
				<Checkbox name="spoilers" value="on" form={form} defaultChecked={about.spoilers}>
					Contains spoilers
				</Checkbox>
			</div>
		);
	};
}

/** Props accepted by {@link AboutInput}. */
interface AboutInputProps {
	form?: string;
	/** The field's name, which is also its id. */
	name: string;
	label: string;
	value: string;
	/** Draws an http(s) address field. */
	url?: boolean;
	/** Draws a whole-number field. */
	numeric?: boolean;
}

/** One labelled text, address or number field of the "About" group. */
function AboutInput(handle: Handle<AboutInputProps>) {
	return () => {
		let { form, label, name, numeric, url, value } = handle.props;

		return (
			<div mix={[vstack({ gap: 1.5, align: "stretch" })]}>
				<Label htmlFor={name}>{label}</Label>
				{url ? (
					<Input
						id={name}
						name={name}
						form={form}
						type="url"
						defaultValue={value}
						autoComplete="off"
					/>
				) : (
					<Input
						id={name}
						name={name}
						form={form}
						type="text"
						inputMode={numeric ? "numeric" : undefined}
						pattern={numeric ? "[0-9]*" : undefined}
						defaultValue={value}
						autoComplete="off"
					/>
				)}
			</div>
		);
	};
}
