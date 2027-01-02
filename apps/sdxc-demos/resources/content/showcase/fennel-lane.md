---
title: No. 9 Fennel Lane
headline: A personal website drawn as a house, where every room is a link whose lamp comes on and keeps its things in its own way
summary: The invented home of a writer, weekend programmer and baker, entered through an SVG cutaway of seven rooms, each with its own content model, built on @sdxc/ui.
tagline: A personal website you walk through
accent: "oklch(0.6 0.125 38)"
cover: home
shots:
  - id: home
    page: ""
    alt: The No. 9 Fennel Lane front page, a serif greeting reading Come in, the kettle's on, above an architectural cutaway of a narrow house with a shed, a garden tree and a noticeboard.
  - id: house
    page: ""
    highlight: "[data-slot=fennel-lane-house]"
    alt: The cutaway drawing of the house, attic under the roof, study and gallery on the first floor, kitchen and stairs below, the porch with a green door and the number 9, the workshop shed and the garden outside.
  - id: schedule
    page: ""
    highlight: "[data-slot=fennel-lane-schedule]"
    alt: The schedule of rooms, a numbered list in the style of an architect's drawing, each room's name as a link, what it keeps, where it sits and how many things are in it.
  - id: garden
    page: "garden"
    highlight: "[data-slot=fennel-lane-garden-map]"
    alt: The garden map on a dotted green ground, seven notes planted as circles with a sprout, bud or tree glyph, joined by dotted paths where one note links to another.
  - id: workshop
    page: "workshop"
    highlight: "[data-slot=fennel-lane-pegboard-use]"
    alt: The In daily use row of the workshop, three manila shipping tags tied to a pegboard, each with a project name, its start date and a handwritten line saying what it is.
  - id: build-log
    page: "workshop/proofing-box"
    highlight: "[data-slot=fennel-lane-build-log]"
    alt: The Proofing Box build log, four dated entries on a timeline rail, the latest marked with a hammer and the first with a parcel.
  - id: recipe
    page: "kitchen/tuesday-loaf"
    highlight: "[data-slot=fennel-lane-recipe]"
    alt: The Tuesday loaf drawn as a ruled index card with a red head rule, ingredients with bold amounts on the left and numbered steps on the right.
  - id: logbook
    page: "changes"
    highlight: "[data-slot=fennel-lane-logbook]"
    alt: The logbook grouped by month, each line a date in the margin, the room it happened in with a coloured dot, and what changed as a link.
  - id: guestbook
    page: "porch/guestbook?signed=1"
    highlight: "[data-slot=fennel-lane-guestbook]"
    alt: The guestbook as an open book, a thank-you note above the signing form on the left page and earlier signatures with handwritten names on the right.
  - id: phone
    page: ""
    viewport: phone
    alt: The front page on a phone, the greeting above the whole house drawn small with every room labelled, then the schedule of rooms as a single column.
---

No. 9 Fennel Lane is the invented personal website of Odile Brannock, who writes essays, builds small pieces of software for her street, is learning bookbinding and Portuguese, and bakes the same loaf every Tuesday. Neither she nor the lane exists. The site is a personal-site demo built from [@sdxc/ui](/pkg/ui) and [@sdxc/u](/pkg/u), and it takes the oldest metaphor for a personal website literally: it is a house. The front page is an architectural cutaway drawn in SVG, every room in it is a real link, and each room keeps its things the way that kind of thing wants to be kept.

It is the demo to read for a personal website that holds more than one kind of thing. Essays, projects, half-formed notes, recipes, photographs and archives all live here, and none of them is forced into a post. A blog is one shelf in the study; the rest of the house has its own furniture.

## The brief

A personal website should feel like visiting someone's home, not reading their feed or their résumé. The owner here is multidisciplinary on purpose: she writes, she builds software, she learns things slowly in public, and she has hobbies that produce recipes and photographs. The brief asked for the house metaphor to be literal: an illustrated house, cutaway or floor plan you can enter, rooms that each have their own atmosphere while staying one house, small delightful interactions, and conventional navigation as an accessible alternative to the spatial one.

