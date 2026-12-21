import { apiService } from "#services";
import { $store } from "#store";
import { VQL_Query } from "@wxn0brp/vql-client/vql";
import { editor } from "./create";
import { getQuery } from ".";

export const generatedTypes = new Map<string, string>();

export function setTsType(file: string, content: string) {
	const path = "file:///node_modules/VQL/" + file + ".d.ts";
	generatedTypes.set(file, content);
	editor.addLib(path, content);
}

function loadRawTypes() {
	return fetch("./dist/vql.d.ts")
		.then(res => res.text())
		.then(content => {
			content = content
				.replace("export {};", "")
				.replace("db: string;", "db: V_DataBasesList;")
				.replaceAll("collection: string;", "collection: V_CollectionList;")
				.replace("RelationTypes.Path", "V_RelationPaths")
				.replace("path: Path;", "path: V_RelationPaths;")
				.replace(/^(\s*)export\s+/gm, "$1")
				.replace(/^(\s*)declare namespace/gm, "$1namespace")
				.replace(/^(\s*)declare class/gm, "$1class");

			content = `
declare global {
    ${content}
}
export {};
    `;
			setTsType("raw", content);
		});
}

loadRawTypes();

export async function regenerateTypes() {
	await loadRawTypes();
	await loadAllCollections();
	setCollectionTypes();
}

export function escapeAdapterId(id: string) {
	return id.replace(/[^a-zA-Z0-9_]/g, "_");
}

function mapCollection(collection: string[]) {
	return collection.map(item => `"${item}"`).join(" | ");
}

export function setDbList(dbs: string[]) {
	setTsType("dbList", `declare type V_DataBasesList = ${mapCollection(dbs)};`);
}

setTsType("collectionList", `declare type V_CollectionList = "";`);
setTsType("query", `declare var q: VQLUQ;`);

export function setRelationPaths(
	data: [
		string,
		string,
	][],
) {
	const mapped = data
		.map(([db, collection]) => `["${db}","${collection}"]`)
		.join(" | ");
	setTsType(
		"relationPaths",
		`declare type V_RelationPaths = ${mapped || "[string, string]"};`,
	);
}

export function setTsCollectionList(adapterId: string, collections: string[]) {
	adapterId = escapeAdapterId(adapterId);
	setTsType(
		`collections_${adapterId}`,
		`declare type V_CollectionList_${adapterId} = ${mapCollection(collections)};`,
	);
}

setDbList([]);
setRelationPaths([]);

export async function loadAllCollections() {
	const relationPaths: [
		string,
		string,
	][] = [];

	const adapters = $store.adapters.get();
	for (const adapter of adapters) {
		const collections = await apiService.fetchVQL(
			`${adapter.logic_id} getCollections`,
		);

		for (const collection of collections) {
			relationPaths.push([
				adapter.logic_id,
				collection,
			]);
		}

		setTsCollectionList(adapter.logic_id, collections);
	}

	setRelationPaths(relationPaths);
}

$store.adapters.subscribe(loadAllCollections);
loadAllCollections();

let lastCollectionType = "";

export function setCollectionTypes() {
	try {
		const query = getQuery(true) as VQL_Query;
		const statement =
			query && "db" in query
				? `V_CollectionList_${escapeAdapterId(query.db)}`
				: "string";
		if (statement === lastCollectionType) return;
		lastCollectionType = statement;
		setTsType(
			"collectionList",
			`declare type V_CollectionList = ${statement};`,
		);
	} catch {}
}

let collectionTypeTimer: ReturnType<typeof setTimeout>;
qs("#editor").addEventListener("keyup", () => {
	clearTimeout(collectionTypeTimer);
	collectionTypeTimer = setTimeout(setCollectionTypes, 180);
});

function inferType(value: any): string {
	if (value === null || value === undefined) return "any";
	if (Array.isArray(value))
		return value.length ? `${inferType(value[0])}[]` : "any[]";
	if (typeof value === "object") return "Record<string, any>";
	return typeof value;
}

export function inferCollectionTypes(
	db: string,
	collection: string,
	documents: any[],
) {
	const fields = new Map<string, string>();
	for (const document of documents) {
		for (const [key, value] of Object.entries(document)) {
			const type = inferType(value);
			const previous = fields.get(key);
			fields.set(
				key,
				previous === undefined || previous === type ? type : "any",
			);
		}
	}
	const name = `V_${escapeAdapterId(db)}_${escapeAdapterId(collection)}`;
	const body = [
		...fields,
	]
		.map(([key, type]) => `\t${key}: ${type};`)
		.join("\n");
	return `declare interface ${name} {\n${body}\n}`;
}

export async function fetchCollectionSamples(db: string, collection: string) {
	return apiService.fetchVQL<any[]>({
		db,
		d: {
			find: {
				collection,
				options: {
					limit: 5,
				},
			},
		},
	} as any);
}
