import { $store } from "#store";
import { apiService } from "#services";
import { UiComponent } from "@wxn0brp/flanker-ui";
import { VQLUQ } from "@wxn0brp/vql-client/vql";

type SortDirection = "asc" | "desc" | "original";

const PAGE_SIZE = 50;

function download(name: string, content: string, type: string) {
	const url = URL.createObjectURL(
		new Blob(
			[
				content,
			],
			{
				type,
			},
		),
	);
	const link = document.createElement("a");
	link.href = url;
	link.download = name;
	link.click();
	URL.revokeObjectURL(url);
}

function csv(data: any[]) {
	if (!data.length) return "";
	const keys = Object.keys(
		data.reduce(
			(acc, item) => ({
				...acc,
				...item,
			}),
			{},
		),
	);
	const cell = (value: any) => `"${String(value ?? "").replaceAll('"', '""')}"`;
	return [
		keys.map(cell).join(","),
		...data.map(row => keys.map(key => cell(row[key])).join(",")),
	].join("\n");
}

class AdapterResultView implements UiComponent {
	element: HTMLDivElement;
	private originalData: any[] = [];

	mount() {
		this.element = document.querySelector("#adapter-result");
		this.element.addEventListener(
			"dblclick",
			this.handleCellDblClick.bind(this),
		);
		this.element.addEventListener("click", this.handleClick.bind(this));
		this.element.addEventListener("change", event => {
			const target = event.target as HTMLInputElement;
			if (!target.matches(".ra-col")) return;
			const hidden = $store.hiddenColumns.get();
			$store.hiddenColumns.set(
				target.checked
					? hidden.filter(column => column !== target.dataset.column)
					: [
							...hidden,
							target.dataset.column!,
						],
			);
			this.render(this.originalData);
		});
	}

	getData() {
		return this.originalData;
	}

	render(
		data: any,
		adapter = $store.selectedAdapter.get(),
		collection = $store.selectedCollection.get(),
	) {
		if (!data || (Array.isArray(data) && data.length === 0)) {
			this.clear();
			return;
		}

		const items = Array.isArray(data)
			? data
			: [
					data,
				];
		const isNewData = this.originalData !== items;
		if (isNewData) {
			this.originalData = items;
			$store.tableSort.set({
				column: null,
				direction: "original",
			});
			$store.tablePage.set(0);
		}
		const sorted = this.getSortedData();
		const hidden = $store.hiddenColumns.get();
		const allHeaders = Object.keys(
			sorted.reduce(
				(acc, item) => ({
					...acc,
					...item,
				}),
				{},
			),
		);
		const headers = allHeaders.filter(key => !hidden.includes(key));
		const page = $store.tablePage.get();
		const pageItems = sorted.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

		const tbody = pageItems
			.map(row => {
				const cells = headers
					.map(h => {
						const value = row[h];
						const attrs = [
							`data-key="${h}"`,
							typeof value === "object" && value !== null
								? 'data-object="true"'
								: "",
						]
							.filter(Boolean)
							.join(" ");
						return `<td ${attrs}>${this.formatCell(value)}</td>`;
					})
					.join("");
				return `<tr data-id="${row._id ?? ""}"><td><button class="ra-delete" title="Delete">x</button></td>${cells}</tr>`;
			})
			.join("");

		const sort = $store.tableSort.get();
		const headerBody = headers
			.map(h => {
				const icon =
					sort.column === h ? (sort.direction === "asc" ? " /\\" : "\\/") : "";
				return `<th data-sort="${h}" style="cursor:pointer;user-select:none;">${h}${icon}</th>`;
			})
			.join("");

		const pages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
		this.element.innerHTML = `
<div class="result-actions">
	<button data-action="copy-json">Copy JSON</button>
	<button data-action="download-json">Download JSON</button>
	<button data-action="download-csv">Download CSV</button>
	<button data-action="add">Add row</button>
	<details class="ra-columns"><summary>Columns</summary>${allHeaders
		.map(
			h =>
				`<label><input type="checkbox" class="ra-col" data-column="${h}"${hidden.includes(h) ? "" : " checked"}>${h}</label>`,
		)
		.join("")}</details>
</div>
<h2>${adapter}/${collection}</h2>
<table>
	<thead><tr><th></th>${headerBody}</tr></thead>
	<tbody>${tbody}</tbody>
</table>
<div class="result-pages">
	<button data-page="-1"${page === 0 ? " disabled" : ""}>prev</button>
	<span>${page + 1} / ${pages}</span>
	<button data-page="1"${page >= pages - 1 ? " disabled" : ""}>next</button>
</div>
`;
	}

	formatCell(value: any): string {
		if (value === undefined || value === null) return "";
		if (typeof value === "object")
			return `<pre>${JSON.stringify(value, null, 2)}</pre>`;
		return value.toString();
	}

	clear() {
		if (!this.element) return;
		this.element.innerHTML = "";
	}

