/**
 * English translation dictionary and the canonical source of truth for every translatable
 * string: the landing page, the sign-in and sign-out flows, each reading surface, and the
 * error copy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import landing from "~/resources/locales/landing/en";

export default {
	app: {
		name: "Reader",
	},

	landing,

	auth: {
		error: {
			title: "Sign-in failed",
			missingIdToken:
				"The identity provider answered without an ID token, so nobody was signed in.",
			generic: "Something went wrong while signing you in. Try again.",
		},
		dev: {
			title: "Development sign-in",
			description:
				"Signs you in as {$name} ({$email}), a seeded reader who follows real feeds. The first sign-in fetches those feeds, so it takes a few seconds.",
			cta: "Sign in as the seed reader",
			link: "Development sign-in",
		},
	},

	logout: {
		title: "Sign out",
		cta: "Sign out",
	},

	/** The sidebar every signed-in page wears. */
	nav: {
		label: "Sections",
		reading: "Reading",
		saved: "Saved",
		feeds: "Feeds",
		subscriptions: "Followed feeds",
		/** The feeds a reader pinned, drawn first because that is what pinning was for. */
		pinned: "Pinned",
		/** The feeds nobody grouped and that publish almost nothing, drawn last. */
		quiet: "Quiet",
		openSidebar: "Show feeds and search",
		settings: "Settings",
		account: "Your account",
		/** Links to the person's account at the identity provider. */
		manageAccount: "Manage account",
		logout: "Sign out",
		/** Jumps past the sidebar to the page's own content, for a keyboard. */
		skip: "Skip to your posts",
		closeSidebar: "Close feeds and search",
		/** The rail toggle; checked means the sidebar is drawn as icons only. */
		collapse: "Collapse sidebar",
		help: "Help",
		folders: "Folders",
		/** The region toasts appear in, and each toast's close button. */
		toasts: "Notifications",
		dismiss: "Dismiss",
		/** The ⌘K palette that jumps to any feed, folder or place in the app. */
		palette: {
			title: "Go to",
			open: "Go to a feed or folder",
			trigger: "Go to…",
			placeholder: "Find a feed, folder or page…",
			recent: "Recent",
			noResults: "Nothing matches",
			noResultsHint: "Search your posts from the box at the top instead.",
			results: "\\{count\\} results",
			back: "Back",
			close: "Close",
			places: "Places",
		},
	},

	/** The box the sidebar searches every followed feed's posts from. */
	search: {
		label: "Search your posts",
		placeholder: "What are you looking for?",
	},

	/** The keys the reading surfaces are worked with, and the panel that lists them. */
	shortcuts: {
		open: "Keyboard shortcuts",
		description: "Press a key while reading. Typing in a field leaves every key alone.",
		close: "Close",
		/** Joins two keys that do the same thing. */
		or: "or",
		/** Said when the next-unread key finds nothing further down the list. */
		noUnread: "No unread posts below",
		groups: {
			reading: "Reading",
			feeds: "Feeds",
			general: "General",
			other: "More",
		},
		keys: {
			nextPost: "Next post",
			previousPost: "Previous post",
			nextUnread: "Next unread post",
			openPost: "Open the post",
			markRead: "Mark as read or unread",
			savePost: "Save the post, or stop saving it",
			checkFeeds: "Check every feed",
			nextFeed: "Next feed",
			previousFeed: "Previous feed",
			search: "Search your posts",
			help: "Show these shortcuts",
		},
	},

	/** Shared by both timelines, which offer the same way through a long list of posts. */
	/**
	 * Reading one post on its own page: what the feed gave, and the article behind the
	 * link when the reader's plan carries fetching it.
	 */
	post: {
		notFound: {
			title: "That post is not here",
			description: "It may have aged out of your timeline, or it was never yours.",
			back: "Back to your queue",
		},
		/** Where the post came from, said above the article as a link to the original. */
		source: "From {$feed}",
		original: "Open the original",
		back: "Back to {$feed}",
		/** What a save actually keeps, said on the control rather than discovered in two years. */
		saveKeeps:
			"Saving keeps the title, the excerpt and the link. When the site goes, the link goes.",
		article: {
			heading: "The article",
			pending: "Fetching the article\u2026",
			/** Every one of these leaves the excerpt and the link exactly where they were. */
			refused: "This site does not allow reading here.",
			timeout: "This page took too long to read.",
			empty: "There is nothing to read here.",
			/** Said to a reader whose plan does not carry fetching the article. */
			upgrade: "Reading articles in place is part of the paid plan.",
			/** Who the article is by, printed under its own heading. */
			byline: "By {$byline}",
		},

		/** The episode or the clip the post came with, played by the browser's own element. */
		media: {
			label: "Play this post's audio or video",
			unsupported: "Your browser cannot play this file.",
			download: "Open it directly.",
		},
	},

	timeline: {
		newer: "Newer posts",
		older: "Older posts",
		markRead: "Mark as read",
		markUnread: "Mark as unread",
		markFailed: "Could not be marked — try again",
		read: "Read",
		/** Keeping a post, which is the one thing here no rule that deletes a post reaches. */
		save: "Save",
		unsave: "Remove from saved",
		saveFailed: "Could not be saved — try again",
		/** Said where a save was refused outright, which is a shelf with no room left on it. */
		saveFull: "Your saved posts are full — remove one to make room",
		/** That a post is being kept, for a reader who cannot see the mark it is kept with. */
		saved: "Saved",
		/** That one of the reader's own filters picked this post out as it arrived. */
		flagged: "Flagged",
		openPost: "Open post",
		readHere: "Read here",
		publishedOn: "Published {$date}",
		byAuthor: "by {$author}",
		badCursor: "That page is no longer there.",
		restart: "Back to the newest",
		/**
		 * Marking a whole queue read is one sweep with no undo, so the trigger opens a
		 * prompt carrying the warning rather than acting on the first click.
		 */
		markAllRead: {
			/** Short enough for a row of controls, and still saying how far the sweep reaches. */
			submit: "Mark all read",
			title: "Mark everything read",
			confirm:
				"Mark every unread post read, across every feed you follow? Nothing here records what was unread, so this cannot be undone.",
			cancel: "Cancel",
		},
		markFeedRead: "Mark feed read",
		/** Said where the list stops, so it is known to have an end rather than to go on. */
		end: "You have reached the end.",
		markedRead:
			".input {$count :number}\n.match $count\none {{{$count} post marked read.}}\n* {{{$count} posts marked read.}}",
		nothingToMark: "There was nothing unread to mark.",
	},

	reading: {
		heading: "Reading",
		/** The same queue, narrowed to words somebody typed, which the heading says back. */
		headingFor: "Reading about “{$query}”",
		/**
		 * What the queue knows is missing from it, which is the question a reader opening it
		 * has and the one nothing here could answer before. The posts are being fetched behind
		 * the page, so the sentence says that rather than offering a button that waits for them.
		 */
		waiting:
			".input {$count :number}\n.match $count\none {{One feed has posts you have not got yet. They are arriving now.}}\n* {{{$count} feeds have posts you have not got yet. They are arriving now.}}",
		/** Which of the queue's posts the page holds, named beside the heading. */
		filter: {
			label: "Show",
			all: "All",
			unread: "Unread",
			read: "Read",
		},
		/**
		 * An empty queue reads differently under each filter: nothing published, nothing left
		 * to read, and nothing read so far are three different pieces of news.
		 */
		empty: {
			all: {
				title: "Nothing here yet",
				description: "The feeds you follow have published nothing so far.",
			},
			unread: {
				title: "You are all caught up",
				description: "Every post from every feed you follow has been read.",
			},
			read: {
				title: "Nothing read yet",
				description: "Posts collect here as you open them or mark them read.",
			},
		},
		/**
		 * A search that found nothing says so about the words rather than about the queue,
		 * and under a filter it says which of the two came up empty, since widening the
		 * filter is what a reader does next.
		 */
		found: {
			all: {
				title: "Nothing matches",
				description:
					"Search reads the title, the summary and the author of each post, not the article behind it.",
			},
			unread: {
				title: "Nothing unread matches",
				description:
					"Search reads the title, the summary and the author of each unread post. Try All.",
			},
			read: {
				title: "Nothing read matches",
				description:
					"Search reads the title, the summary and the author of each post you have read. Try All.",
			},
		},
		/**
		 * A search box holding nothing a search can run, which is said about the words, since
		 * changing them is the only thing that makes the list answer.
		 */
		refused: {
			title: "Nothing to search for",
			description:
				"Give at least one word to find, in up to {$terms} words and {$length} characters. OR between two words finds either one, and a word led by - or NOT leaves out the posts holding it.",
		},
		/**
		 * What a search page looked at, said under the list. A search that shows nothing has
		 * to name the span it covered, because the confusing failure is the one where the
		 * post exists and the search was never allowed to reach it.
		 */
		searched: {
			/** Stopped at a step, which the reader carries on from with the same link. */
			step: "Searched back to {$date}.",
			continue: "Keep searching",
			/** Stopped at the oldest post the tier lets a search reach. */
			window:
				"Searched back to {$date}. Free searches the last {$days} days. Everything you have kept is searchable on Paid.",
			/** Stopped at the oldest post stored, so there is nothing further to search. */
			archive: "Searched everything you have kept, back to {$date}.",
		},
		noFeeds: {
			title: "Nothing to read yet",
			description:
				"Paste a feed address, or the address of a site that publishes one, into the box above.",
		},
	},

	/** The queries a reader kept, which the rail draws as addresses of the queue itself. */
	searches: {
		/** Names the rail's band of kept queries. */
		label: "Saved searches",
		save: "Save this search",
		nameLabel: "Name this search",
		namePlaceholder: "What to call it",
		saved: "Search saved.",
		forget: "Forget this search",
		forgotten: "Search forgotten.",
		error: {
			invalidName: "Give the search a name of up to {$length} characters.",
			invalidQuery: "Type at least one word to find before saving the search.",
			duplicateName: "You already have a saved search by that name.",
			notFound: "That saved search is no longer there.",
			full: "You have as many saved searches as your plan keeps. Forget one to make room, or move up a plan.",
		},
	},

	/** The posts a reader asked to keep, which is the one list here nothing prunes. */
	saved: {
		title: "Saved",
		heading: "Saved",
		empty: {
			title: "Nothing saved yet",
			description:
				"Keep a post from any list and it stays here — however old it gets, and whatever the feed it came from does.",
		},
	},

	feeds: {
		/** How many of a feed's posts are waiting, said beside its name in the sidebar. */
		unread:
			".input {$count :number}\n.match $count\none {{{$count} unread}}\n* {{{$count} unread}}",

		follow: {
			label: "Feed or site address",
			placeholder: "Follow a feed or site…",
			error: {
				invalidUrl: "That is not an address this app can fetch. Use one starting http or https.",
				notFound: "Nothing at that address publishes an RSS or Atom feed.",
				unreachable: "That address could not be reached. Try again in a moment.",
				alreadyFollowing: "You already follow that feed.",
				/**
				 * The one refusal here whose sentence carries a number, because the way out is the
				 * reader's and it is a count. It names both ways out and puts neither first.
				 */
				overLimit:
					".input {$count :number}\n.match $count\none {{Your plan follows {$count} feed. Unfollow one, or move up a plan, to follow another.}}\n* {{Your plan follows {$count} feeds. Unfollow one, or move up a plan, to follow another.}}",
			},
		},

		/** Pinning a feed above the queue, from that feed's own page. */
		pin: {
			label: "Pinned feeds",
			submit: "Pin",
			remove: "Unpin",
			pinned: "Pinned above your reading.",
			unpinned: "Taken off the pinned strip.",
			full: "You have pinned as many feeds as your plan allows. Unpin one, or move up a plan, to pin another.",
			/** Said on a pinned feed with nothing waiting, which is the point of pinning it. */
			caughtUp: "Nothing new.",
		},

		show: {
			title: "Feed",
			visitSite: "Visit site",
			checked: "Checked {$date}",
			neverChecked: "Not checked yet",
			failing:
				".input {$count :number}\n.match $count\none {{The last check failed}}\n* {{The last {$count} checks failed}}",
			/** How many checks failed and what the last one recorded, read as one badge. */
			failingBecause: "{$failures} — {$reason}",
			empty: {
				title: "No posts yet",
				description: "This feed has published nothing since you started following it.",
			},
			notFound: {
				title: "Feed not found",
				description: "You do not follow a feed with that address.",
				back: "Back to your reading",
			},
		},

		/** Checking every followed feed at once, from the reading queue. */
		checkAll: {
			/** Said against the feed page's own "Check feed", so the reach of each is plain. */
			submit: "Check all",
			done: ".input {$count :number}\n.match $count\none {{Checked {$count} feed.}}\n* {{Checked {$count} feeds.}}",
			newPosts:
				".input {$count :number}\n.match $count\none {{{$count} feed had new posts.}}\n* {{{$count} feeds had new posts.}}",
			nothingNew: "No feed had anything new.",
			failed:
				".input {$count :number}\n.match $count\none {{{$count} feed could not be reached.}}\n* {{{$count} feeds could not be reached.}}",
		},

		/** Carrying subscriptions to and from another reader. */
		transfer: {
			/** Names the section on the settings page that carries subscriptions in and out. */
			legend: "Carrying your subscriptions",
			export: "Download as OPML",
			/** The ZIP of everything the reader keeps, beside the OPML-only download. */
			exportAll: "Download all your data",
			exportAllDescription:
				"Your subscriptions as OPML, the posts you kept as CSV, and both as JSON, in one ZIP.",
			exportFailed: "The export could not be assembled. Try again in a moment.",
			/** The exported document's own title, which the receiving reader shows. */
			documentTitle: "Reader subscriptions",
			import: {
				label: "OPML file",
				description: "A subscription list exported from another reader.",
				submit: "Import",
				added:
					".input {$count :number}\n.match $count\none {{Followed {$count} new feed.}}\n* {{Followed {$count} new feeds.}}",
				alreadyFollowing:
					".input {$count :number}\n.match $count\none {{{$count} was already followed.}}\n* {{{$count} were already followed.}}",
				failed:
					".input {$count :number}\n.match $count\none {{{$count} could not be retrieved.}}\n* {{{$count} could not be retrieved.}}",
				empty: "That file lists no feeds.",
				unreadable: "That file could not be read as OPML.",
				tooLarge:
					"That file is larger than this app will read. A subscription list is a few hundred kilobytes at most.",
				missing: "Choose an OPML file to import.",
				/** The feeds the plan's cap left out, said with the way past it. */
				overLimit:
					".input {$count :number}\n.match $count\none {{{$count} more was left out because your plan follows as many feeds as it allows. Move up a plan to follow it.}}\n* {{{$count} more were left out because your plan follows as many feeds as it allows. Move up a plan to follow them.}}",
			},
		},

		/**
		 * The menu holding every action on a feed that is not one of the two a reader
		 * reaches for while reading it.
		 */
		more: {
			legend: "More actions",
		},

		/** What asking for a feed to be checked on the spot reports back. */
		check: {
			submit: "Check feed",
			new: "New posts arrived.",
			none: "Nothing new since the last check.",
			failed: "That feed could not be reached just now. The next scheduled check will try again.",
		},

		/**
		 * How long this feed's posts stay in the reader's own timeline. Each span says what it
		 * is for as well as how long it holds, since the name alone is a category and the hours
		 * alone are a number: a reader choosing between them is matching the two.
		 */
		/**
		 * The one preference about privacy a reader is offered, and it exists because two
		 * readers can correctly want different answers: almost every publisher's server is
		 * indifferent to a campaign parameter, and the rare one that routes on it answers a
		 */
		linkParameters: {
			keep: "Keep link parameters",
			strip: "Strip link parameters",
			kept: "Links to this feed now open exactly as published.",
			stripped: "Tracking parameters are removed from this feed's links again.",
		},

		velocity: {
			legend: "How long these posts stay",
			/** Said inside the menu, where a reader is choosing rather than reading the page. */
			description: "Older posts leave your timeline, read or not. Saved posts always stay.",
			saved: "Saved.",
			invalid: "That is not one of the spans on offer.",
			/** What each span is for, which is the word the control wears once it is chosen. */
			name: {
				breaking: "Breaking",
				news: "News",
				article: "Articles",
				essay: "Essays",
				evergreen: "Evergreen",
			},
			/** And how long it holds, read beside the name rather than folded into it. */
			window: {
				breaking: "3 hours",
				news: "18 hours",
				article: "3 days",
				essay: "2 weeks",
				evergreen: "Forever",
			},
			/**
			 * Offered beside the control rather than acted on: a measurement is a good reason to
			 * ask a reader a question and a bad reason to delete their posts, so this says what
			 * the feed does and leaves the answer where it was.
			 */
			suggestion:
				".input {$count :number}\n.match $count\none {{This feed publishes about {$count} post a day and nothing here ever leaves. A shorter span keeps it from becoming a backlog.}}\n* {{This feed publishes about {$count} posts a day and nothing here ever leaves. A shorter span keeps it from becoming a backlog.}}",
		},

		unfollow: {
			title: "Unfollow a feed",
			submit: "Unfollow",
			/** Backs out of the prompt, leaving the feed followed. */
			cancel: "Cancel",
			confirm: "Stop following {$title}? Its posts, and what you have read of them, go with it.",
			/** The toast after unfollowing, past tense and short. */
			done: "Unfollowed {$title}",
			/** Follows the feed again from the toast; its posts return as unread. */
			followAgain: "Follow again",
		},

		/** What the last refresh of a feed recorded, shown beside a feed that is struggling. */
		status: {
			http_error: "The site answered with an error",
			network_error: "The site could not be reached",
			parse_error: "The feed could not be read",
		},
	},

	/**
	 * Named groups of subscriptions, each read as one stream. A folder is somewhere a
	 * reader goes rather than a place posts are kept, which is why nothing here talks about
	 * losing any.
	 */
	folders: {
		created: "Folder made.",
		renamed: "Folder renamed.",
		duplicate: "You already have a folder by that name.",
		invalid: "A folder needs a name.",
		/** Said to a reader whose plan carries no folders, which takes none they already have. */
		notEntitled: "Folders are part of a paid plan. The folders you have stay where they are.",

		/** The field both the naming forms type into. */
		name: {
			label: "Folder name",
			placeholder: "Name this folder…",
		},

		create: {
			legend: "Make a folder",
			submit: "New folder",
		},

		rename: {
			legend: "Rename this folder",
			submit: "Rename",
		},

		delete: {
			title: "Delete a folder",
			submit: "Delete folder",
			/** Backs out of the prompt, leaving the folder as it is. */
			cancel: "Cancel",
			/** Says what is lost, which is the filing and nothing else. */
			confirm: "Delete {$title}? Its feeds go back among the unfiled ones and keep every post.",
		},

		/** Putting one feed into a folder, from that feed's own page. */
		file: {
			legend: "Which folder this feed reads in",
			description: "Pick a folder, or name a new one.",
			/** What the control says for a feed the reader has filed nowhere. */
			none: "No folder",
			remove: "Take out of this folder",
			submit: "File",
			filed: "Filed.",
			unfiled: "Taken out of its folder.",
			gone: "That folder is no longer one of yours.",
		},

		empty: {
			title: "Nothing here yet",
			description:
				"File a feed into this folder from that feed's own page and its posts arrive here.",
		},

		notFound: {
			title: "Folder not found",
			description: "You do not have a folder with that address.",
			back: "Back to your reading",
		},
	},

	/**
	 * The labels a reader puts on the posts they kept. A label answers why something was
	 * kept, where a folder answers where a publication belongs, so nothing here talks about
	 * subscriptions and nothing here deletes a post.
	 */
	/**
	 * The rules a reader writes about what a post says, applied as posts arrive. Every
	 * sentence here is written so a rule reads as one: when the <field> of a post contains
	 * <value>, <action> it.
	 */
	rules: {
		title: "Filters",
		heading: "Filters",
		description:
			"A filter reads one part of a post, looks for a piece of text in it, and decides what happens to that post as it arrives. Filters act on what arrives from now on and leave everything already here alone.",
		/** The one surprise in the language, said where the field is chosen rather than after. */
		summaryCaveat:
			"A filter on the summary reads the first 280 characters, which is the line under the title — not the article.",
		/** Said to a reader whose plan runs no filters, which deletes none they have. */
		notEntitled: "Filters are part of a paid plan. Nothing you follow or have read changes.",
		empty: "You have no filters yet.",
		yours: "Your filters",
		/** One rule, read back as the sentence it is. */
		sentence: "When the {$field} of a post contains “{$value}”, {$action}.",
		scope: {
			all: "Every feed you follow",
			feed: "Only {$feed}",
		},
		fields: {
			legend: "Part of the post",
			title: "title",
			url: "link",
			summary: "summary",
			author: "author",
		},
		actions: {
			legend: "What happens to it",
			drop: "drop it",
			mark_read: "mark it read",
			flag: "flag it",
		},
		/** What the counters on a rule say, which is the one number that says it is working. */
		matched:
			".input {$count :number}\n.match $count\none {{Decided {$count} post.}}\n* {{Decided {$count} posts.}}",
		neverMatched: "This filter has never matched a post.",
		lastMatched: "Last matched {$date}.",
		form: {
			legend: "Add a filter",
			value: "Text to look for",
			valuePlaceholder: "Sponsored…",
			feed: "Where it applies",
			allFeeds: "Every feed you follow",
			submit: "Add filter",
			update: "Save changes",
			delete: "Delete filter",
		},
		/** The preview, which is the whole of what looks backwards and writes nothing. */
		preview: {
			legend: "What this would have caught",
			submit: "Preview",
			result:
				".input {$count :number}\n.match $count\none {{{$count} of your newest {$scanned} posts matches.}}\n* {{{$count} of your newest {$scanned} posts match.}}",
			none: "None of your newest {$scanned} posts match. Check the part of the post you chose and the spelling of the text.",
			/** The one shape worth a warning: a term every post carries empties the list. */
			everything:
				"This matches every one of your newest posts. A filter that drops them all leaves a feed synchronizing into an empty timeline.",
			apply:
				".input {$count :number}\n.match $count\none {{Apply to the {$count} post above}}\n* {{Apply to the {$count} posts above}}",
			applied:
				".input {$count :number}\n.match $count\none {{{$count} post was acted on.}}\n* {{{$count} posts were acted on.}}",
		},
		notice: {
			created: "Filter added. It acts on what arrives from now on.",
			updated: "Filter saved.",
			deleted: "Filter deleted. No post was removed.",
			limit: "You have as many filters as your plan allows. Delete one to add another.",
			notEntitled: "Filters are part of a paid plan. The filters you have stay where they are.",
			invalidValue: "A filter needs text of up to 100 characters to look for.",
			invalidField: "That is not one of the parts of a post a filter can read.",
			invalidAction: "That is not one of the things a filter can do.",
			notFollowing: "That is not a feed you follow.",
			missing: "That filter is no longer one of yours.",
		},
	},

	tags: {
		created: "Label made.",
		renamed: "Label renamed.",
		duplicate: "You already have a label reading under that name.",
		invalid: "A label needs a name of up to 32 characters.",
		full: "You have as many labels as this holds. Delete one to make another.",
		/** A post carrying ten reasons to have been kept has none, which is what this says. */
		postFull: "That post already carries as many labels as one post can.",
		/** Labelling keeps the post, so a full shelf refuses the label for the same reason. */
		savedFull: "Your saved posts are full, so nothing was labelled. Remove one to make room.",
		notEntitled: "Labels are part of a paid plan. Everything you have kept stays where it is.",
		/** Labels are turned off for everybody, which takes nothing anybody has. */
		switchedOff: "Labels are turned off for now. Everything you have kept stays where it is.",
		missing: "That label is no longer one of yours.",

		/** The field both the naming forms type into. */
		name: {
			label: "Label name",
			placeholder: "Name this label…",
		},

		/** The strip of labels under a kept post, and the field that adds another. */
		strip: {
			legend: "Labels on this post",
			add: "Add a label",
			placeholder: "Label…",
			remove: "Remove",
		},

		rename: {
			legend: "Rename this label",
			submit: "Rename",
		},

		delete: {
			title: "Delete a label",
			submit: "Delete label",
			/** Backs out of the prompt, leaving the label as it is. */
			cancel: "Cancel",
			/** Says what is lost, which is the label and nothing else. */
			confirm:
				".input {$count :number}\n.match $count\none {{Delete {$name}? {$count} post stops carrying it and stays saved.}}\n* {{Delete {$name}? {$count} posts stop carrying it and stay saved.}}",
		},

		empty: {
			title: "Nothing under this label yet",
			description: "Put this label on a post from your saved posts and it arrives here.",
		},

		notFound: {
			title: "Label not found",
			description: "You do not have a label with that address.",
			back: "Back to your saved posts",
		},
	},

	items: {
		read: {
			title: "Mark as read",
			notFound: "That post is not in your reading queue.",
		},
		save: {
			title: "Save a post",
			notFound: "That post is not in your reading queue.",
			/**
			 * A full shelf is told to the reader rather than made room on, since making room
			 * would delete a post they asked to keep. The way out is theirs to choose.
			 */
			full: "You have saved as many posts as this keeps. Remove one from Saved to make room for another.",
			/** Keeping is turned off for everybody; what is already kept stays kept. */
			switchedOff:
				"Saving posts is turned off for now. Everything you have kept stays where it is.",
		},
	},

	settings: {
		title: "Settings",
		heading: "Settings",
		/**
		 * What the schedule is, rather than a choice of one: each feed's own publishing rate sets
		 * it, with the busiest band's interval interpolated. Checking a feed more often spends
		 * the bandwidth of the site publishing it, and a reader who wants a feed sooner has the
		 * check they can ask for on the feed's own page, which is what this points them at.
		 */
		cadence: {
			legend: "How your feeds are checked",
			description:
				"Each feed is checked as often as it publishes: every {$floor} for a feed posting ten times a day, daily for a quiet one, and weekly once it has been silent for a month. To see one sooner, open it and use Check feed.",
		},
		lastRefreshed: "Last checked {$date}",
		neverRefreshed: "Not checked yet",

		/**
		 * The settings area's section nav: short names for each section of this page, and the
		 * Filters page beside it, grouped by what a reader came to change.
		 */
		nav: {
			label: "Settings",
			back: "Settings",
			account: "Account",
			reading: "Reading",
			data: "Your data",
			plan: "Plan",
			profile: "Profile",
			appearance: "Appearance",
			notifications: "Notifications",
			checking: "Checking",
			filters: "Filters",
			agents: "Agents",
			transfer: "Import and export",
			/** What the phone nav says while closed on the settings page, where no one section is current. */
			jump: "Jump to a section",
		},

		/** The Filters section of the settings page, which counts the filters and links to them. */
		filters: {
			count:
				".input {$count :number}\n.match $count\none {{You have {$count} filter.}}\n* {{You have {$count} filters.}}",
			manage: "Manage filters",
		},

		/** Row labels of the transfer section, whose own copy lives with the feeds. */
		data: {
			export: "Export",
		},

		/** What belongs to the account the person signs in with, and the link to change it. */
		profile: {
			legend: "Your profile",
			label: "Name, picture, email and password",
			description:
				"They belong to the account you sign in with at auth.sergiodxa.com, so you change them there. Deleting that account also deletes everything Reader keeps for you.",
			manage: "Manage account",
		},

		/**
		 * What the reader may change about how their pages look, which is everything this app
		 * offers on the subject: a scheme and a reading face.
		 */
		appearance: {
			legend: "How your pages look",
			description:
				"Both follow you to any browser you sign in on, and both take effect on the next page.",
			theme: {
				label: "Colours",
				names: {
					system: "Follow my system",
					light: "Light",
					dark: "Dark",
				},
			},
			face: {
				label: "Reading face",
				names: {
					sans: "Sans serif",
					serif: "Serif",
				},
				hint: "The face is used for posts and articles. Menus and controls stay as they are.",
			},
			save: "Save",
			saved: "Saved.",
		},

		/**
		 * What the reader is on and what it allows, said in numbers. Nothing here counts down,
		 * because nothing expires and nothing is deleted: a countdown on a page where nothing
		 * is going to happen is urgency invented to sell.
		 */
		plan: {
			legend: "Your plan",
			current: "You are on {$plan}.",
			names: {
				free: "Free",
				paid: "Paid",
				premium: "Premium",
			},
			/** What each plan allows, as the numbers the reader is measured against. */
			allowance: "{$feeds} feeds, {$saved} saved posts, {$posts} posts kept.",
			/**
			 * What the count of posts above means for the reader. The allowance states that
			 * count rather than promising history for ever, because the object holding it has
			 * a limit, and this says what the reader gets while they are inside it.
			 */
			history: "Nothing is deleted while you are inside these numbers.",
			/**
			 * What the Paid plan adds beyond the numbers, said where a reader decides whether to
			 * pay for it. Agents are named here because they are the one thing on this plan a
			 * person may be paying for on their own.
			 */
			includes:
				"Paid also reads articles in place, runs your filters, makes folders and labels, and answers an agent through the Model Context Protocol.",
			usage:
				".input {$feeds :number}\n.input {$saved :number}\n.match $feeds $saved\none one {{You follow {$feeds} feed and have saved {$saved} post.}}\none * {{You follow {$feeds} feed and have saved {$saved} posts.}}\n* one {{You follow {$feeds} feeds and have saved {$saved} post.}}\n* * {{You follow {$feeds} feeds and have saved {$saved} posts.}}",
			usageLabel: "Usage",
			upgrade: "Move to {$plan}",
			manage: "Manage billing",
			/**
			 * The platform refused or failed to open a hosted checkout or portal. Said beside
			 * the buttons that asked for it, so the reader knows to try again rather than
			 * wondering why the page came back unchanged.
			 */
			billingFailed:
				"The payment page could not be opened just now. Nothing has been charged — try again in a moment.",
			/**
			 * A failed card is not a data event on the day it fails. The sentence says what is
			 * true — nothing has changed — and points at the page where a card is replaced.
			 */
			lapsed:
				"Your payment did not go through. Nothing has changed, and everything you follow is still here. Update your card to keep it that way.",
			/**
			 * Over a limit, stated as the two ways out and no third. Both belong to the reader,
			 * and nothing of theirs is deleted while they decide.
			 */
			over: {
				legend: "Over your plan",
				description:
					"Nothing has been deleted, and nothing will be. New additions are paused until you are back inside these numbers or on a larger plan.",
				feeds:
					".input {$count :number}\n.match $count\none {{Unfollow {$count} feed, or move up a plan.}}\n* {{Unfollow {$count} feeds, or move up a plan.}}",
				saved:
					".input {$count :number}\n.match $count\none {{Unsave {$count} post, or move up a plan.}}\n* {{Unsave {$count} posts, or move up a plan.}}",
				posts:
					".input {$count :number}\n.match $count\none {{{$count} post over what this plan holds.}}\n* {{{$count} posts over what this plan holds.}}",
				rules:
					".input {$count :number}\n.match $count\none {{{$count} rule over what this plan runs.}}\n* {{{$count} rules over what this plan runs.}}",
			},
		},
	},

	/** The page an email's unsubscribe link opens, which acts only once it is confirmed. */
	unsubscribe: {
		title: "Stop notification emails",
		description:
			"You will no longer get notification emails. Push notifications and everything else stay as they are.",
		cta: "Stop the emails",
		doneTitle: "Emails stopped",
		doneDescription:
			"No more notification emails will be sent. You can turn them back on in Settings.",
		invalidTitle: "This link does not work",
		invalidDescription:
			"It may have been copied incompletely or replaced by a newer one. You can turn emails off in Settings.",
		settings: "Go to Settings",
	},

	/**
	 * Notifications: what a scheduled check says when it finds something, how the reader is
	 * reached, and the two places they decide any of it.
	 */
	notifications: {
		/** The line a lock screen and an inbox both lead with, which is a count and nothing else. */
		title: ".input {$count :number}\n.match $count\none {{One new post}}\n* {{{$count} new posts}}",
		/** Up to three publishers by name, which is what makes the count worth tapping. */
		body: ".input {$count :number}\n.match $count\none {{From {$feeds}.}}\n* {{From {$feeds}.}}",

		email: {
			footer:
				"You are getting this because you asked to hear about some of the feeds you follow. You can change that in Settings.",
			unsubscribe: "Stop these emails.",
			listName: "Reader notifications",
		},

		legend: "Notifications",
		description:
			"When a check finds posts in a feed you picked, you get one notification about all of them. Nothing is ever sent about a feed you have not picked.",
		noFeeds: "No feeds are picked yet. Open a feed and turn notifications on there.",
		noChannel: "You have picked feeds and no way to be reached. Turn one on below.",

		channels: {
			legend: "How you are reached",
			push: "On the browsers you allow",
			pushHint: "Your browser will ask once. Nothing is sent until you allow it.",
			email: "By email",
			emailHint: "Sent at most once every four hours, to {$address}.",
			emailUnknown: "Sent at most once every four hours.",
			emailLocked: "Email comes with the Premium plan.",
			save: "Save",
			saved: "Saved.",
			notEntitled: "Email comes with the Premium plan, so nothing changed.",
		},

		quiet: {
			legend: "Quiet hours",
			description:
				"Nothing arrives between these hours. A notification held back is not lost: the next check outside the window carries it.",
			enabled: "Leave me alone between these hours",
			from: "From",
			to: "Until",
			hour: "{$hour}:00",
			zone: "Read in {$zone}, as your browser reported it.",
			save: "Save",
			saved: "Saved.",
		},

		devices: {
			legend: "Browsers",
			description: "Every browser you allowed. Forgetting one stops it being notified.",
			none: "No browser is registered yet.",
			allow: "Allow notifications in this browser",
			added: "Added {$date}",
			never: "Nothing delivered yet",
			delivered: "Last delivered {$date}",
			forget: "Forget",
			forgotten: "That browser will not be notified again.",
			missing: "That browser was already forgotten.",
		},

		feed: {
			legend: "Notifications",
			description:
				"Hear about this feed when a check finds something. How you are reached is set once, in Settings.",
			on: "Notify me about this feed",
			off: "Stop notifying me about this feed",
			turnedOn: "You will hear about this feed.",
			turnedOff: "You will not hear about this feed.",
			missing: "That feed could not be found.",
		},
	},

	/**
	 * What a reader is told about the agent surface: the endpoint, the tokens they mint for
	 * it, and the refusals a client reads back when one is not honoured.
	 */
	agent: {
		legend: "Agents",
		description:
			"Point an assistant at your feeds and read them without opening this app. It can list what you follow, read your queue, search it, and — if you let it — mark posts read, keep them, and follow or unfollow a feed.",
		endpoint: "The address to give a client is {$url}.",
		/** The row and the label that hold that address, wherever it is printed for copying. */
		address: "Address for your client",
		connect: "How to connect",
		locked: "Agents come with the Paid plan. Nothing you have is affected until you upgrade.",

		scopes: {
			read: "Read only",
			write: "Read and write",
		},

		mint: {
			legend: "New token",
			name: "What is this for?",
			placeholder: "Laptop assistant",
			scope: "What it may do",
			scopeHint:
				"A read token can never mark, keep, follow or unfollow anything. Choose it unless the assistant needs to act.",
			submit: "Mint a token",
		},

		minted: {
			title: "Your new token",
			heading: "Your new token",
			description: "Paste this into your client's configuration as a bearer token.",
			once: "This is the only time it is shown. Mint another if you lose it.",
			/** The label over the token itself, beside the address it is used with. */
			token: "Token",
			back: "Back to settings",
		},

		tokens: {
			none: "You have not minted a token yet.",
			revoke: "Revoke",
			revoked: "That token will not answer again.",
			missing: "That token was already revoked.",
			expires: "Expires {$date}",

			state: {
				never: "Never used",
				used: "Last used {$date}",
				revoked: "Revoked {$date}",
				expired: "Expired {$date}",
			},

			refused: {
				"invalid-name": "Give the token a name, so you can recognize it later.",
				"invalid-scope": "Choose what the token may do.",
				"token-limit": "You already hold as many tokens as this keeps. Revoke one first.",
				"not-entitled": "Agents come with the Paid plan, so nothing was minted.",
			},
		},

		page: {
			title: "Agents",
			heading: "Agents",
			description:
				"This address answers the Model Context Protocol. An assistant pointed at it can read your feeds, search them, and act on them within whatever you allow.",

			steps: {
				add: "Add this address to your assistant as a connector or an MCP server.",
				allow: "Sign in when it asks, and choose what it may do with your feeds.",
				ask: "Ask your assistant what is new, and it will read your queue rather than a browser.",
			},

			clients: {
				legend: "Which clients work",
				description:
					"Any client that speaks the Model Context Protocol over HTTP. One that cannot sign you in takes a token instead: mint it in Settings and give it to the client as a bearer token.",
				tokens: "Mint a token",
			},
		},

		refused: {
			missing:
				"Sign in to connect this tool to Reader, or give it a token minted in the reader's settings.",
			signature: "That token was not issued by this reader.",
			access: "That sign-in is not valid here. Connect the tool to Reader again.",
			unavailable: "The sign-in cannot be checked right now. Try again in a moment.",
			"unknown-reader": "This person has not used Reader yet. Signing in once at {$url} is enough.",
			"unknown-token": "That token is not one this reader holds.",
			revoked: "That token was revoked.",
			expired: "That token has expired. Mint another in the reader's settings.",
			tier: "Agents come with the Paid plan. Upgrade at {$url}.",
			budget: "This tool has spent its calls for today. Try again tomorrow.",
		},
	},

	/** What stands in for a part of a page that did not load. */
	frame: {
		failed: "This part of the page did not load.",
		retry: "Reload",
	},

	/** The help pages: their chrome, the hub's routing, and the furniture every page ends with. */
	docs: {
		title: "Reader help",
		eyebrow: "Help",
		sections: {
			start: {
				title: "Get started",
				description: "Sign in, follow your first feeds, or bring them from another reader.",
			},
			read: {
				title: "Read",
				description: "Work through the queue, look after each feed, and read without the mouse.",
			},
			keep: {
				title: "Keep and organise",
				description:
					"Save posts, label them, pin feeds, file them into folders, and filter what arrives.",
			},
			find: {
				title: "Find",
				description: "Search everything you follow, and keep the searches you repeat.",
			},
			reach: {
				title: "Notifications and agents",
				description: "Hear about the feeds you pick, and let an assistant read your queue.",
			},
			account: {
				title: "Your account",
				description: "Plans and limits, how Reader looks, and taking everything with you.",
			},
			fix: {
				title: "Fix a problem",
				description:
					"A feed that will not follow or update, a search that misses, a plan you are over.",
			},
		},
		pages: {
			"getting-started": {
				title: "Start reading",
				description:
					"Sign in, follow your first feed, and read your first post, in about two minutes.",
			},
			"import-opml": {
				title: "Import from another reader",
				description:
					"Export an OPML file from your old reader and follow everything in it at once.",
			},
			feeds: {
				title: "Follow and manage feeds",
				description: "Follow a site, check it now, choose how long its posts stay, or unfollow it.",
			},
			"keyboard-shortcuts": {
				title: "Keyboard shortcuts",
				description: "Every key Reader answers while you read, and how to see them on screen.",
			},
			saving: {
				title: "Save posts",
				description:
					"Keep a post past every rule that would remove it, and find it again on Saved.",
			},
			labels: {
				title: "Label saved posts",
				description: "Put a label on what you keep, and read everything under one label as a list.",
			},
			pins: {
				title: "Pin feeds above your queue",
				description: "Keep the feeds you never want to miss in a strip at the top of Reading.",
			},
			folders: {
				title: "Group feeds into folders",
				description: "File feeds under a name and read the whole folder as one stream.",
			},
			filters: {
				title: "Filter posts as they arrive",
				description:
					"Drop, mark read or flag a post by what its title, link, summary or author says.",
			},
			search: {
				title: "Search your posts",
				description:
					"Find posts by their words, combine words with OR and minus, and save a search.",
			},
			notifications: {
				title: "Get notified about new posts",
				description: "Pick the feeds worth interrupting you for, and choose how and when you hear.",
			},
			agents: {
				title: "Connect an AI assistant",
				description:
					"Sign in from an assistant, choose what it may do, and let it read, search and act on your queue.",
			},
			plans: {
				title: "Plans and limits",
				description: "What Free, Paid and Premium each keep and do, and how to change plans.",
			},
			appearance: {
				title: "Change how Reader looks",
				description: "Choose light or dark colours and a serif or sans face for what you read.",
			},
			export: {
				title: "Export your data",
				description: "Download your subscriptions as OPML, or everything you keep as one ZIP.",
			},
			"no-feed-found": {
				title: "Reader says a site has no feed",
				description:
					"What to try when following a site's address answers that it publishes no feed.",
			},
			"feed-not-updating": {
				title: "A feed stopped updating",
				description: "Read what its last check found, check it now, and know when to wait.",
			},
			"search-missing-post": {
				title: "Search can't find a post I know is there",
				description: "Why a search stops where it does, and the three things that make it miss.",
			},
			"article-not-loading": {
				title: "The article won't load in Reader",
				description: "What each message under a post means, and how to read the piece anyway.",
			},
			"over-plan-limits": {
				title: "I'm over my plan's limits",
				description: "Nothing is deleted. What pauses, and the two ways back inside your plan.",
			},
			reading: {
				title: "Read your queue",
				description:
					"Every post from every feed, newest first: narrow it, mark it read, and open a post.",
			},
		},
		hub: {
			title: "How can we help?",
			lead: "Short guides to every part of Reader, and fixes for the problems people actually run into.",
			start: "Where should I start?",
			sections: "Browse by topic",
			topics: "Common questions",
			guides:
				".input {$count :number}\n.match $count\none {{{$count} guide}}\n* {{{$count} guides}}",
		},
		nav: {
			label: "Help pages",
			filter: "Filter pages",
			filterPlaceholder: "Filter pages",
			noResults: "No page title matches. Try a shorter word.",
			menu: "Menu",
			close: "Close menu",
			toc: "On this page",
			crumbs: "Breadcrumb",
			support: "Contact support",
			plans: "Compare plans",
		},
		page: {
			anchor: "Link to this section",
			next: "Up next",
			paid: "Available on the {#link}Paid and Premium plans{/link}.",
			premium: "Available on the {#link}Premium plan{/link}.",
			stuck: {
				title: "Still stuck?",
				body: "{#link}Write to us{/link} with what you tried and what you saw, and a person will answer.",
			},
			updated: "Last updated",
		},
		feedback: {
			question: "Was this page helpful?",
			yes: "Yes",
			no: "No",
			note: "What were you looking for? (optional)",
			send: "Send",
			thanks: "Thanks. Every answer is read.",
		},
		footer: {
			start: "Start reading",
			import: "Bring your feeds",
			plans: "Plans and limits",
			fix: "Fix a problem",
		},
		notFound: {
			eyebrow: "404",
			title: "That help page is not here",
			body: "It may have moved. These are the pages people look for most.",
			links: "Try one of these",
		},
	},

	/** The support form: the one way a reader reaches a person. */
	/** A visit from the support staff: the strip on every page, and what a visitor is refused. */
	visit: {
		banner: {
			region: "Support visit",
			message: "{$actor} from support is using Reader as {$person}. The visit ends at {$time}.",
			end: "End visit",
		},
		refused: {
			title: "Not part of this visit",
			description: "{$person} did not allow this for the support visit.",
			back: "Go back",
		},
		noPage:
			"What this person allowed opens no page of Reader, or they have not used Reader yet. Ask them to allow reading their posts.",
	},

	support: {
		title: "Contact support",
		description: "Tell us what you tried and what you saw, and a person will reply to your email.",
		name: "Name (optional)",
		email: "Email",
		emailHint: "Replies go to this address.",
		topic: "What is it about?",
		topicPlaceholder: "Choose a topic",
		topics: {
			question: "A question",
			problem: "Something is not working",
			billing: "My plan or a payment",
			idea: "An idea",
			other: "Something else",
		},
		message: "Message",
		messagePlaceholder: "What were you trying to do, and what happened instead?",
		privacy: "Leave out passwords and card details. We use what you send only to answer you.",
		send: "Send",
		from: "Writing from: {$page}",
		states: {
			sent: "Sent. A person will reply to the email address you gave.",
			another: "Send another message",
			invalid: "Check the highlighted fields and send it again.",
			failed: "Your message could not be sent. It is still here; try again in a moment.",
			rateLimited:
				"You have sent several messages in a short time. Wait a minute and send it again.",
			resubmit: "This form expired before it was sent. Your message is still here; send it again.",
		},
		errors: {
			nameLength: "Use a name of up to 100 characters.",
			emailMissing: "Enter your email address so we can reply.",
			emailInvalid: "Enter a valid email address, like name@example.com.",
			topic: "Choose what your message is about.",
			messageShort: "Write at least a sentence about what you need.",
			messageLong: "Keep your message under 5,000 characters.",
		},
	},

	notFound: {
		title: "Page not found",
		description: "The page you asked for does not exist.",
		goBackHome: "Go back home",
	},
} as const;
