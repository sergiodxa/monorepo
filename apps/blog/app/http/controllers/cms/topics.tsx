/**
 * CMS controller for topics: lists them, and creates, edits and deletes them. A plain topic is
 * written through `ctx.models.topics`, a collection through its type's model with its metadata;
 * a refused write re-renders the form with the reason, keeping what the editor typed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { isFailure, succeeded } from "@sdxc/result";
import { slugify } from "@sdxc/strings";
import { validate, ValidationError } from "@sdxc/validate";
import { createController } from "remix/router";

import type { BlogModels } from "~/app/models";
import type { SelectTopic } from "~/database/schema";

import { flashToast } from "~/app/http/toast";
import { NewTopicQuerySchema, TopicSchema } from "~/app/http/validators/cms/topic";
import { TOPIC_TYPE_LABELS, TopicViewModel } from "~/app/http/view-models/cms/topics";
import { topicPath } from "~/app/http/view-models/topic";
import { collectionValues, isBuiltInTopic } from "~/app/models/topics";
import { CMSTopicFormView, CMSTopicsIndexView } from "~/resources/views/cms/topics";
import routes from "~/routes/web";

/** The form for a new topic, holding `values` and, after a refused save, why. */
function newForm(
	values: CMSTopicFormView.Values,
	error: string | null = null,
): CMSTopicFormView.Props {
	return {
		title: `New ${TOPIC_TYPE_LABELS[values.type].toLowerCase()}`,
		action: routes.cms.topics.create.href(),
		mode: "new",
		builtIn: false,
		values,
		error,
	};
}

/** What a refused save names first, which the form shows above its fields. */
function reason(error: ValidationError | Error): string {
	if (error instanceof ValidationError) return error.issues[0]?.message ?? error.message;
	return error.message;
}

/**
 * Creates a topic of the submitted type through the model that owns it. A collection left
 * without a query lists what is filed in it, through `collectionValues`; a typed query is
 * kept as the author wrote it.
 *
 * @param models The request's models.
 * @param values The submitted form, its slug already filled in.
 */
async function createTopic(models: BlogModels, values: TopicViewModel.Values) {
	let columns = { slug: values.slug, title: values.title, description: values.description };
	let blank = values.query.trim() === "";
	switch (values.type) {
		case "notebook": {
			let meta = TopicViewModel.notebookMeta(values);
			return models.notebooks.create(
				blank
					? collectionValues("notebook", { ...columns, meta })
					: { ...columns, query: values.query, meta },
			);
		}
		case "story": {
			let meta = TopicViewModel.storyMeta(values);
			return models.stories.create(
				blank
					? collectionValues("story", { ...columns, meta })
					: { ...columns, query: values.query, meta },
			);
		}
		case "project": {
			let meta = TopicViewModel.projectMeta(values);
			return models.projects.create(
				blank
					? collectionValues("project", { ...columns, meta })
					: { ...columns, query: values.query, meta },
			);
		}
		case "series":
			return models.series.create(
				blank ? collectionValues("series", columns) : { ...columns, query: values.query },
			);
		default:
			return models.topics.create({ ...columns, query: values.query });
	}
}

/**
 * Saves a topic's columns and, for a collection, its metadata through the model of the type
 * it was created as, whatever type the form sends.
 *
 * @param models The request's models.
 * @param topic The stored topic.
 * @param values The submitted form, its slug already filled in.
 */
async function updateTopic(models: BlogModels, topic: SelectTopic, values: TopicViewModel.Values) {
	let columns = {
		slug: values.slug,
		title: values.title,
		description: values.description,
		query: values.query,
	};
	switch (topic.type) {
		case "notebook":
			return models.notebooks.update(topic.id, {
				...columns,
				meta: TopicViewModel.notebookMeta(values),
			});
		case "story":
			return models.stories.update(topic.id, {
				...columns,
				meta: TopicViewModel.storyMeta(values),
			});
		case "project":
			return models.projects.update(topic.id, {
				...columns,
				meta: TopicViewModel.projectMeta(values),
			});
		case "series":
			return models.series.update(topic.id, columns);
		default:
			return models.topics.update(topic.id, columns);
	}
}

/**
 * A stored topic's form values, its collection metadata read through the type's model.
 *
 * @param models The request's models.
 * @param topic The stored topic.
 */
async function storedValues(
	models: BlogModels,
	topic: SelectTopic,
): Promise<CMSTopicFormView.Values> {
	switch (topic.type) {
		case "notebook":
			return TopicViewModel.values(topic, (await models.notebooks.find(topic.id))?.meta);
		case "story":
			return TopicViewModel.values(topic, (await models.stories.find(topic.id))?.meta);
		case "project":
			return TopicViewModel.values(topic, (await models.projects.find(topic.id))?.meta);
		default:
			return TopicViewModel.values(topic);
	}
}

