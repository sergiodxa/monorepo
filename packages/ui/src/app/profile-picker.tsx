/**
 * The "who is using this?" screen of an account several people share, as pieces a caller
 * arranges: a question, a grid of large avatars that each pick a profile, and a closing line.
 * It renders inside the page's own form, so each pick is a plain post that works without script.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { mergeMix, raw } from "@sdxc/u/general";
import { motionSafe } from "@sdxc/u/responsive";
import { when } from "@sdxc/u/state";

/** Container the picker declares, which its grid sets its columns from. */
const CONTAINER = "ui-profile-picker";

/** Prop types for {@link ProfilePicker} and its parts. */
export namespace ProfilePicker {
	/** Every native `<section>` attribute; name it with a {@link ProfilePicker.Title}. */
	export type Props = TagProps<"section">;

	/** What the picker shares with its heading. */
	export interface Context {
		/** The heading's id, which names the section. */
		titleId: string;
	}

	/** Every native `<button>` attribute, plus whether the profile is the one in use. */
	export interface ProfileProps extends TagProps<"button"> {
		/** Where the pick posts, for a form holding every profile; see `formaction`. */
		formAction?: string;
		/** Marks the profile in use with `aria-current`. */
		current?: boolean;
	}
}

/**
 * Renders the picker centred on the page, stacking its {@link ProfilePicker.Title},
 * {@link ProfilePicker.Profiles} and {@link ProfilePicker.Footer} in the order given.
 *
 * @param handle Runtime handle carrying the section's props.
 * @returns The render function producing the picker.
 * @example
 * <form method="post">
 * 	<ProfilePicker>
 * 		<ProfilePicker.Title>Who's watching?</ProfilePicker.Title>
 * 		<ProfilePicker.Profiles>
 * 			<ProfilePicker.Profile formAction="/profiles/noa">
 * 				<ProfilePicker.Avatar><Avatar /></ProfilePicker.Avatar>
 * 				<ProfilePicker.Name>Noa</ProfilePicker.Name>
 * 			</ProfilePicker.Profile>
 * 		</ProfilePicker.Profiles>
 * 	</ProfilePicker>
 * </form>
 */
export function ProfilePicker(handle: Handle<ProfilePicker.Props, ProfilePicker.Context>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let titleId = `${handle.id}-title`;
		handle.context.set({ titleId });
		return (
			<section
				aria-labelledby={rest["aria-label"] === undefined ? titleId : undefined}
				data-slot="profile-picker"
				{...rest}
				mix={mergeMix(
					[
						raw({
							containerName: CONTAINER,
							containerType: "inline-size",
							display: "grid",
							justifyItems: "center",
							gap: "2.5rem",
							paddingInline: "1rem",
							textAlign: "center",
						}),
					],
					mix,
				)}
			>
				{children}
			</section>
		);
	};
}

/**
 * The question, such as "Who's watching?", as the page's heading, which names the picker.
 *
 * @param handle Runtime handle carrying the heading's props.
 * @returns The render function producing the heading.
 * @example <ProfilePicker.Title>Who's watching?</ProfilePicker.Title>
 */
ProfilePicker.Title = function ProfilePickerTitle(handle: Handle<TagProps<"h1">>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let context = handle.context.get(ProfilePicker) as ProfilePicker.Context | undefined;
		return (
			<h1
				id={context?.titleId}
				data-slot="profile-picker-title"
				{...rest}
				mix={mergeMix(
					[
						raw({
							margin: "0",
							fontSize: "clamp(1.75rem, 6cqi, 3rem)",
							fontWeight: "600",
							letterSpacing: "-0.02em",
							color: "var(--ui-neutral-fg-emphasis)",
						}),
					],
					mix,
				)}
			>
				{children}
			</h1>
		);
	};
};

/**
 * The grid of {@link ProfilePicker.Profile}s: two to a row on a phone and up to five on a
 * wider screen.
 *
 * @param handle Runtime handle carrying the list's props.
 * @returns The render function producing the list.
 * @example <ProfilePicker.Profiles>{profiles}</ProfilePicker.Profiles>
 */
