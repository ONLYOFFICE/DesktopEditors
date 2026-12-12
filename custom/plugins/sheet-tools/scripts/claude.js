/*
 * FortyOffice Pro Tools: Claude requests (Anthropic TypeScript SDK, bundled in vendor/).
 * The API key is kept in this plugin's local storage on the user's computer and is sent only to
 * api.anthropic.com. Every request asks for JSON that matches a schema (structured outputs), so the
 * panel can insert formulas, tables and column values without guessing.
 */
(function (window) {
	var KEY = "fortyoffice.claude.apiKey";
	var MODEL = "fortyoffice.claude.model";
	var DEFAULT_MODEL = "claude-opus-5-5";

	function storage() {
		try { return window.localStorage; } catch (e) { return null; }
	}

	var ASK_SCHEMA = {
		type: "object",
		properties: {
			answer: { type: "string", description: "The reply to show in the panel. Short paragraphs, '- ' bullets, **bold** and `code` only." },
			formula: { type: "string", description: "One spreadsheet formula starting with '=' when a formula is the main result, otherwise an empty string." },
			target_cell: { type: "string", description: "Best cell for that formula on the current sheet, A1 style, or an empty string." },
			table: {
				type: "array", description: "A table to put on a new sheet (first row = headers) when the user asked for a table, otherwise empty.",
				items: { type: "array", items: { type: "string" } }
			}
		},
		required: ["answer", "formula", "target_cell", "table"],
		additionalProperties: false
	};

	var FILL_SCHEMA = {
		type: "object",
		properties: {
			results: {
				type: "array",
				items: {
					type: "object",
					properties: { row: { type: "integer" }, value: { type: "string" } },
					required: ["row", "value"],
					additionalProperties: false
				}
			}
		},
		required: ["results"],
		additionalProperties: false
	};

	var SPREADSHEET_RULES = [
		"You work inside FortyOffice, a spreadsheet editor compatible with Excel (ONLYOFFICE engine).",
		"Formulas you write are inserted as-is, so: use English function names and comma argument separators, start with '=',",
		"use $ absolute references for fixed ranges, and only functions that exist in Excel 2021 (XLOOKUP, FILTER, UNIQUE, SORT, LET, TEXTJOIN, IFS, SWITCH, SUMIFS, ...).",
		"References to another sheet are written 'Sheet name'!A1. Dates are serial numbers formatted as dates.",
		"FortyOffice also has these extra functions: TAFQEET(amount,[currency]) writes an amount in Arabic words (EGP default; SAR, AED, KWD, USD, EUR),",
		"SPELLNUMBER(amount,[currency]) in English words, HIJRI(date,[style]), ARNORMALIZE(text,[taMarbuta]) for Arabic matching,",
		"LATINDIGITS(text), ARDIGITS(value), EXTRACTNUMBER(text,[n]), EXTRACTEMAIL(text).",
		"The weekend in Egypt and the Gulf is Friday and Saturday: NETWORKDAYS.INTL(start,end,7).",
		"Reply in the language of the user's question. If they write Egyptian Arabic, reply in clear Egyptian Arabic; keep formulas, function names and cell addresses in English letters."
	].join(" ");

	function describeContext(ctx) {
		if (!ctx || !ctx.columns) return "No table is selected.";
		var lines = [];
		lines.push("Workbook sheets: " + (ctx.sheets || []).join(", "));
		lines.push("Current sheet: " + ctx.sheet + ". Selected table: " + ctx.address + " (" + ctx.rows + " rows including the header row, " + ctx.cols + " columns).");
		lines.push("Columns: " + ctx.columns.map(function (c) { return c.letter + " = " + c.header + (c.numeric ? " (numbers)" : ""); }).join("; "));
		if (ctx.activeCell) {
			lines.push("Active cell: " + ctx.activeCell.address + (typeof ctx.activeCell.formula === "string" && ctx.activeCell.formula.charAt(0) === "="
				? ", formula " + ctx.activeCell.formula + ", shows " + ctx.activeCell.text
				: ", value " + JSON.stringify(ctx.activeCell.value)));
		}
		var top = parseInt(String(ctx.address).replace(/^[A-Z]+/, ""), 10) || 1;
		lines.push("First " + ctx.sample.length + " rows (row number, then cells separated by tabs; formulas shown as value {=formula}):");
		ctx.sample.forEach(function (row, i) {
			lines.push((top + i) + "\t" + row.map(function (cell) {
				if (cell && typeof cell === "object") return String(cell.v) + " {" + cell.f + "}";
				return cell === null || cell === undefined ? "" : String(cell);
			}).join("\t"));
		});
		if (ctx.rows > ctx.sample.length) lines.push("… " + (ctx.rows - ctx.sample.length) + " more rows not shown.");
		return lines.join("\n");
	}

	function ClaudeError(code, message) {
		var e = new Error(message || code);
		e.code = code;
		return e;
	}

	async function request(system, user, schema, maxTokens) {
		var key = Claude.getKey();
		if (!key) throw ClaudeError("noKey");
		var model = Claude.getModel();
		var client = new window.Anthropic({ apiKey: key, dangerouslyAllowBrowser: true, maxRetries: 2 });
		var params = {
			model: model,
			max_tokens: maxTokens || 16000,
			system: system,
			messages: [{ role: "user", content: user }],
			output_config: { effort: "medium", format: { type: "json_schema", schema: schema } }
		};
		if (model !== "claude-haiku-5-5") {
			// on a policy decline the API retries on a fallback model inside the same call
			params.betas = ["server-side-fallback-2026-07-01"];
			params.fallbacks = "default";
		}
		var response;
		try {
			response = await client.beta.messages.create(params);
		} catch (err) {
			if (err instanceof window.Anthropic.AuthenticationError || err instanceof window.Anthropic.PermissionDeniedError) throw ClaudeError("errKey");
			if (err instanceof window.Anthropic.APIConnectionError) throw ClaudeError("errNet");
			throw ClaudeError("errGeneric", err && err.message ? err.message : String(err));
		}
		if (response.stop_reason === "refusal") throw ClaudeError("errRefusal");
		var text = "";
		response.content.forEach(function (block) { if (block.type === "text") text += block.text; });
		try {
			return JSON.parse(text);
		} catch (e) {
			throw ClaudeError("errGeneric", response.stop_reason === "max_tokens" ? "the answer was too long" : "unexpected answer");
		}
	}

	var Claude = {
		getKey: function () { var s = storage(); return (s && s.getItem(KEY)) || ""; },
		getModel: function () { var s = storage(); return (s && s.getItem(MODEL)) || DEFAULT_MODEL; },
		save: function (key, model) {
			var s = storage();
			if (!s) return;
			if (key !== undefined) s.setItem(KEY, key.trim());
			if (model) s.setItem(MODEL, model);
		},
		describeContext: describeContext,

		// Free question about the selected data; may return a formula and/or a table.
		ask: function (question, ctx) {
			var system = SPREADSHEET_RULES + " The user is looking at the data below and asks a question about it. " +
				"Be concrete: refer to real column letters, headers and cell addresses from the data. " +
				"When you give a formula, put the single best formula in `formula` and the cell it belongs in `target_cell` (usually the active cell or the first empty cell next to the table), " +
				"and explain it briefly in `answer`.";
			return request(system, describeContext(ctx) + "\n\nQuestion:\n" + question, ASK_SCHEMA, 16000);
		},

		// One value per row for "fill a column". rows = [{row, values: {header: value}}].
		fill: function (instruction, rows, ctx) {
			var system = SPREADSHEET_RULES + " You fill one new spreadsheet column. For every input row, return exactly one result with the same `row` number. " +
				"`value` is the plain cell content only: no explanations, no quotes, no row numbers. Keep values short and consistent across rows " +
				"(same spelling for the same category). If a row has no usable data, return an empty string for it.";
			var user = "Table: " + ctx.sheet + "!" + ctx.address + "\nInstruction for the new column:\n" + instruction +
				"\n\nRows (JSON):\n" + JSON.stringify(rows);
			return request(system, user, FILL_SCHEMA, 16000);
		}
	};

	window.FO_CLAUDE = Claude;
})(window);
