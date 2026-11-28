/**
 * Overtone's about page body: who writes it, what each section holds and how to get in touch,
 * set as plain prose so the reading typeset around it does the styling.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { demoBlogHref } from "~/resources/views/demo-blogs";

/** The addresses of Overtone's pages. */
const href = demoBlogHref("overtone");

/** The about page's prose, in the author's voice. */
export function OvertoneAbout() {
	return () => (
		<>
			<p>
				I'm Noor, an audio developer in Bergen. I spent ten years writing plugins for desktop music
				software, and the last four building instruments, meters and editors that run in a browser
				tab instead.
			</p>
			<p>
				Overtone is named for the quieter frequencies above every note, the ones that make a violin
				sound like a violin. Most of what makes browser audio good or bad is like that: you only
				hear it when it goes wrong.
			</p>
			<h2>What's in each section</h2>
			<ul>
				<li>
					<a href={`${href()}?type=articles`}>Writing</a>, long essays on how sound works in a
					browser and why it breaks.
				</li>
				<li>
					<a href={`${href()}?type=tutorials`}>Guides</a> to follow in a tab, including the{" "}
					<a href={href("tutorials/drum-machine-scheduling")}>Build a drum machine</a> series.
				</li>
				<li>
					<a href={`${href()}?type=notes`}>Notes</a>, short things the audio thread taught me.
				</li>
				<li>
					<a href={`${href()}?type=links`}>Bookmarks</a>: specs, guides and books, each with why I
					keep it.
				</li>
				<li>
					A <a href={`${href()}?type=glossary`}>glossary</a> of the words audio programming leans
					on.
				</li>
			</ul>
			<h2>Get in touch</h2>
			<p>
				If a code sample here glitches on your machine, I want to hear about it, with the browser
				and the device. Corrections go into the post with a line saying what changed. The newsletter
				sends one email a month with everything published since the last.
			</p>
		</>
	);
}