The other constraint was that a room must not be a renamed blog category. If the study, the kitchen and the workshop all showed the same grid of cards with different headings, the house would be wallpaper over a blog. So each room started from the question of how its things are actually organised in a real house, and the content model followed from the answer.

## A house you can point at

The front page opens with a short greeting and then the drawing: a narrow brick house in section, roof cut open to show the attic, two rooms on the first floor, a kitchen and stairs on the ground floor, a porch with a green door and a brass number 9, a shed at the end of the garden, a tree, raised beds, and a noticeboard on the gatepost. It is drawn as an architect would, with hatched wall sections, floor slabs and a title block in the corner that reads "Section A–A, looking north".

![The cutaway drawing of the house, attic under the roof, study and gallery on the first floor, kitchen and stairs below, the porch with a green door and the number 9, the workshop shed and the garden outside](/showcase/fennel-lane/house.webp "Every room is an SVG link with a name; its lamp comes on when you point at it or tab to it.")

Each room is an SVG `<a>` with an accessible name that says what the room keeps, so the drawing is a working navigation for a keyboard or a screen reader as well as a mouse. Pointing at a room, or focusing it, lifts a faint dusk that sits over every room and switches on a pendant lamp that throws a cone of light to the floor. The porch door swings ajar onto a warm hall, the shed door opens, the garden tree sways, steam rises off the pot in the kitchen and dust drifts in the attic light. Under the drawing, a plaque names whichever room is lit, worked out by `:has()` from the links' own hover and focus, so none of it needs script.

All of the motion is behind `prefers-reduced-motion`. A visitor who asks for less motion still sees the lights come on and the door open; the change is simply immediate. In dark mode the drawing becomes the same house at night: a moon and stars in place of the sun, the rooms dimmer until you visit them, and the streetlamp at the end of the lane lit.

## The plain way in

Directly under the drawing is the same house as an architect's schedule of rooms: a numbered list, each room's name as a link, what it keeps, where it is ("First floor, front", "The shed at the end of the garden") and how many things are inside in the room's own unit, essays, cards, boxes or signatures. It is what a hurried visitor or a screen reader uses, and it sits in the page's reading order right after the drawing. The header carries the conventional navigation too, every room by name plus the logbook and search, collapsing into a sheet on a phone.

![The schedule of rooms, a numbered list in the style of an architect's drawing, each room's name as a link, what it keeps, where it sits and how many things are in it](/showcase/fennel-lane/schedule.webp "The schedule is the accessible twin of the drawing, in the same architectural voice.")

Every room page opens with a plate in the room's own wallpaper, its floor, its name and a welcome in the owner's voice, and on wider screens a small floor plan of the house with the current room lit and the words "You are here". The plate is the one shared shape; everything below it belongs to the room.

## Rooms with their own furniture

The garden holds notes that are still growing. Each note is a seedling, budding or evergreen, carries the date it was planted and the date it was last tended, and links to other notes inline. The garden page draws those links as a map, every note planted where it sits with a glyph for its stage and dotted paths between the notes that link to one another, then lists the notes in three beds by stage, each one a plant label on a stake. A note page underlines its links with a dotted rule and lists both its paths out and the notes that link back to it.

![The garden map on a dotted green ground, seven notes planted as circles with a sprout, bud or tree glyph, joined by dotted paths where one note links to another](/showcase/fennel-lane/garden.webp "The map is drawn from the notes' own inline links, so tending a note redraws its paths.")

The workshop sorts projects by how finished they are, not when they started: on the bench, in daily use, or shelved with a reason written down. Each project hangs on a pegboard as a manila shipping tag with a punched hole, its name, its start date and a handwritten line saying what it is. Filtering by status is a plain link, so a narrowed pegboard is an address to share.

![The In daily use row of the workshop, three manila shipping tags tied to a pegboard, each with a project name, its start date and a handwritten line saying what it is](/showcase/fennel-lane/workshop.webp "Projects hang by status, each as a tag that leans a little on its hook.")

