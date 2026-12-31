/**
 * Who is watching: a household's profiles with the one in use ringed, and names too long for their
 * avatar.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { ProfilePicker } from "./profile-picker.js";

/** A profile and the two hues its avatar blends. */
interface Profile {
	name: string;
	hues: [number, number];
}

/** The household most stories show. */
const HOUSEHOLD: Profile[] = [
	{ name: "Noa", hues: [50, 25] },
	{ name: "Theo", hues: [200, 240] },
	{ name: "Ines", hues: [320, 290] },
	{ name: "Kids", hues: [120, 150] },
];

/** Names wider than an avatar, with and without a space to wrap at. */
const LONG_NAMES: Profile[] = [
	{ name: "Grandma and Grandpa", hues: [50, 25] },
	{ name: "Wolfgang-Maximilian", hues: [200, 240] },
	{ name: "Guests", hues: [320, 290] },
];

/** The form every pick posts from. */
function Household(handle: Handle<{ profiles: Profile[]; current: string }>) {
	return () => (
		<form method="post" mix={css({ paddingBlock: "1.5rem" })}>
			<ProfilePicker>
				<ProfilePicker.Title>Who's watching?</ProfilePicker.Title>
				<ProfilePicker.Profiles>
					{handle.props.profiles.map((profile) => (
						<ProfilePicker.Profile
							key={profile.name}
							formAction="?"
							current={profile.name === handle.props.current}
						>
							<ProfilePicker.Avatar>
								<span
									mix={css({
										background: `linear-gradient(145deg, oklch(0.74 0.15 ${profile.hues[0]}), oklch(0.52 0.17 ${profile.hues[1]}))`,
									})}
								/>
							</ProfilePicker.Avatar>
							<ProfilePicker.Name>{profile.name}</ProfilePicker.Name>
						</ProfilePicker.Profile>
					))}
				</ProfilePicker.Profiles>
				<ProfilePicker.Footer>Each profile keeps its own list.</ProfilePicker.Footer>
			</ProfilePicker>
		</form>
	);
}

export default {
	household: () => <Household profiles={HOUSEHOLD} current="Theo" />,
	longNames: () => <Household profiles={LONG_NAMES} current="Wolfgang-Maximilian" />,
} satisfies Stories;
