/**
 * CMS views for a story's cast: the list, each row with the character's color and whether
 * their profile awaits review, and the profile form whose tagline and bio fill the card
 * readers open from a speaker's name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";

import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { weight } from "@sdxc/u/typography";
import { Alert, Input, LinkButton, TextArea } from "@sdxc/ui";
import { PageHeader } from "@sdxc/ui/app/page-header";
import { SettingsSection } from "@sdxc/ui/app/settings-section";
import { Table } from "@sdxc/ui/app/table";

import type { Story } from "~/app/models/stories";
import type { StoryCharacter } from "~/app/models/story-characters";
import type { StoryImage } from "~/app/models/story-images";

import { storyImageSrc } from "~/app/services/stories/media";
import { CMSLayout } from "~/resources/layouts/cms";
import { TextCell } from "~/resources/views/cms/cells";
import { ImageForm } from "~/resources/views/cms/stories";
import routes from "~/routes/web";

export namespace CMSCharactersView {
	/** Data the cast list renders. */
	export interface Props {
		story: Story;
		/** The cast, most present first. */
		characters: Array<StoryCharacter>;
	}
}

export namespace CMSCharacterView {
	/** Data the profile form renders. */
	export interface Props {
		story: Story;
		character: StoryCharacter;
		/** The character's profile picture, when one is uploaded. */
		image: StoryImage | null;
		error: string | null;
	}
}

/** What is left to write for a cast: a story with no chapters has no one to write about yet. */
function castSummary(total: number, pending: number): string {
	if (total === 0) return "Each speaker the chapters tag gets a profile here.";
	if (pending === 0) return "Every character has a profile.";
	return `${pending} of ${total} still need a profile.`;
}

/**
 * The cast, characters awaiting review first and then in order of presence, each beside the
 * color their lines are set in.
 */
export function CMSCharactersView() {
	return ({ model, assets }: { model: CMSCharactersView.Props; assets: DocumentAssets }) => {
		let { story } = model;
		let storyHref = routes.cms.stories.edit.href({ id: story.id });
		let pending = model.characters.filter((character) => character.reviewed_at === null);
		let ordered = [...pending, ...model.characters.filter((c) => c.reviewed_at !== null)];

		return (
			<CMSLayout
				assets={assets}
				title={`Characters · ${story.title}`}
				activePath={routes.cms.stories.index.href()}
			>
				<div mix={[vstack({ gap: 4, align: "stretch" })]}>
					<PageHeader>
						<PageHeader.Crumbs aria-label="Breadcrumb">
							<PageHeader.Crumb href={routes.cms.stories.index.href()}>Stories</PageHeader.Crumb>
							<PageHeader.Crumb href={storyHref}>{story.title}</PageHeader.Crumb>
							<PageHeader.Crumb current>Characters</PageHeader.Crumb>
						</PageHeader.Crumbs>
						<PageHeader.Parent href={storyHref}>{story.title}</PageHeader.Parent>
						<PageHeader.Title>Characters</PageHeader.Title>
						<PageHeader.Description>
							{castSummary(model.characters.length, pending.length)} Readers see it on the card a
							speaker's name opens.
						</PageHeader.Description>
					</PageHeader>
					{ordered.length > 0 ? (
						<Table.Container>
							<Table aria-label="Characters" density="compact">
								<Table.Header>
									<Table.Row>
										<Table.Column>Name</Table.Column>
										<Table.Column
											mix={[
												raw({
													"@container ui-app-content (max-width: 40rem)": { display: "none" },
												}),
											]}
										>
											Tagline
										</Table.Column>
										<Table.Column>Profile</Table.Column>
										<Table.ActionsColumn label="Actions" />
									</Table.Row>
								</Table.Header>
								<Table.Body>
									{ordered.map((character) => {
										let href = routes.cms.characters.edit.href({
											storyId: story.id,
											id: character.id,
										});
										return (
											<Table.Row key={character.id}>
												<Table.Cell>
													<span mix={[hstack({ gap: 2, align: "center" })]}>
														<span
															aria-hidden="true"
															style={`background: light-dark(${character.color_light}, ${character.color_dark})`}
															mix={[
																raw({
																	inlineSize: "10px",
																	blockSize: "10px",
																	borderRadius: "50%",
																	flex: "none",
																}),
															]}
														/>
														<Table.RowLink href={href} mix={[weight("semibold")]}>
															{character.name}
														</Table.RowLink>
													</span>
												</Table.Cell>
												<TextCell
													value={character.tagline}
													maxInlineSize="50cqi"
													hideBelow="40rem"
												/>
												<Table.StatusCell
													color={character.reviewed_at === null ? "warning" : "success"}
												>
													{character.reviewed_at === null ? "To review" : "Reviewed"}
												</Table.StatusCell>
												<Table.Actions>
													<LinkButton href={href} variant="ghost" color="neutral" size="sm">
														Edit
													</LinkButton>
												</Table.Actions>
											</Table.Row>
										);
									})}
								</Table.Body>
							</Table>
						</Table.Container>
					) : null}
				</div>
			</CMSLayout>
		);
	};
}

