import { adapterResultView } from "#features/adapterBody/adapterResult.view";
import { apiService } from "#services";
import { $store } from "#store";
import { parseVQLS } from "@wxn0brp/vql/cpu/string/index";
import { editor } from "./create";

editor.addCommand("ctrl+enter", () => VQL_run());
editor.addCommand("cmd+enter", () => VQL_run());

export function getQueryRaw() {
	return editor.getValue();
}

export function getQuery(silent = false, source = getQueryRaw()) {
	let code = source;

	const start = code.indexOf("=");
	if (start === -1) {
		if (!silent) alert("Invalid query. Must start with `... =`");
		return null;
	}

	const end = code.indexOf(";;");
	if (end === -1) {
		if (!silent) alert("Invalid query. Must end with `;;`");
		return null;
	}

	code = code.substring(start + 1, end);

	try {
		const query = new Function("return " + code)();
		return query;
	} catch (e) {
		if (!silent) alert("Invalid query: " + e.message);
		return null;
	}
}

export async function VQL_runSelection() {
	const selected = editor.getSelection().trim();
	if (!selected) return;
	await runQuery(getQuery(false, `q = ${selected};;`));
}

export async function VQL_run() {
	await runQuery(getQuery());
}

async function runQuery(query: any) {
	if (!query || Object.keys(query).length === 0) return;
	const started = Date.now();
	const jsonQuery = JSON.stringify(query);
	let history = $store.history.get();
	history = history.filter(q => q !== jsonQuery);
	history.push(jsonQuery);
	$store.history.set(history);

	let result: any;
	try {
		const response = await apiService.fetchVQL(query);
		result = response;
		$store.lastQuery.set({
			request: query,
			response,
			time: Date.now() - started,
		});
	} catch (error: any) {
		$store.lastQuery.set({
			request: query,
			response: null,
			time: Date.now() - started,
			error: error?.message ?? String(error),
		});
		throw error;
	}

	if (query?.d?.find || query?.d?.findOne || query?.d?.f) {
		const op = query.d.find ?? query.d.findOne ?? query.d.f;
		adapterResultView.render(result, query.db, op.collection);
	} else if (query?.r)
		adapterResultView.render(result, "r//" + query.r.path[0], query.r.path[1]);
	else if (typeof query === "string" && typeof result === "object")
		adapterResultView.render(result, "qs/", query);
	else adapterResultView.clear();

	const newCode =
		editor.getValue() +
		`\n\n//====Result====\nvar result_${Date.now()} = ` +
		JSON.stringify(result, null, 2);
	editor.setValue(newCode);
}

export function VQL_reset(ask = true) {
	if (ask) {
		if (!window.confirm("Reset query?")) return;
	}
	adapterResultView.clear();
	editor.setValue(`q = {\n\t\n};;`);
}

export function setQuery(query: string) {
	editor.setValue(query);
}

export function VQL_parse() {
	let code = getQueryRaw();

	const start = code.indexOf("=");
	if (start === -1) {
		alert("Invalid query. Must start with `... =`");
		return;
	}

	const end = code.indexOf(";;");
	if (end === -1) {
		alert("Invalid query. Must end with `;;`");
		return;
	}

	code = code.substring(start + 1, end).trim();

	if (code.startsWith("{")) {
		alert("You can't parse an VQLR object.");
		return;
	}

	console.log(code);

	try {
		const result = parseVQLS(code.slice(1, -1));
		console.log(result);
		const formatted = JSON.stringify(result, null, 2).replace(
			/"([a-zA-Z_$][a-zA-Z0-9_$]*)":/g,
			"$1:",
		);
		const newCode =
			editor.getValue() +
			`\n\n//====Parsed====\nvar parsed_${Date.now()} = ` +
			formatted;
		editor.setValue(newCode);
	} catch (e: any) {
		alert("Parse error: " + e.message);
	}
}

qs("#eb-run").on("click", VQL_run);
qs("#eb-reset").on("click", () => VQL_reset());
qs("#eb-convert").on("click", VQL_parse);
qs("#eb-format").on("click", () => editor.format());
VQL_reset(false);
