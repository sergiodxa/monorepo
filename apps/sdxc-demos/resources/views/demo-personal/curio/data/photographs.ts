/**
 * The photograph albums: each a roll or two of half-frame film with its own palette, every
 * frame a seeded scene the art module draws, so the same frame always develops the same way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ObjectRef } from "./collections";

/** The kinds of picture the art module knows how to draw. */
export type Scene = "harbour" | "cranes" | "peaks" | "fog" | "city" | "bloom";

/** One frame of an album. */
export interface Frame {
	seed: number;
	scene: Scene;
	caption: string;
	/** The exposure as noted in the margin of the contact sheet. */
	exposure: string;
	/** Portrait frames are drawn 3:4, the rest 4:3. */
	portrait?: boolean;
}

/** One album: a roll (or two) of film around one place or one idea. */
export interface Album {
	slug: string;
	title: string;
	year: number;
	place: string;
	camera: string;
	film: string;
	added: string;
	/** Sky, ground, subject and ink colours the album's frames are drawn from. */
	palette: readonly [string, string, string, string];
	intro: string;
	frames: readonly Frame[];
	related?: readonly ObjectRef[];
}

/** Every album, newest roll first. */
export const ALBUMS: readonly Album[] = [
	{
		slug: "seed-heads",
		title: "Seed heads",
		year: 2026,
		place: "Kralingse Bos, Rotterdam",
		camera: "Half-frame, 28mm with a close-up lens",
		film: "Portra 160",
		added: "2026-10-02",
		palette: ["#f1e6cf", "#c9b37c", "#7a3b2e", "#2f2a22"],
		intro:
			"One September afternoon, lying on my stomach in the park with a close-up lens and a beanbag. Everything that was going to seed, photographed as if it were a planet.",
		frames: [
			{
				seed: 401,
				scene: "bloom",
				caption: "Thistle, opened all the way",
				exposure: "f/8 · 1/125",
			},
			{
				seed: 402,
				scene: "bloom",
				caption: "Dandelion clock, one breath from gone",
				exposure: "f/11 · 1/60",
				portrait: true,
			},
			{
				seed: 403,
				scene: "bloom",
				caption: "Teasel against the low sun",
				exposure: "f/5.6 · 1/250",
			},
			{
				seed: 404,
				scene: "bloom",
				caption: "Allium, left standing after the gardeners",
				exposure: "f/8 · 1/125",
			},
			{
				seed: 405,
				scene: "bloom",
				caption: "Clematis fluff on the fence",
				exposure: "f/8 · 1/60",
				portrait: true,
			},
			{ seed: 406, scene: "bloom", caption: "The last poppy pod", exposure: "f/16 · 1/30" },
		],
	},
	{
		slug: "harbour-mornings",
		title: "Harbour mornings",
		year: 2025,
		place: "Katendrecht and the Maashaven",
		camera: "Half-frame, 28mm",
		film: "HP5 pushed to 800, tinted",
		added: "2025-12-11",
		palette: ["#d9e4ea", "#7d99a8", "#e7663f", "#1d2a33"],
		intro:
			"I walk to my first tuning of the day along the water. For a winter I took the camera every morning and allowed myself one frame before the coffee and one after.",
		frames: [
			{ seed: 101, scene: "harbour", caption: "The water taxi, 07:42", exposure: "f/5.6 · 1/250" },
			{
				seed: 102,
				scene: "cranes",
				caption: "Cranes at Waalhaven, still asleep",
				exposure: "f/8 · 1/125",
				portrait: true,
			},
			{
				seed: 103,
				scene: "fog",
				caption: "The bridge, lost to fog at the second pylon",
				exposure: "f/4 · 1/60",
			},
			{ seed: 104, scene: "harbour", caption: "Barges rafted three deep", exposure: "f/8 · 1/250" },
			{ seed: 105, scene: "cranes", caption: "Orange crane, blue hour", exposure: "f/2.8 · 1/30" },
			{
				seed: 106,
				scene: "city",
				caption: "Kop van Zuid lights going off one by one",
				exposure: "f/4 · 1/60",
			},
			{
				seed: 107,
				scene: "fog",
				caption: "A cormorant drying on a mooring post",
				exposure: "f/5.6 · 1/125",
				portrait: true,
			},
			{
				seed: 108,
				scene: "harbour",
				caption: "The ferry I always just miss",
				exposure: "f/8 · 1/500",
			},
		],
		related: [
			{
				collection: "writing",
				slug: "a-list-of-sounds-from-the-harbour",
				because: "Written on the same walks, with my ears instead of the camera.",
			},
		],
	},
	{
		slug: "faroe-weather",
		title: "Faroe weather",
		year: 2024,
		place: "Streymoy, Eysturoy and Mykines",
		camera: "Half-frame, 28mm",
		film: "Ektar 100",
		added: "2024-06-20",
		palette: ["#c7d3cf", "#55705e", "#f2efe6", "#26332d"],
		intro:
			"Six days, four seasons a day. I learned to wait in the car for the cloud to lift off a ridge, and to take the picture before it came back down.",
		frames: [
			{
				seed: 201,
				scene: "peaks",
				caption: "Slættaratindur in its hat of cloud",
				exposure: "f/8 · 1/250",
			},
			{
				seed: 202,
				scene: "fog",
				caption: "The road to Gjógv, visibility thirty metres",
				exposure: "f/5.6 · 1/60",
			},
			{
				seed: 203,
				scene: "peaks",
				caption: "Saksun at low tide",
				exposure: "f/11 · 1/125",
				portrait: true,
			},
			{
				seed: 204,
				scene: "harbour",
				caption: "The Mykines ferry, waiting for the swell",
				exposure: "f/8 · 1/500",
			},
			{
				seed: 205,
				scene: "peaks",
				caption: "Turf roofs and one stubborn sheep",
				exposure: "f/8 · 1/250",
			},
			{
				seed: 206,
				scene: "fog",
				caption: "Kirkjubøur, the sea taking the colour out",
				exposure: "f/5.6 · 1/125",
			},
		],
		related: [
			{
				collection: "journeys",
				slug: "faroe-in-fog",
				because: "The journal I kept on the same six days.",
			},
		],
	},
	{
		slug: "night-shift",
		title: "Night shift",
		year: 2023,
		place: "Rotterdam, between concerts",
		camera: "Half-frame, 28mm",
		film: "CineStill 800T",
		added: "2023-11-05",
		palette: ["#1b1d33", "#2f3459", "#ff9e4a", "#0d0e1a"],
		intro:
			"Concert halls hire me to tune between the rehearsal and the show, which leaves an hour in the dark streets with nothing to do but this.",
		frames: [
			{
				seed: 301,
				scene: "city",
				caption: "The stage door, 19:10",
				exposure: "f/2 · 1/30",
				portrait: true,
			},
			{
				seed: 302,
				scene: "city",
				caption: "Tram 23 turning onto the bridge",
				exposure: "f/2 · 1/60",
			},
			{
				seed: 303,
				scene: "cranes",
				caption: "Container lights across the river",
				exposure: "f/2.8 · 1/15",
			},
			{
				seed: 304,
				scene: "city",
				caption: "The night shop's one neon letter that still works",
				exposure: "f/2 · 1/60",
			},
			{
				seed: 305,
				scene: "harbour",
				caption: "A tug's mast light in the black water",
				exposure: "f/2 · 1/8",
			},
			{
				seed: 306,
				scene: "city",
				caption: "Office tower, two windows still on",
				exposure: "f/2.8 · 1/30",
				portrait: true,
			},
		],
	},
];