/** One character's profile; saving it marks the profile reviewed. */
export function CMSCharacterView() {
	return ({ model, assets }: { model: CMSCharacterView.Props; assets: DocumentAssets }) => {
		let { story, character } = model;
		let castHref = routes.cms.characters.index.href({ storyId: story.id });

		return (
			<CMSLayout
				assets={assets}
				title={`${character.name} · ${story.title}`}
				activePath={routes.cms.stories.index.href()}
			>
				<div mix={[vstack({ gap: 4, align: "stretch" })]}>
					<PageHeader>
						<PageHeader.Crumbs aria-label="Breadcrumb">
							<PageHeader.Crumb href={routes.cms.stories.index.href()}>Stories</PageHeader.Crumb>
							<PageHeader.Crumb href={routes.cms.stories.edit.href({ id: story.id })}>
								{story.title}
							</PageHeader.Crumb>
							<PageHeader.Crumb href={castHref}>Characters</PageHeader.Crumb>
							<PageHeader.Crumb current>{character.name}</PageHeader.Crumb>
						</PageHeader.Crumbs>
						<PageHeader.Parent href={castHref}>Characters</PageHeader.Parent>
						<PageHeader.Title>{character.name}</PageHeader.Title>
						<PageHeader.Description>
							{character.reviewed_at === null
								? "Found by the import. Write a profile, then save to mark it reviewed."
								: "Reviewed. Readers see this on the card their name opens."}
						</PageHeader.Description>
					</PageHeader>
					{model.error ? (
						<Alert id="character-error" color="danger">
							<Alert.Content>
								<Alert.Description>{model.error}</Alert.Description>
							</Alert.Content>
						</Alert>
					) : null}
					<SettingsSection>
						<SettingsSection.Header>
							<SettingsSection.Title>Profile</SettingsSection.Title>
							<SettingsSection.Description>
								Keep it free of spoilers: a reader can open it on their first chapter.
							</SettingsSection.Description>
						</SettingsSection.Header>
						<SettingsSection.Form
							action={routes.cms.characters.update.href({ storyId: story.id, id: character.id })}
						>
							<input type="hidden" name="_method" value="PUT" />
							<SettingsSection.Row>
								<SettingsSection.Label for="character-name">Name</SettingsSection.Label>
								<SettingsSection.Control>
									<Input id="character-name" name="name" defaultValue={character.name} required />
								</SettingsSection.Control>
							</SettingsSection.Row>
							<SettingsSection.Row>
								<SettingsSection.Label for="character-tagline">Tagline</SettingsSection.Label>
								<SettingsSection.Help>
									One line under the name, such as their house.
								</SettingsSection.Help>
								<SettingsSection.Control>
									<Input
										id="character-tagline"
										name="tagline"
										defaultValue={character.tagline}
										placeholder="Slytherin, Dracaena's roommate"
									/>
								</SettingsSection.Control>
							</SettingsSection.Row>
							<SettingsSection.Row layout="stacked">
								<SettingsSection.Label for="character-bio">Bio</SettingsSection.Label>
								<SettingsSection.Help>A short paragraph or two, in Markdown.</SettingsSection.Help>
								<SettingsSection.Control>
									<TextArea id="character-bio" name="bio" rows={5} defaultValue={character.bio} />
								</SettingsSection.Control>
							</SettingsSection.Row>
							<SettingsSection.Footer>
								<SettingsSection.Save>
									{character.reviewed_at === null ? "Save and mark reviewed" : "Save profile"}
								</SettingsSection.Save>
							</SettingsSection.Footer>
						</SettingsSection.Form>
					</SettingsSection>

					<SettingsSection>
						<SettingsSection.Header>
							<SettingsSection.Title>Picture</SettingsSection.Title>
							<SettingsSection.Description>
								Optional. Shown round beside the name on the character's card and the characters
								page; a square image fits best.
							</SettingsSection.Description>
						</SettingsSection.Header>
						{model.image ? (
							<img
								src={storyImageSrc(model.image)}
								width={model.image.width}
								height={model.image.height}
								alt={model.image.alt}
								mix={[
									raw({
										inlineSize: "96px",
										blockSize: "96px",
										objectFit: "cover",
										borderRadius: "50%",
									}),
								]}
							/>
						) : null}
						<ImageForm
							action={routes.cms.characterImage.href({ storyId: story.id, id: character.id })}
							id="picture"
							label={model.image ? "Replace picture" : "Picture"}
							altRequired={false}
							image={model.image}
						/>
					</SettingsSection>
				</div>
			</CMSLayout>
		);
	};
}
