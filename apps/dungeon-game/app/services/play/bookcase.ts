/**
 * The library at home under way: putting grimoires in it, opening one to read and taking one back. A
 * grimoire that stays where it was says why.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";

import type { SpellElement, SpellId } from "~/app/services/game/magic/spells";

import { placeOf, shelve, shelveAll, takeBook } from "~/app/services/game/library";
import { SPELL_ELEMENTS, SPELLBOOK, SPELLS } from "~/app/services/game/magic/spells";

import type { Play } from "./play";

import { pointAt, pointTo } from "./focus";
import { spellName } from "./magic-texts";

/** What starts the value of the button of a branch. The rest of it is the branch. */
export const BRANCH_INTENT = "branch:";

/** The library of one page. */
export class Bookcase {
	/** What just happened, written each time it is shown so it follows a change of language. */
	says: () => string = () => "";
	/** The branch whose books are in sight. */
	branch: SpellElement = SPELL_ELEMENTS[0]!;
	/** The book the pointer is on, or null while it is on the shelves. */
	spell: SpellId | null = null;
	#play: Play;

	/** Opens the library of the character of a page. */
	constructor(play: Play) {
		this.#play = play;
	}

	/** Steps up to the shelves. */
	open(): void {
		this.branch = SPELL_ELEMENTS[0]!;
		this.spell = null;
		this.says = () => this.#play.t("belongings.library.greeting");
	}

	/** Follows the pointer: over a branch its books are in sight, and over a book what is told of it. */
	point(branch: SpellElement | null, spell: SpellId | null): void {
		let next = spell === null ? (branch ?? this.branch) : SPELLBOOK[spell].element;
		if (next === this.branch && spell === this.spell) return;
		this.branch = next;
		this.spell = spell;
		void this.#play.update();
	}

	/** Goes in among the books of a branch, with the pointer on the first one. */
	async enter(branch: SpellElement): Promise<void> {
		let first = SPELLS.find((spell) => SPELLBOOK[spell].element === branch)!;
		this.branch = branch;
		this.spell = first;
		await this.#play.update();
		pointAt(first);
	}

	/** Goes back from the books to the shelves, answering whether the pointer was among them. */
	stepOut(): boolean {
		if (this.spell === null) return false;
		this.spell = null;
		void this.#play.update().then(() => pointTo(`button[value="${BRANCH_INTENT}${this.branch}"]`));
		return true;
	}

	/** Steps away, and lets the game go on. */
	leave(): void {
		this.#play.engine.closeLibrary();
		void this.#play.update();
	}

	/**
	 * Uses the place of a spell: opens the book in it, or puts in the one the character has. Answers whether
	 * there is a book to show.
	 */
	use(id: string): boolean {
		let { engine, t } = this.#play;
		let spell = SPELLS.find((one) => one === id);
		if (spell === undefined) return false;
		if (engine.readShelved(spell)) return true;
		if (placeOf(engine.progress, spell).state === "never") {
			this.#refuse(() => t("belongings.library.never"));
		} else if (isFailure(shelve(engine.progress, spell))) {
			this.#refuse(() => t("belongings.library.gone"));
		} else {
			this.#keep(() => t("belongings.library.stored", { spell: spellName(t, spell) }), spell);
		}
		return false;
	}

	/** Puts in every grimoire of the bag and the chest, and tells about the ones that stayed. */
	storeAll(): void {
		let { engine, t } = this.#play;
		let { stayed, stored } = shelveAll(engine.progress);
		if (stored === 0) {
			let key = stayed === 0 ? ("noneCarried" as const) : ("allTwice" as const);
			this.#refuse(() => t(`belongings.library.${key}`));
			return;
		}
		let key = stayed === 0 ? ("storedAll" as const) : ("storedSome" as const);
		this.#keep(() => t(`belongings.library.${key}`));
	}

	/** Takes the book being read back to the bag; with no room there it stays, and says so. */
	takeBack(): void {
		let { engine, t } = this.#play;
		let spell = engine.reading?.spell;
		engine.closeReading();
		if (spell === undefined) return;
		if (isFailure(takeBook(engine.progress, spell))) {
			this.#refuse(() => t("belongings.library.bagFull"));
			return;
		}
		this.#keep(() => t("belongings.library.taken", { spell: spellName(t, spell) }), spell);
	}

	/** Tells that a book of the library taught its spell, which spent it. */
	tellLearned(spell: SpellId): void {
		let { t } = this.#play;
		this.#keep(() => t("belongings.library.learned", { spell: spellName(t, spell) }), spell);
	}

	/** Says why nothing changed. */
	#refuse(says: () => string): void {
		this.says = says;
		this.#play.sounds.play("refuse", 0.4);
		void this.#play.update();
	}

	/** Says, sounds and saves a change, with the pointer on the place it was in when there is one. */
	#keep(says: () => string, spell?: SpellId): void {
		this.says = says;
		this.#play.sounds.play("equip", 0.4);
		this.#play.playthrough.save();
		void this.#play.update().then(() => {
			if (spell !== undefined) pointAt(spell);
		});
	}
}
