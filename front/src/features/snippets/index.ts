import { editor } from "#features/editor/create";

export interface Snippet {
	name: string;
	body: string;
}

export const SNIPPETS: Snippet[] = [
	{
		name: "find",
		body: `q = {\n\tdb: "",\n\td: { find: { collection: "", search: {} } }\n};;`,
	},
	{
		name: "findOne",
		body: `q = {\n\tdb: "",\n\td: { findOne: { collection: "", search: {} } }\n};;`,
	},
	{
		name: "updateOne",
		body: `q = {\n\tdb: "",\n\td: { updateOne: { collection: "", search: {}, updater: {} } }\n};;`,
	},
	{
		name: "removeOne",
		body: `q = {\n\tdb: "",\n\td: { removeOne: { collection: "", search: {} } }\n};;`,
	},
	{
		name: "count",
		body: `q = {\n\tdb: "",\n\td: { count: { collection: "" } }\n};;`,
	},
	{
		name: "relation",
		body: `q = {\n\tr: { path: ["", ""], find: {} }\n};;`,
	},
	{
		name: "query string",
		body: `q = ";;";`,
	},
];

export function insertSnippet(snippet: Snippet) {
	const cursor = editor.getCursor();
	editor.insertText(snippet.body, cursor, cursor);
	editor.focus();
}
