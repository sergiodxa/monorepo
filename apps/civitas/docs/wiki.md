# Writing the wiki

The wiki at `/wiki` explains the game to the people who play it, in English and in Rioplatense Spanish. This guide says where its pages are, how a page takes its numbers from the engine, and how to write one.

## Where pages are

Each page is a Markdown file: `wiki/content/<folder>/<name>.md` in English and `wiki/content/es/<folder>/<name>.md` in Spanish, with the same name. The folder decides the page's category, so there is no `categories` field to write.

| Folder        | What goes in it                                                      |
| ------------- | -------------------------------------------------------------------- |
| `guides`      | How to start a city and keep it going, one task a page               |
| `buildings`   | One page for each building type, named as the type in `kebab-case`   |
| `city`        | Land, zones, density, development, land value, city limits           |
| `services`    | Water, sewers, power, gas, internet, waste, education, health        |
| `transport`   | Roads, traffic, buses                                                |
| `environment` | Weather, river, groundwater, pollution, noise, hazards               |
| `people`      | Population, migration, classes, qualifications, approval of the city |
| `economy`     | Work, wages, rents, shops, companies, resources, fuel                |
| `government`  | Governments, legislature, taxes, budget, debt, agreements, scenarios |
| `policies`    | One page for each subject of `POLICIES`, named as its key            |
| `technology`  | One page for each of `TECHNOLOGIES`, named as its id                 |
| `settings`    | One page for each group of `SETTINGS`, and the presets               |

A page of `buildings`, `policies`, `technology` or `settings` gets its title and its box of facts from the engine: write only the text, with no title. Every other page starts with its title:

```md
---
title: Groundwater
aliases: [Aquifers]
---
```

`aliases` are other names links may use. A name belongs to one page only.

## Numbers

Never copy a number the engine has. Ask for it, and the page follows the next change:

- `{{catalog.BUILDING_TYPES.house.capabilities.housing}}`: any number a module of `app/services/simulation/` exports, by file, constant and key.
- `{{percent taxes.SOME_RATE}}`, `{{loss …}}` and `{{gain …}}`: a share, what a multiplier takes away, and what it adds.
- `{{money …}}` and `{{price …}}`: whole money, and small money with its cents.
- `{{name buildings.house}}`, `{{lower …}}` and `{{upper …}}`: any word of `resources/locales/{en,es}.ts` by its path.
- `{{table policies.fuel-pricing}}` and `{{table settings.land}}`: the options of a policy, and the rules of a group with what each preset chooses.

When a number has to be worked out, or a page needs another table, add it to the file of its part in `app/services/wiki/areas/`, under `numbers` or `tables`, with its words in `resources/locales/wiki/{en,es}.ts`. When the engine keeps the constant to itself, add `export` in front of it and change nothing else there.

## Writing a page

- Write for a player: what they see, why it happens and what they can do about it. Say "sewage", not the name of a system or a constant.
- Start with one or two sentences that answer the question the page is opened with. Put the exact rules after, in short sections.
- Say each rule once, on its own page, and link to it from the others with `[[Title]]` or `[[Title|other words]]`. Links use the title in the language of the page.
- Leave out what the box beside the text already says, and what the game does not do.
- Rioplatense Spanish uses `vos` and is written, not translated: the same facts in the same order, in sentences a person from Buenos Aires would say. Use the game's own words, from `resources/locales/es.ts`.
- Check every claim in the code. `docs/simulation-rules.md` and `docs/world-model.md` say how each system works, and the code wins when they disagree.

The useful tags here are `<notice kind="tip">`, `<cards pages={[…]} />`, `<page-list category="Homes" columns={["cost"]} />`, `<sortable>` around a table, `<collapsible>` and `<tabs>`. A table cell keeps a link with other words by writing `\|` for its bar.

## Check it

```bash
sdxc run wiki check
```

It lists broken links, numbers nothing answers, two pages with the same name, and any building, policy, technology or group of settings without a page.