ProfilePicker.Profiles = function ProfilePickerProfiles(handle: Handle<TagProps<"ul">>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<ul
				data-slot="profile-picker-profiles"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "grid",
							gridTemplateColumns: "repeat(2, minmax(0, 8.5rem))",
							gap: "1.75rem clamp(1rem, 4cqi, 2.5rem)",
							margin: "0",
							padding: "0",
							listStyle: "none",
							[`@container ${CONTAINER} (min-width: 40rem)`]: {
								gridTemplateColumns: "repeat(auto-fit, minmax(0, 9.5rem))",
								justifyContent: "center",
								inlineSize: "100%",
								maxInlineSize: "60rem",
							},
						}),
					],
					mix,
				)}
			>
				{children}
			</ul>
		);
	};
};

/**
 * One profile as a list item holding a submit button of its {@link ProfilePicker.Avatar} and
 * {@link ProfilePicker.Name}. It rises a little and rings under the pointer, held still under
 * reduced motion; the profile in use carries a ring at rest.
 *
 * @param handle Runtime handle carrying the button's props.
 * @returns The render function producing the item.
 * @example <ProfilePicker.Profile formAction="/profiles/noa" current>…</ProfilePicker.Profile>
 */
ProfilePicker.Profile = function ProfilePickerProfile(handle: Handle<ProfilePicker.ProfileProps>) {
	return () => {
		let { children, current = false, formAction, mix, ...rest } = handle.props;
		return (
			<li>
				<button
					type="submit"
					{...rest}
					formaction={formAction}
					aria-current={current ? "true" : undefined}
					data-slot="profile-picker-profile"
					mix={mergeMix(
						[
							raw({
								display: "grid",
								justifyItems: "center",
								gap: "0.75rem",
								inlineSize: "100%",
								padding: "0",
								border: "0",
								background: "transparent",
								font: "inherit",
								fontSize: "1rem",
								color: "var(--ui-neutral-fg)",
								cursor: "pointer",
							}),
							when("&:hover", raw({ color: "var(--ui-neutral-fg-emphasis)" })),
							when("&:focus-visible", raw({ outline: "none" })),
						],
						mix,
					)}
				>
					{children}
				</button>
			</li>
		);
	};
};

/**
 * The profile's picture, drawn square at the button's width with the profile's ring.
 *
 * @param handle Runtime handle carrying the frame's props.
 * @returns The render function producing the frame.
 * @example <ProfilePicker.Avatar><img src={photo} alt="" /></ProfilePicker.Avatar>
 */
ProfilePicker.Avatar = function ProfilePickerAvatar(handle: Handle<TagProps<"span">>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<span
				data-slot="profile-picker-avatar"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "grid",
							inlineSize: "100%",
							aspectRatio: "1",
							overflow: "clip",
							borderRadius: "var(--ui-profile-picker-radius, 1rem)",
							transition: "box-shadow 160ms ease, translate 160ms ease",
							"& > *": { inlineSize: "100%", blockSize: "100%" },
							"[aria-current] > &": {
								boxShadow: "0 0 0 3px var(--ui-brand-bg-solid)",
							},
							":hover > &": { boxShadow: "0 0 0 3px var(--ui-neutral-fg-emphasis)" },
							":focus-visible > &": { boxShadow: "0 0 0 3px var(--ui-brand-ring)" },
						}),
						motionSafe(raw({ ":hover > &": { translate: "0 -3px" } })),
					],
					mix,
				)}
			>
				{children}
			</span>
		);
	};
};

/**
 * The profile's name, the button's text.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the name.
 * @example <ProfilePicker.Name>Noa</ProfilePicker.Name>
 */
ProfilePicker.Name = function ProfilePickerName(handle: Handle<TagProps<"span">>) {
	return () => {
		let { children, ...rest } = handle.props;
		return (
			<span data-slot="profile-picker-name" {...rest}>
				{children}
			</span>
		);
	};
};

/**
 * A muted line under the grid, such as what a profile keeps apart.
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the line.
 * @example <ProfilePicker.Footer>Each profile keeps its own list.</ProfilePicker.Footer>
 */
ProfilePicker.Footer = function ProfilePickerFooter(handle: Handle<TagProps<"p">>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<p
				data-slot="profile-picker-footer"
				{...rest}
				mix={mergeMix(
					[raw({ margin: "0", fontSize: "0.875rem", color: "var(--ui-neutral-fg-muted)" })],
					mix,
				)}
			>
				{children}
			</p>
		);
	};
};
