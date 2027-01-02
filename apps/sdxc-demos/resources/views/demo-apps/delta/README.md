# Delta

Delta is the code-hosting demo on [demo.sdxc.dev](https://demo.sdxc.dev/delta), built from
[@sdxc/ui](https://sdxc.dev/pkg/ui). The one repository it hosts, `sdxc/delta`, is Delta
itself: the file you are reading is the README of the folder that holds Delta's screens, and
every file, commit, author and blame line you can open here is real.

Only Delta's own folder is browsable. The packages it imports, such as `@sdxc/ui` and
`@sdxc/highlight`, appear as import specifiers and nothing more.

## How a Worker shows git history

Delta runs on Cloudflare Workers, which have no filesystem and no git. So the history is read
before the Worker exists: when the site builds, a script pins the current commit, reads this
folder's files at that commit, the latest commits that touch it with their patches, and
`git blame` for every file, then writes them as JSON next to the code. Commit authors are kept
by name only, and every email is dropped. The Worker loads that JSON on the first request that
needs it and tokenizes each file once, so later requests reuse the work.

Because the data is baked at build time, each deploy shows the history up to the commit it was
built from, and a commit can never contain its own sha. The script lives outside this folder,
in [`scripts/extract-delta.ts`](https://github.com/sergiodxa/monorepo/blob/main/apps/sdxc-demos/scripts/extract-delta.ts).

## What to try

- Press `t` and type a few letters of a file name.
- Open a file, click a line number, then shift-click another to cite a range.
- Press `y` on a file to pin its address to the commit it was built from.
- Switch a file to **Blame** to see which commit last changed each line.
- Open **Actions**, then the run that is still going, and watch its job's log stream in.
- Open a failed run and follow a finding to the exact lines of this folder it cites.
- Press `g n` for the inbox, then `j` and `e` to mark notifications done without the mouse.
- Comment on an issue with `Fixes #`, pick a number from the list, mention `@mara`, then post:
  each reference links, and a number that names nothing stays plain text.
- Visit a member's profile and switch years under their contributions.
- Delete the repository in **Settings**. Nothing is lost: the toast's Undo brings it back.
