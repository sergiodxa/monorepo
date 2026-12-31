/**
 * Everyone who committed to a project: a wall of initials that closes on the rest, and a short
 * wall of pictures.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { storyPhoto } from "../test/story-page.js";

import { ContributorWall } from "./contributor-wall.js";

/** The people the wall shows; with the closing tile they make 36, which every step divides. */
const NAMES = [
	"Ana Souza",
	"Bo Lindqvist",
	"Chidi Okafor",
	"Dana Weiss",
	"Elif Kaya",
	"Femi Adeyemi",
	"Greta Holm",
	"Hiro Tanaka",
	"Ines Duarte",
	"Jonas Berg",
	"Kai Moana",
	"Lena Fischer",
	"Mateo Ruiz",
	"Nadia Haddad",
	"Oskar Nyberg",
	"Priya Raman",
	"Quinn Avery",
	"Rosa Medina",
	"Sami Laine",
	"Tomás Ibarra",
	"Uma Patel",
	"Viktor Hale",
	"Wen Li",
	"Ximena Cruz",
	"Yusuf Demir",
	"Zoe Martin",
	"Aiko Mori",
	"Bruno Costa",
	"Clara Novak",
	"Diego Paz",
	"Esther Cohen",
	"Felix Wong",
	"Gaia Russo",
	"Hugo Blanc",
	"Ivy Chen",
] as const;

export default {
	initials: () => (
		<ContributorWall aria-label="Contributors">
			{NAMES.map((name) => (
				<ContributorWall.Person key={name} href="#contributors" name={name} />
			))}
			<ContributorWall.More href="#contributors" aria-label="All 214 contributors">
				+179
			</ContributorWall.More>
		</ContributorWall>
	),
	pictures: () => (
		<ContributorWall aria-label="Contributors">
			{NAMES.slice(0, 11).map((name, index) => (
				<ContributorWall.Person
					key={name}
					href="#contributors"
					name={name}
					src={storyPhoto(index * 40, 200, 200)}
				/>
			))}
			<ContributorWall.More href="#contributors" aria-label="All 214 contributors">
				+203
			</ContributorWall.More>
		</ContributorWall>
	),
} satisfies Stories;
