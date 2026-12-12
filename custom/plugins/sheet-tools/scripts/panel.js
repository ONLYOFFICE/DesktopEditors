/* FortyOffice Pro Tools: the side panel (panel.html). */
(function (window, document) {
	var I18N = window.FO_I18N;
	var T = function (k, v) { return I18N.t(k, v); };
	var $ = function (id) { return document.getElementById(id); };
	var ctx = null;              // last context read from the editor
	var busy = false;
	var fillCancel = false;
	var lastRefresh = 0;

	// ------------------------------------------------------------ editor bridge
	// The editor keeps only one pending command callback per plugin, so commands must never overlap:
	// every call waits for the previous one.
	var queue = Promise.resolve();
	function command(code, scope, isCalc) {
		var next = queue.then(function () {
			return new Promise(function (resolve) {
				window.Asc.scope = scope;
				window.Asc.plugin.callCommand(code, false, isCalc, function (res) { resolve(res); });
			});
		});
		queue = next.catch(function () {});
		return next;
	}
	window.foCommand = command;   // for tests and debugging from the console
	function run(tool, args) {
		return command(window.FO_EDITOR_COMMAND, { tool: tool, args: args || {} }, tool !== "context" && tool !== "rows")
			.then(function (res) { return res || {}; });
	}

	function status(text, kind) {
		var el = $("status");
		el.textContent = text || "";
		el.className = "fo-status" + (kind ? " fo-status--" + kind : "") + (text ? " is-on" : "");
	}
	function errorText(res) {
		if (res.error === "exception") return T("exception", { message: res.message });
		return T(res.error, res);
	}

	// Runs a tool with the busy state, shows the result line, and re-reads the selection.
	async function tool(name, args, done) {
		if (busy) return null;
		busy = true;
		document.body.classList.add("is-busy");
		status(T("working"));
		var res;
		try {
			res = await run(name, args);
		} finally {
			busy = false;
			document.body.classList.remove("is-busy");
		}
		if (res.error) status(errorText(res), "error");
		else if (done) status(typeof done === "function" ? done(res) : T(done, res), "ok");
		else status("");
		refresh(true);
		return res;
	}

	function labels(keys) {
		var out = {};
		keys.forEach(function (k) { out[k] = T("L_" + k); });
		return out;
	}
	var header = function () { return $("opt-header").checked; };

	// ------------------------------------------------------------ selection and column pickers
	async function refresh(force) {
		var now = Date.now();
		if (!force && now - lastRefresh < 1200) return;
		lastRefresh = now;
		var res = await run("context", { maxRows: 60 });
		if (res.error) return;
		ctx = res;
		if (!ctx.address) {
			$("sel-text").textContent = T("noSelection");
		} else {
			var sel = $("sel-text");
			sel.textContent = "";
			var where = document.createElement("bdi");
			where.dir = "ltr";
			where.textContent = ctx.sheet + "!" + ctx.address;
			sel.appendChild(where);
			sel.appendChild(document.createTextNode(" · " + (ctx.rows - 1) + " " + T("rows") + " · " + ctx.cols + " " + T("cols")));
		}
		fillColumnPickers();
		var target = $("fb-target");
		if (ctx.activeCell && !target.dataset.touched) target.value = ctx.activeCell.address;
	}

	function colLabel(c) { return c.letter + " · " + c.header; }

	function fillColumnPickers() {
		var cols = (ctx && ctx.columns) || [];
		var sig = cols.map(function (c) { return c.letter + c.header + c.numeric; }).join("|");
		document.querySelectorAll("[data-columns]").forEach(function (el) {
			if (el.dataset.sig === sig) return;
			el.dataset.sig = sig;
			var kind = el.dataset.columns;
			if (el.tagName === "SELECT") {
				var prev = el.value;
				el.innerHTML = "";
				var list = cols.slice();
				var rank = function (c) { return c.numeric ? (c.date ? 1 : 2) : 0; };
				if (kind === "numeric") list.sort(function (a, b) { return rank(b) - rank(a); });
				if (kind === "text") list.sort(function (a, b) { return (a.numeric ? 1 : 0) - (b.numeric ? 1 : 0); });
				if (kind === "optional") el.appendChild(new Option(T("none"), "-1"));
				list.forEach(function (c) { el.appendChild(new Option(colLabel(c), String(c.index))); });
				if (kind === "optional") {
					// suggest a date-like column: a header that says date/تاريخ/شهر
					var dateCol = cols.filter(function (c) { return c.date; })[0] ||
						cols.filter(function (c) { return /date|تاريخ|يوم|شهر|month/i.test(c.header); })[0];
					el.value = dateCol ? String(dateCol.index) : "-1";
				}
				if (prev && Array.prototype.some.call(el.options, function (o) { return o.value === prev; })) el.value = prev;
			} else {
				var picked = {};
				el.querySelectorAll(".fo-chip.is-on").forEach(function (b) { picked[b.dataset.header] = true; });
				var hadPicks = Object.keys(picked).length > 0;
				el.innerHTML = "";
				cols.forEach(function (c) {
					if (kind === "multi-numeric" && !c.numeric) return;
					var b = document.createElement("button");
					b.className = "fo-chip";
					b.textContent = colLabel(c);
					b.dataset.index = c.index;
					b.dataset.header = c.header;
					if (picked[c.header] || (!hadPicks && kind === "multi-numeric" && !c.date && !el.querySelector(".is-on"))) b.classList.add("is-on");
					b.onclick = function () { b.classList.toggle("is-on"); };
					el.appendChild(b);
				});
			}
		});
	}
	function chips(id) {
		return Array.prototype.map.call($(id).querySelectorAll(".fo-chip.is-on"), function (b) { return +b.dataset.index; });
	}
	function num(id) { return parseInt($(id).value, 10); }

	// ------------------------------------------------------------ tabs and texts
	function translate() {
		document.documentElement.lang = I18N.lang;
		document.documentElement.dir = I18N.isRtl() ? "rtl" : "ltr";
		document.querySelectorAll("[data-t]").forEach(function (el) { el.textContent = T(el.dataset.t); });
		document.querySelectorAll("[data-ph]").forEach(function (el) { el.placeholder = T(el.dataset.ph); });
		document.querySelectorAll("[data-title]").forEach(function (el) { el.title = T(el.dataset.title); });
	}

	function showTab(name) {
		document.querySelectorAll(".fo-tab").forEach(function (b) { b.classList.toggle("is-on", b.dataset.tab === name); });
		document.querySelectorAll(".fo-page").forEach(function (p) { p.hidden = p.dataset.page !== name; });
		if (name === "claude") showClaude();
		document.querySelector(".fo-body").scrollTop = 0;
	}

	function focusCard(id) {
		var el = $(id);
		if (!el) return;
		el.scrollIntoView({ block: "start", behavior: "smooth" });
		el.classList.add("is-flash");
		setTimeout(function () { el.classList.remove("is-flash"); }, 1200);
	}

	// Messages from the toolbar / context menu (background.js).
	async function onOpenTab(msg) {
		showTab(msg.tab || "clean");
		await refresh(true);
		var a = msg.action || {};
		if (a.focus === "pivot") focusCard("card-pivot");
		if (a.focus === "dupes") focusCard("card-dupes");
		if (a.focus === "ask") { $("cl-ask").focus(); }
		if (a.run === "quickClean") tool("clean", { header: header(), ops: { trim: true, nonprint: true } }, "cleanDone");
		if (a.run === "stats") runStats(false);
	}

	// ------------------------------------------------------------ clean tab
	function bindClean() {
		$("run-clean").onclick = function () {
			var ops = {
				trim: $("c-trim").checked, nonprint: $("c-nonprint").checked, arabic: $("c-arabic").checked, taMarbuta: $("c-ta").checked,
				tashkeel: $("c-tashkeel").checked, toNumber: $("c-tonumber").checked, toDate: $("c-todate").checked,
				dateOrder: $("c-dateorder").value, fillDown: $("c-filldown").checked, digits: $("c-digits").value, caseMode: $("c-case").value
			};
			tool("clean", { header: header(), ops: ops }, "cleanDone");
		};
		$("run-dupes").onclick = function () {
			tool("removeRows", { mode: "duplicates", header: header(), cols: chips("d-cols"), caseSensitive: !$("d-ci").checked }, "removedRows");
		};
		$("run-blanks").onclick = function () { tool("removeRows", { mode: "blank", header: header() }, "removedRows"); };
		$("s-delim").onchange = function () { $("s-custom").hidden = this.value !== "custom"; };
		$("run-split").onclick = function () {
			var d = $("s-delim").value;
			if (d === "custom") d = $("s-custom").value || ",";
			tool("split", { col: num("s-col"), delim: d, header: header() }, "splitDone");
		};
		$("run-merge").onclick = function () {
			var cols = chips("m-cols");
			if (cols.length < 2) { status(T("pickTwo"), "error"); return; }
			tool("merge", { cols: cols, sep: $("m-sep").value, header: header() }, "mergeDone");
		};
		$("run-extract").onclick = function () {
			var sel = $("e-what");
			tool("extract", { col: num("e-col"), what: sel.value, label: sel.options[sel.selectedIndex].text, header: header() }, "extractDone");
		};
	}

	// ------------------------------------------------------------ analyze tab
	function fmt(n) {
		if (n === null || n === undefined || n === "") return "–";
		if (typeof n !== "number") return String(n);
		var abs = Math.abs(n);
		var digits = abs >= 1000 ? 0 : abs >= 1 ? 2 : 4;
		return n.toLocaleString("en-US", { maximumFractionDigits: digits });
	}
	async function runStats(toSheet) {
		var L = labels(["title", "count", "sum", "mean", "median", "mode", "sd", "min", "max", "q1", "q3", "skew", "blanks"]);
		L.sheet = T("L_stats");
		L.title = T("L_title");
		var res = await tool("stats", { insert: !!toSheet, labels: L }, toSheet ? function (r) { return T("sheetDone", r); } : null);
		if (!res || res.error) return;
		var out = $("stats-out");
		var items = [["stCount", res.n], ["stSum", res.sum], ["stMean", res.mean], ["stMedian", res.median], ["stMin", res.min], ["stMax", res.max],
			["stSd", res.sd], ["stMode", res.mode], ["stQ1", res.q1], ["stQ3", res.q3], ["stOutliers", res.outliers], ["stSkew", res.skew],
			["stDistinct", res.distinct], ["stBlanks", res.blanks], ["stText", res.text]];
		out.innerHTML = "";
		items.forEach(function (it) {
			var d = document.createElement("div");
			d.className = "fo-stat";
			d.innerHTML = "<span></span><b></b>";
			d.firstChild.textContent = T(it[0]);
			d.lastChild.textContent = res.n || it[0] === "stBlanks" || it[0] === "stDistinct" || it[0] === "stText" ? fmt(it[1]) : "–";
			out.appendChild(d);
		});
		out.hidden = false;
	}
	function bindAnalyze() {
		$("run-stats").onclick = function () { runStats(false); };
		$("run-stats-sheet").onclick = function () { runStats(true); };
		$("run-profile").onclick = function () {
			var L = labels(["column", "type", "filled", "blanks", "distinct", "min", "max", "top", "number", "text", "mixed", "empty"]);
			L.sheet = T("L_profile"); L.mean = T("L_mean");
			tool("profile", { labels: L }, "profileDone");
		};
		$("h-mode").onchange = function () { $("h-n").hidden = !/^(top|bottom)$/.test(this.value); };
		$("h-colors").addEventListener("click", function (e) {
			var b = e.target.closest(".fo-swatch");
			if (!b) return;
			this.querySelectorAll(".fo-swatch").forEach(function (s) { s.classList.toggle("is-on", s === b); });
		});
		$("run-highlight").onclick = function () {
			var color = $("h-colors").querySelector(".is-on").dataset.color;
			tool("highlight", { mode: $("h-mode").value, n: num("h-n"), color: color, header: header() }, "hlDone");
		};
		$("run-unhighlight").onclick = function () { tool("highlight", { mode: "clear", header: header() }, function () { return ""; }); };
		$("run-corr").onclick = function () {
			tool("correlation", { labels: { sheet: T("L_correlation") } }, function (r) {
				return T("corrDone", { sheet: r.sheet, a: r.strongest ? r.strongest.a : "-", b: r.strongest ? r.strongest.b : "-", r: r.strongest ? r.strongest.r.toFixed(2) : "-" });
			});
		};
		$("run-hist").onclick = function () {
			tool("histogram", { col: num("hi-col"), bins: num("hi-bins") || 0, labels: { sheet: T("L_histogram"), bin: T("L_bin"), from: T("L_from"), to: T("L_to"), count: T("L_count") } }, "histDone");
		};
	}

	// ------------------------------------------------------------ reports tab
	function bindReports() {
		$("run-dash").onclick = function () {
			var L = labels(["total", "average", "count", "max", "categories", "share", "ranking", "trend", "month", "source"]);
			L.sheet = T("L_dashboard"); L.title = T("L_dashTitle");
			tool("dashboard", { catCol: num("db-cat"), valCol: num("db-val"), dateCol: num("db-date"), topN: num("db-top") || 10, labels: L }, "dashDone");
		};
		$("run-pivot").onclick = function () {
			var vals = chips("p-vals"), agg = $("p-agg").value;
			if (!vals.length && agg !== "count") { status(T("noData"), "error"); return; }
			var L = labels(["total", "count", "sum", "avg", "min", "max"]);
			L.sheet = T("L_summary"); L.sum = T("aggSum"); L.avg = T("aggAvg"); L.min = T("aggMin"); L.max = T("aggMax"); L.count = T("aggCount");
			tool("groupSummary", { groupCol: num("p-group"), valueCols: vals, agg: agg, chart: $("p-chart").value || null, labels: L }, "pivotDone");
		};
		$("run-chart").onclick = function () {
			tool("chart", { type: $("ch-type").value }, function (r) { return T("chartDone", { type: r.type }); });
		};
		$("run-fmt").onclick = function () { tool("formatTable", { freeze: $("f-freeze").checked }, "fmtDone"); };
		$("run-index").onclick = function () { tool("sheetIndex", { labels: { sheet: T("L_index"), title: T("L_indexTitle") } }, "indexDone"); };
		$("run-unhide").onclick = function () { tool("unhideSheets", {}, "unhideDone"); };
	}

	// ------------------------------------------------------------ formulas tab
	var templates = window.FO_FORMULAS.templates;
	function currentTemplate() { return templates.filter(function (t) { return t.id === $("fb-template").value; })[0]; }
	function buildFormula() {
		var t = currentTemplate(), f = {};
		$("fb-fields").querySelectorAll("input").forEach(function (i) { f[i.dataset.field] = i.value; });
		$("fb-preview").value = t.build(f);
	}
	function selectionRef(kind) {
		if (!ctx || !ctx.activeCell) return "";
		if (kind === "cell") return ctx.activeCell.address;
		// the selected range (not the whole table), absolute, with the sheet name when it is another sheet
		return run("context", { expand: false, maxRows: 1 }).then(function (res) {
			if (!res.address) return "";
			return res.address.split(":").map(function (a) { return a.replace(/^([A-Z]+)(\d+)$/, "$$$1$$$2"); }).join(":");
		});
	}
	function renderTemplate() {
		var t = currentTemplate(), box = $("fb-fields");
		$("fb-help").textContent = t[I18N.lang][1];
		box.innerHTML = "";
		t.fields.forEach(function (fd) {
			var row = document.createElement("div");
			row.className = "fo-field";
			var lab = document.createElement("label");
			lab.textContent = I18N.lang === "ar" ? fd[3] : fd[2];
			var wrap = document.createElement("div");
			wrap.className = "fo-field__input";
			var input = document.createElement("input");
			input.className = "fo-input fo-mono";
			input.dir = "ltr";
			input.dataset.field = fd[0];
			input.value = fd[4];
			input.oninput = buildFormula;
			wrap.appendChild(input);
			if (fd[1] === "range" || fd[1] === "cell") {
				var pick = document.createElement("button");
				pick.className = "fo-icon-btn";
				pick.title = T("useSel");
				pick.textContent = "⤓";
				pick.onclick = async function () {
					await refresh(true);
					var ref = await selectionRef(fd[1]);
					if (ref) { input.value = ref; buildFormula(); }
				};
				wrap.appendChild(pick);
			}
			row.appendChild(lab);
			row.appendChild(wrap);
			box.appendChild(row);
		});
		buildFormula();
	}
	function bindFormulas() {
		var sel = $("fb-template");
		templates.forEach(function (t) { sel.appendChild(new Option(t[I18N.lang][0], t.id)); });
		sel.onchange = renderTemplate;
		renderTemplate();
		$("fb-target").oninput = function () { this.dataset.touched = "1"; };
		$("run-insert").onclick = function () {
			tool("insertFormula", { formula: $("fb-preview").value, address: $("fb-target").value.trim() || null }, "inserted");
		};
		$("run-audit").onclick = async function () {
			var res = await tool("audit", {}, "auditDone");
			renderAudit(res);
		};
		$("run-audit-fix").onclick = async function () {
			var res = await tool("audit", { wrap: true }, "auditFixed");
			if (res && !res.error) { $("audit-out").innerHTML = ""; this.hidden = true; }
		};
		var list = $("fn-list");
		window.FO_FORMULAS.functions.forEach(function (fn) {
			var li = document.createElement("li");
			li.innerHTML = "<code></code><span></span>";
			li.firstChild.textContent = fn.example;
			li.lastChild.textContent = fn[I18N.lang];
			li.onclick = function () { tool("insertFormula", { formula: fn.example }, "inserted"); };
			list.appendChild(li);
		});
	}
	function renderAudit(res) {
		var out = $("audit-out");
		out.innerHTML = "";
		if (!res || res.error) return;
		(res.errors || []).forEach(function (e) {
			var li = document.createElement("li");
			li.innerHTML = "<code></code><b></b><span></span>";
			li.childNodes[0].textContent = e.address;
			li.childNodes[1].textContent = e.error;
			li.childNodes[2].textContent = e.formula;
			li.onclick = function () { run("select", { address: e.address }); };
			out.appendChild(li);
		});
		$("run-audit-fix").hidden = !(res.errors && res.errors.length);
	}

	// ------------------------------------------------------------ Claude tab
	function showClaude() {
		var hasKey = !!window.FO_CLAUDE.getKey();
		$("claude-setup").hidden = hasKey;
		$("claude-main").hidden = !hasKey;
		$("cl-model").value = window.FO_CLAUDE.getModel();
	}
	function escapeHtml(s) {
		return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]; });
	}
	// Small, safe Markdown subset: code blocks, `code`, **bold**, "- " bullets, paragraphs.
	function renderMarkdown(text) {
		var parts = String(text || "").split(/```(?:\w+)?\n?([\s\S]*?)```/);
		var html = "";
		parts.forEach(function (part, i) {
			if (i % 2 === 1) { html += "<pre dir=\"ltr\">" + escapeHtml(part.trim()) + "</pre>"; return; }
			var inList = false;
			part.split(/\n/).forEach(function (line) {
				var t = escapeHtml(line).replace(/`([^`]+)`/g, "<code dir=\"ltr\">$1</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
				var bullet = /^\s*(?:[-*•]|\d+[.)])\s+/.test(line);
				if (bullet) {
					if (!inList) { html += "<ul>"; inList = true; }
					html += "<li>" + t.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "") + "</li>";
				} else {
					if (inList) { html += "</ul>"; inList = false; }
					if (line.trim()) html += "<p>" + t + "</p>";
				}
			});
			if (inList) html += "</ul>";
		});
		return html;
	}
	function claudeError(err) {
		if (err.code === "noKey") { showClaude(); return ""; }
		return T(err.code || "errGeneric", { message: err.message });
	}

	async function askClaude(question) {
		question = (question || "").trim();
		if (!question || busy) return;
		var box = $("cl-answer");
		box.hidden = false;
		box.innerHTML = "<div class=\"fo-thinking\"><span></span><span></span><span></span> " + escapeHtml(T("thinking")) + "</div>";
		busy = true;
		$("cl-run").disabled = true;
		try {
			await refresh(true);
			var res = await window.FO_CLAUDE.ask(question, ctx);
			box.innerHTML = renderMarkdown(res.answer);
			if (res.formula) {
				var f = document.createElement("div");
				f.className = "fo-formula";
				var code = document.createElement("code");
				code.dir = "ltr";
				code.textContent = res.formula;
				f.appendChild(code);
				var target = (res.target_cell || (ctx && ctx.activeCell && ctx.activeCell.address) || "").replace(/^.*!/, "").replace(/\$/g, "");
				var ins = document.createElement("button");
				ins.className = "fo-btn fo-btn--claude";
				ins.textContent = T("insertFormulaAt", { cell: target || T("activeCell") });
				ins.onclick = function () { tool("insertFormula", { formula: res.formula, address: target || null }, "inserted"); };
				var copy = document.createElement("button");
				copy.className = "fo-btn";
				copy.textContent = T("copy");
				copy.onclick = function () { navigator.clipboard && navigator.clipboard.writeText(res.formula); status(T("copied"), "ok"); };
				var acts = document.createElement("div");
				acts.className = "fo-actions";
				acts.appendChild(ins); acts.appendChild(copy);
				f.appendChild(acts);
				box.appendChild(f);
			}
			if (res.table && res.table.length > 1) {
				var tb = document.createElement("button");
				tb.className = "fo-btn";
				tb.textContent = T("tableToSheet") + " (" + (res.table.length - 1) + " " + T("rows") + ")";
				tb.onclick = function () {
					var rows = res.table.map(function (r) {
						return r.map(function (c) { var n = Number(c); return c !== "" && isFinite(n) && /^-?[\d.]+$/.test(c) ? n : c; });
					});
					tool("writeTable", { rows: rows, sheet: "Claude" }, "sheetDone");
				};
				box.appendChild(tb);
			}
		} catch (err) {
			box.innerHTML = "<p class=\"fo-error\">" + escapeHtml(claudeError(err)) + "</p>";
		} finally {
			busy = false;
			$("cl-run").disabled = false;
		}
	}

	async function fillColumn() {
		var instruction = $("fl-text").value.trim();
		if (!instruction || busy) return;
		await refresh(true);
		if (!ctx || !ctx.columns) { status(T("noSelection"), "error"); return; }
		var total = ctx.rows - 1;
		if (total < 1) { status(T("noData"), "error"); return; }
		if (total > 2000) { status(T("fillLimit"), "error"); return; }
		var headers = ctx.columns.map(function (c) { return c.header; });
		var values = new Array(total).fill(""), BATCH = 40;
		busy = true; fillCancel = false;
		$("fl-run").disabled = true; $("fl-cancel").hidden = false;
		var bar = $("fl-progress");
		bar.hidden = false;
		try {
			for (var from = 1; from <= total && !fillCancel; from += BATCH) {
				status(T("fillProgress", { done: from - 1, total: total }));
				bar.firstElementChild.style.width = Math.round(100 * (from - 1) / total) + "%";
				var chunk = await run("rows", { from: from, count: BATCH });
				var rows = (chunk.rows || []).map(function (r, i) {
					var o = {};
					headers.forEach(function (h, k) { if (r[k] !== "" && r[k] !== null && r[k] !== undefined) o[h] = r[k]; });
					return { row: from + i, values: o };
				});
				var res = await window.FO_CLAUDE.fill(instruction, rows, ctx);
				(res.results || []).forEach(function (it) {
					if (it.row >= 1 && it.row <= total) values[it.row - 1] = it.value;
				});
			}
			if (!fillCancel) {
				bar.firstElementChild.style.width = "100%";
				var out = values.map(function (v) { var n = Number(v); return v !== "" && isFinite(n) && /^-?[\d.]+$/.test(v) ? n : v; });
				busy = false;
				await tool("writeColumn", { header: $("fl-header").value || "Claude", values: out }, "fillDone");
			} else status("");
		} catch (err) {
			status(claudeError(err), "error");
		} finally {
			busy = false;
			$("fl-run").disabled = false; $("fl-cancel").hidden = true;
			setTimeout(function () { bar.hidden = true; bar.firstElementChild.style.width = "0"; }, 800);
		}
	}

	function bindClaude() {
		$("cl-save").onclick = function () {
			window.FO_CLAUDE.save($("cl-key").value, $("cl-model").value);
			$("cl-key").value = "";
			showClaude();
			if (window.FO_CLAUDE.getKey()) status(T("keySaved"), "ok");
		};
		$("cl-settings").onclick = function () {
			$("claude-setup").hidden = !$("claude-setup").hidden;
		};
		$("cl-model").onchange = function () { window.FO_CLAUDE.save(undefined, this.value); };
		$("cl-run").onclick = function () { askClaude($("cl-ask").value); };
		$("cl-ask").addEventListener("keydown", function (e) {
			if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); askClaude(this.value); }
		});
		$("cl-chips").addEventListener("click", function (e) {
			var b = e.target.closest(".fo-chip");
			if (!b) return;
			var p = b.dataset.prompt;
			if (p === "formula") {
				var a = $("cl-ask");
				a.value = T("chipFormula") + ": ";
				a.focus();
				a.setSelectionRange(a.value.length, a.value.length);
				return;
			}
			var text = T({ explain: "promptExplain", summary: "promptSummary", ideas: "promptIdeas", issues: "promptIssues" }[p]);
			$("cl-ask").value = text;
			askClaude(text);
		});
		$("fl-run").onclick = fillColumn;
		$("fl-cancel").onclick = function () { fillCancel = true; };
	}

	// ------------------------------------------------------------ theme and start
	function applyTheme(theme) {
		var dark = theme && (theme.type === "dark" || /dark|night/i.test(theme.name || ""));
		document.documentElement.dataset.theme = dark ? "dark" : "light";
	}

	window.Asc.plugin.init = function () {
		I18N.init(window.Asc.plugin.info.lang);
		translate();
		applyTheme(window.Asc.plugin.theme);
		document.querySelectorAll(".fo-tab").forEach(function (b) { b.onclick = function () { showTab(b.dataset.tab); }; });
		$("btn-refresh").onclick = function () { refresh(true); };
		bindClean(); bindAnalyze(); bindReports(); bindFormulas(); bindClaude();
		showTab("clean");
		// the panel cannot see selection changes, so it re-reads them whenever the mouse comes back
		document.addEventListener("mouseenter", function () { if (!busy) refresh(false); });
		window.addEventListener("focus", function () { if (!busy) refresh(false); });
		window.Asc.plugin.attachEvent("onOpenTab", onOpenTab);
		window.Asc.plugin.sendToPlugin("onPanelReady", {});
		refresh(true);
	};
	window.Asc.plugin.onThemeChanged = function (theme) {
		window.Asc.plugin.onThemeChangedBase(theme);
		applyTheme(theme);
	};
	window.Asc.plugin.onTranslate = function () {};
})(window, document);