A project page is a bench card: what it is for, what it is made of, a pull quote of what building it taught, and a build log on the [Timeline](/pkg/ui/components/timeline) from @sdxc/ui, the newest entry marked with a hammer and the first with a parcel.

![The Proofing Box build log, four dated entries on a timeline rail, the latest marked with a hammer and the first with a parcel](/showcase/fennel-lane/build-log.webp "The build log reads newest first, like a bench diary.")

The kitchen is a recipe tin with season dividers, the current season pulled to the front with an "In season now" note. A recipe is a single ruled index card with a red head rule: what to get out, with the amounts in tabular figures, and what to do, numbered. Beside it sit the dated notes from the back of the card in handwriting, because the brief's owner believes the real recipe is the record of what you changed.

![The Tuesday loaf drawn as a ruled index card with a red head rule, ingredients with bold amounts on the left and numbered steps on the right](/showcase/fennel-lane/recipe.webp "One card per recipe, with its margin notes kept beside it.")

The study shelves essays by topic, each shelf a contents page with italic dates and reading times, and leaves the newest essay open on the desk. The gallery hangs albums along the landing in moulded frames with museum wall labels, and an album page hangs its prints salon-style, wide prints across two columns and tall ones down two rows. Every photograph is drawn from a seed in the album's four colours, so no image file is fetched. The attic stacks archives as cardboard boxes labelled in marker, and opening one shows the letter tucked in the top and a packing list of what is inside and why it was put away.

## A record of the house, not its shape

The noticeboard on the gatepost is the logbook: every change in the house, newest first and grouped by month, each line a date in the margin, the room it happened in with that room's colour, and what changed as a link to where it can be seen now. It can be narrowed to one room. It exists for the visitor who comes back often and wants to know what is new, and it is deliberately the only chronological page on the site.

![The logbook grouped by month, each line a date in the margin, the room it happened in with a coloured dot, and what changed as a link](/showcase/fennel-lane/logbook.webp "The only page in date order, and it reads like a ledger by the door.")

Search reads every room at once, essays, notes, projects, recipes with their ingredients, photograph captions and attic boxes, and answers grouped by the room each thing lives in, with the matched word marked in a short snippet. It is a plain GET form, so a search is an address too.

## Signing the guestbook

The porch holds the welcome, the house rules, the note pinned to the door about what Odile is doing now, rewritten in place rather than posted, and the guestbook. The guestbook is an open book: the left page is a form built from @sdxc/ui's [TextField](/pkg/ui/components/text-field), TextArea and Button, the right page the signatures so far, each name in handwriting. The form posts to the porch, and the answer is a `303` back to the book with a thank-you, so a reload never signs twice. A blank name or line comes back with a request for it, and a honeypot field is thanked and ignored.

![The guestbook as an open book, a thank-you note above the signing form on the left page and earlier signatures with handwritten names on the right](/showcase/fennel-lane/guestbook.webp "Signing works without script and lands back on the book.")

On a phone the drawing scales as one picture and its labels grow in SVG units so they stay legible, the schedule of rooms follows as a single column, and every room's layout folds to one column without sideways scrolling.

![The front page on a phone, the greeting above the whole house drawn small with every room labelled, then the schedule of rooms as a single column](/showcase/fennel-lane/phone.webp "The whole house fits the width of a phone, with the list right under it.")

## Takes after

- [Maggie Appleton's site](https://maggieappleton.com/) for the garden: notes marked by growth stage, tended dates, and links between notes treated as the structure rather than as decoration.
- [Carolyn Yoo's site](https://www.carolynyoo.com/) and her essay on [making a website feel like home](https://cyoo.substack.com/p/making-my-website-feel-like-home) for the analog textures, the handwritten touches and the idea that a personal site is a place you are invited into.
- The [Digital Home zine](https://nabiu.studio/digital-home-zine/guide) for spatial metaphors, and for the permission to let each room keep its own order.
- [Tania Rascia's site](https://www.taniarascia.com/) for treating shelves and personal collections as first-class beside technical writing.