	private getSortedData(): any[] {
		const sort = $store.tableSort.get();
		if (!sort.column || sort.direction === "original") return this.originalData;
		const { column, direction } = sort;
		const multiplier = direction === "asc" ? 1 : -1;
		return [
			...this.originalData,
		].sort((a, b) => {
			const aVal = a[column];
			const bVal = b[column];
			if (aVal === null || aVal === undefined) return 1;
			if (bVal === null || bVal === undefined) return -1;
			const aNum = Number(aVal);
			const bNum = Number(bVal);
			const bothNumbers = !Number.isNaN(aNum) && !Number.isNaN(bNum);
			const comparison = bothNumbers
				? aNum - bNum
				: String(aVal).localeCompare(String(bVal), undefined, {
						numeric: true,
					});
			return comparison * multiplier;
		});
	}

	private handleClick(e: MouseEvent) {
		const target = e.target as HTMLElement;
		const action = target.closest<HTMLElement>("[data-action]")?.dataset.action;
		if (action) {
			if (action === "copy-json")
				void navigator.clipboard?.writeText(
					JSON.stringify(this.originalData, null, 2),
				);
			else if (action === "download-json")
				download(
					"result.json",
					JSON.stringify(this.originalData, null, 2),
					"application/json",
				);
			else if (action === "download-csv")
				download("result.csv", csv(this.originalData), "text/csv");
			else if (action === "add") void this.addRow();
			return;
		}
		const page = target.closest<HTMLElement>("[data-page]");
		if (page) {
			$store.tablePage.set(
				Math.max(0, $store.tablePage.get() + Number(page.dataset.page)),
			);
			this.render(this.originalData);
			return;
		}
		const del = target.closest<HTMLElement>(".ra-delete");
		if (del) {
			void this.deleteRow(del.parentElement!.dataset.id!);
			return;
		}
		const th = target.closest<HTMLElement>("th[data-sort]");
		if (!th) return;
		const column = th.dataset.sort!;
		const sort = $store.tableSort.get();
		if (sort.column === column) {
			const cycle: SortDirection[] = [
				"asc",
				"desc",
				"original",
			];
			const next = cycle[(cycle.indexOf(sort.direction) + 1) % 3];
			$store.tableSort.set(
				next === "original"
					? {
							column: null,
							direction: next,
						}
					: {
							column,
							direction: next,
						},
			);
		} else {
			$store.tableSort.set({
				column,
				direction: "asc",
			});
		}
		this.render(this.originalData);
	}

	private async addRow() {
		const text = prompt("Document JSON", "{}");
		if (!text) return;
		try {
			const data = JSON.parse(text);
			const query = {
				db: $store.selectedAdapter.get(),
				d: {
					add: {
						collection: $store.selectedCollection.get(),
						data,
					},
				},
			} as VQLUQ;
			await apiService.fetchVQL(query);
			this.render([
				...this.originalData,
				data,
			]);
		} catch (error: any) {
			alert("Failed to add row: " + error.message);
		}
	}

	private async deleteRow(id: string) {
		if (!id || !confirm("Delete this row?")) return;
		try {
			const query = {
				db: $store.selectedAdapter.get(),
				d: {
					removeOne: {
						collection: $store.selectedCollection.get(),
						search: {
							_id: id,
						},
					},
				},
			} as VQLUQ;
			await apiService.fetchVQL(query);
			const items = this.originalData.filter(item => item._id !== id);
			this.originalData = items;
			this.render(items);
		} catch (error: any) {
			alert("Failed to delete row: " + error.message);
		}
	}

	async handleCellDblClick(e: MouseEvent) {
		const td = (e.target as HTMLElement).closest("td");
		if (
			!td ||
			td.dataset.object ||
			td.querySelector("input") ||
			td.querySelector("button")
		)
			return;

		const originalValue = td.textContent;
		td.innerHTML = `<input type="text" class="edit-input" value="${originalValue}">`;
		const input = td.querySelector<HTMLInputElement>(".edit-input")!;
		input.focus();
		input.select();

		const cleanup = () => {
			input.removeEventListener("blur", save);
			input.removeEventListener("keydown", handleKey);
		};
		const save = async () => {
			cleanup();
			if (input.value === originalValue) {
				td.textContent = originalValue;
				return;
			}
			const tr = td.parentElement as HTMLTableRowElement;
			const success = await this.updateValue(
				tr.dataset.id!,
				td.dataset.key!,
				input.value,
			);
			td.textContent = success ? input.value : originalValue!;
		};
		const handleKey = (e: KeyboardEvent) => {
			if (e.key === "Enter") void save();
			else if (e.key === "Escape") {
				cleanup();
				td.textContent = originalValue;
			}
		};
		input.addEventListener("blur", save);
		input.addEventListener("keydown", handleKey);
	}

	async updateValue(id: string, key: string, value: string): Promise<boolean> {
		const query: VQLUQ = {
			db: $store.selectedAdapter.get(),
			d: {
				updateOne: {
					collection: $store.selectedCollection.get(),
					search: {
						_id: id,
					},
					updater: {
						[key]: value,
					},
				},
			},
		};
		try {
			await apiService.fetchVQL(query);
			return true;
		} catch (error) {
			console.error("Failed to update:", error);
			alert("Failed to update value.");
			return false;
		}
	}
}

export const adapterResultView = new AdapterResultView();