/** CMS topic CRUD; every action answers with an HTML view or a 303 redirect. */
export default createController(routes.cms.topics, {
	middleware: [],

	actions: {
		/** Every topic by title, each with its type, public address and query. */
		async index(ctx) {
			let topics = await ctx.models.topics.findAll();
			let items = topics.map((topic) => ({
				id: topic.id,
				title: topic.title,
				path: topicPath(topic),
				query: topic.query,
				type: topic.type,
				builtIn: isBuiltInTopic(topic.slug),
				createdAt: topic.created_at,
				href: routes.cms.topics.edit.href({ id: topic.id }),
				deleteAction: routes.cms.topics.destroy.href({ id: topic.id }),
			}));
			return ctx.render(CMSTopicsIndexView, { items });
		},

		/**
		 * A blank form of the type `?type=` picks, a plain topic by default, its query prefilled
		 * from `?q=`, which "Save as topic" on `/search` sends.
		 */
		async new(ctx) {
			let query = await validate(ctx.url.searchParams, NewTopicQuerySchema);
			let q = isFailure(query) ? "" : query.data.q;
			let type = isFailure(query) ? undefined : query.data.type;
			return ctx.render(
				CMSTopicFormView,
				newForm(TopicViewModel.blank(TopicViewModel.isType(type) ? type : "topic", q)),
			);
		},

		/**
		 * A blank slug is derived from the title, and a collection with a blank query lists what
		 * is filed in it; a refused save re-renders the form with 422.
		 */
		async create(ctx) {
			let form = await validate(ctx.get(FormData), TopicSchema);
			succeeded(form, "Invalid topic form data");
			let values = { ...form.data, slug: form.data.slug.trim() || slugify(form.data.title) };

			let saved = await createTopic(ctx.models, values);
			if (isFailure(saved)) {
				return ctx.render(CMSTopicFormView, newForm(values, reason(saved.error)), { status: 422 });
			}
			flashToast(`${TOPIC_TYPE_LABELS[values.type]} created`);
			return redirect(routes.cms.topics.edit.href({ id: saved.data.id }), {
				status: redirect.Status.SeeOther,
			});
		},

		/**
		 * A kind's topic shows its slug and query read-only, a collection its type read-only
		 * with its metadata; an unknown id answers 404.
		 */
		async edit(ctx) {
			let topic = await ctx.models.topics.find(ctx.params.id);
			if (topic === null) {
				let missing = newForm(TopicViewModel.blank("topic"));
				return ctx.render(
					CMSTopicFormView,
					{ ...missing, error: "This topic does not exist." },
					{
						status: 404,
					},
				);
			}
			return ctx.render(CMSTopicFormView, {
				title: `Edit ${topic.title}`,
				action: routes.cms.topics.update.href({ id: topic.id }),
				mode: "edit",
				builtIn: isBuiltInTopic(topic.slug),
				path: topicPath(topic),
				...(isBuiltInTopic(topic.slug)
					? {}
					: { deleteAction: routes.cms.topics.destroy.href({ id: topic.id }) }),
				values: await storedValues(ctx.models, topic),
				error: null,
			});
		},

		/**
		 * Saves the form. A kind's topic writes its title and description only, whatever the
		 * form sends for its slug and query; a collection keeps its type and writes its metadata
		 * through its own model. A refused save re-renders the form with 422.
		 */
		async update(ctx) {
			let topic = await ctx.models.topics.find(ctx.params.id);
			if (topic === null) {
				return redirect(routes.cms.topics.index.href(), { status: redirect.Status.SeeOther });
			}

			let form = await validate(ctx.get(FormData), TopicSchema);
			succeeded(form, "Invalid topic form data");
			let builtIn = isBuiltInTopic(topic.slug);
			let values = {
				...form.data,
				type: topic.type,
				slug: form.data.slug.trim() || slugify(form.data.title),
			};

			let saved = builtIn
				? await ctx.models.topics.update(topic.id, {
						title: form.data.title,
						description: form.data.description,
					})
				: await updateTopic(ctx.models, topic, values);
			if (isFailure(saved)) {
				return ctx.render(
					CMSTopicFormView,
					{
						title: `Edit ${topic.title}`,
						action: routes.cms.topics.update.href({ id: topic.id }),
						mode: "edit",
						builtIn,
						path: topicPath(topic),
						values: { ...values, ...(builtIn ? { slug: topic.slug, query: topic.query } : {}) },
						error: reason(saved.error),
					},
					{ status: 422 },
				);
			}
			flashToast(`${TOPIC_TYPE_LABELS[topic.type]} saved`);
			return redirect(routes.cms.topics.edit.href({ id: topic.id }), {
				status: redirect.Status.SeeOther,
			});
		},

		/** Deletes an author's topic; the model refuses a kind's, which stays listed. */
		async destroy(ctx) {
			let deleted = await ctx.models.topics.delete(ctx.params.id);
			if (!isFailure(deleted)) flashToast("Topic deleted");
			return redirect(routes.cms.topics.index.href(), { status: redirect.Status.SeeOther });
		},
	},
});
