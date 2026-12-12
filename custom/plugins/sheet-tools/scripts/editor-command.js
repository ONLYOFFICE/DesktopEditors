/*
 * FortyOffice Pro Tools: everything that runs INSIDE the spreadsheet editor.
 *
 * The background plugin passes this whole function to Asc.plugin.callCommand(), which
 * serializes it and runs it next to the editor's document builder API (`Api`). That is why
 * it is one self-contained function: it cannot see any other variable of the plugin. Input
 * comes in Asc.scope = { tool, args }, and the return value (plain JSON) goes back to the
 * plugin. Each call is one undo step in the editor.
 */
window.FO_EDITOR_COMMAND = function () {
	"use strict";
	var tool = Asc.scope.tool;
	var args = Asc.scope.args || {};

	// ---------------------------------------------------------------- helpers
	var AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
	var FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
	var ERRORS = ["#NULL!", "#DIV/0!", "#VALUE!", "#REF!", "#NAME?", "#NUM!", "#N/A", "#GETTING_DATA", "#SPILL!", "#CALC!"];

	function colName(c) {
		var s = "";
		c += 1;
		while (c > 0) {
			var m = (c - 1) % 26;
			s = String.fromCharCode(65 + m) + s;
			c = Math.floor((c - 1) / 26);
		}
		return s;
	}
	function addr(r, c) { return colName(c) + (r + 1); }
	function absAddr(r, c) { return "$" + colName(c) + "$" + (r + 1); }
	function quoteSheet(name) { return "'" + String(name).replace(/'/g, "''") + "'"; }
	function as2D(v, isOne) { return isOne ? [[v]] : v; }

	function isBlank(v) { return v === null || v === undefined || v === ""; }
	function isNum(v) { return typeof v === "number" && isFinite(v); }
	function isErr(v) { return typeof v === "string" && ERRORS.indexOf(v) !== -1; }

	// The work range: the selection, or the table around the active cell when only one cell
	// is selected, cut down to the used part of the sheet (so a whole-column selection is fast).
	function workRange(expand) {
		var ws = Api.GetActiveSheet();
		var sel = Api.GetSelection();
		if (!sel) return null;
		var areas = sel.GetAreas ? sel.GetAreas() : null;
		if (areas && areas.length > 1) sel = areas[0];
		if (expand !== false && sel.GetCount() === 1) {
			var region = sel.GetCurrentRegion();
			if (region) sel = region;
		}
		var used = ws.GetUsedRange();
		if (used) {
			var cut = Api.Intersect(sel, used);
			if (cut) sel = cut;
		}
		return sel;
	}

	// Position of a range without reading its cells.
	function dims(range) {
		var a = range.GetAddress(false, false, "xlA1", false).split(":");
		var p = function (x) {
			var m = /^([A-Z]+)(\d+)$/.exec(x);
			var c = 0;
			for (var i = 0; i < m[1].length; i++) c = c * 26 + (m[1].charCodeAt(i) - 64);
			return { r: +m[2] - 1, c: c - 1 };
		};
		var s = p(a[0]), e = p(a[1] || a[0]);
		return { ws: range.GetWorksheet(), r1: s.r, c1: s.c, r2: e.r, c2: e.c };
	}

	// Reads a range into a grid: values (typed), formulas, and its position on the sheet.
	function readRange(range) {
		var ws = range.GetWorksheet();
		var one = range.GetCount() === 1;
		var values = as2D(range.GetValue(), one);
		var formulas = as2D(range.GetFormula(), one);
		var r1 = range.GetRow() - 1;
		var c1 = range.GetCol() - 1;
		var rows = values.length;
		var cols = rows ? values[0].length : 0;
		var isFormula = [];
		for (var i = 0; i < rows; i++) {
			var line = [];
			for (var k = 0; k < cols; k++) {
				var f = formulas[i][k];
				line.push(typeof f === "string" && f.charAt(0) === "=" && f !== values[i][k]);
			}
			isFormula.push(line);
		}
		return {
			ws: ws, sheet: ws.GetName(), r1: r1, c1: c1, rows: rows, cols: cols,
			r2: r1 + rows - 1, c2: c1 + cols - 1,
			values: values, formulas: formulas, isFormula: isFormula,
			address: addr(r1, c1) + ":" + addr(r1 + rows - 1, c1 + cols - 1)
		};
	}

	function block(ws, r1, c1, r2, c2) {
		return ws.GetRange(addr(r1, c1) + ":" + addr(r2, c2));
	}
	function setCell(ws, r, c, v) { ws.GetRangeByNumber(r, c).SetValue(v); }

	function header(g, k) {
		var h = g.values[0][k];
		return isBlank(h) ? colName(g.c1 + k) : String(h);
	}
	// Absolute reference to the data cells (below the header) of column k, with the sheet name.
	function colRef(g, k, withHeader) {
		var top = withHeader ? g.r1 : g.r1 + 1;
		return quoteSheet(g.sheet) + "!" + absAddr(top, g.c1 + k) + ":" + absAddr(g.r2, g.c1 + k);
	}

	function newSheet(base) {
		var name = base, n = 2;
		while (Api.GetSheet(name)) name = base + " (" + (n++) + ")";
		Api.AddSheet(name);
		return Api.GetSheet(name);
	}

	function rgb(hex) {
		var n = parseInt(hex.replace("#", ""), 16);
		return Api.CreateColorFromRGB((n >> 16) & 255, (n >> 8) & 255, n & 255);
	}

	function styleHeader(range) {
		range.SetBold(true);
		range.SetFillColor(rgb("#4338CA"));
		range.SetFontColor(rgb("#FFFFFF"));
		range.SetAlignVertical("center");
	}

	// ---- text helpers
	function toLatinDigits(s) {
		return s.replace(/[٠-٩]/g, function (d) { return String(AR_DIGITS.indexOf(d)); })
			.replace(/[۰-۹]/g, function (d) { return String(FA_DIGITS.indexOf(d)); });
	}
	function toArabicDigits(s) {
		return s.replace(/[0-9]/g, function (d) { return AR_DIGITS.charAt(+d); });
	}
	function normalizeArabic(s, taMarbuta) {
		s = s.replace(/[ً-ْٰـ]/g, "")   // tashkeel and tatweel
			.replace(/[إأآٱ]/g, "ا")
			.replace(/ى/g, "ي")
			.replace(/ؤ/g, "و")
			.replace(/ئ/g, "ي");
		if (taMarbuta) s = s.replace(/ة/g, "ه");
		return s;
	}
	function properCase(s) {
		return s.toLowerCase().replace(/(^|[\s\-_'"(/.])([a-zÀ-ɏ])/g, function (m, a, b) { return a + b.toUpperCase(); });
	}
	function sentenceCase(s) {
		var t = s.toLowerCase();
		return t.replace(/(^\s*|[.!?]\s+)([a-zÀ-ɏ])/g, function (m, a, b) { return a + b.toUpperCase(); });
	}

	// "1,234.50", "(1 200)", "٣٤٥٫٥", "EGP 1,500", "15%" -> number, or null when it is not a number.
	function parseNumber(v) {
		if (isNum(v)) return v;
		if (typeof v !== "string") return null;
		var s = toLatinDigits(v).replace(/[  \s]/g, "");
		if (!s) return null;
		var neg = false, pct = false;
		if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
		if (/-$/.test(s)) { neg = true; s = s.slice(0, -1); }
		if (/%$/.test(s)) { pct = true; s = s.slice(0, -1); }
		s = s.replace(/^(?:EGP|USD|EUR|SAR|AED|KWD|LE|L\.E\.?|ج\.م\.?|جنيه|ر\.س\.?|د\.إ\.?|[$€£¥])+/i, "")
			.replace(/(?:EGP|USD|EUR|SAR|AED|KWD|LE|L\.E\.?|ج\.م\.?|جنيه|ر\.س\.?|د\.إ\.?|[$€£¥])+$/i, "");
		s = s.replace(/٬/g, ",").replace(/٫/g, ".");
		if (/^-/.test(s)) { neg = !neg; s = s.slice(1); }
		if (/^\+/.test(s)) s = s.slice(1);
		var lastComma = s.lastIndexOf(","), lastDot = s.lastIndexOf(".");
		if (lastComma > -1 && lastDot > -1 && lastComma > lastDot) s = s.replace(/\./g, "").replace(",", ".");  // 1.234,56
		else if (lastComma > -1 && lastDot === -1 && /^\d{1,3}(,\d{3})+$/.test(s) === false && /^\d+,\d{1,2}$/.test(s)) s = s.replace(",", "."); // 12,5
		else s = s.replace(/,/g, "");
		if (!/^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(s)) return null;
		var n = parseFloat(s);
		if (!isFinite(n)) return null;
		if (pct) n = n / 100;
		return neg ? -n : n;
	}

	var MONTHS = {
		jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
		"يناير": 1, "فبراير": 2, "مارس": 3, "ابريل": 4, "أبريل": 4, "إبريل": 4, "مايو": 5, "يونيو": 6, "يوليو": 7,
		"اغسطس": 8, "أغسطس": 8, "سبتمبر": 9, "اكتوبر": 10, "أكتوبر": 10, "نوفمبر": 11, "ديسمبر": 12,
		"كانون الثاني": 1, "شباط": 2, "آذار": 3, "نيسان": 4, "أيار": 5, "حزيران": 6, "تموز": 7, "آب": 8,
		"أيلول": 9, "تشرين الأول": 10, "تشرين الثاني": 11, "كانون الأول": 12
	};
	function serial(y, m, d) {
		if (y < 100) y += y < 50 ? 2000 : 1900;
		if (m < 1 || m > 12 || d < 1 || d > 31) return null;
		var t = Date.UTC(y, m - 1, d);
		var back = new Date(t);
		if (back.getUTCDate() !== d) return null;
		return Math.round((t - Date.UTC(1899, 11, 30)) / 86400000);
	}
	// Text date -> Excel serial. order = "dmy" (Egypt, default), "mdy" or "ymd".
	function parseDate(v, order) {
		if (typeof v !== "string") return null;
		var s = toLatinDigits(v).trim().replace(/\s+/g, " ");
		if (!s) return null;
		var m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[ T].*)?$/);
		if (m) return serial(+m[1], +m[2], +m[3]);
		m = s.match(/^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{2,4})(?: .*)?$/);
		if (m) {
			var a = +m[1], b = +m[2], y = +m[3];
			if (order === "mdy") return serial(y, a, b);
			if (order === "ymd") return null;
			return serial(y, b, a);
		}
		var lower = s.toLowerCase();
		for (var name in MONTHS) {
			var i = lower.indexOf(name);
			if (i === -1) continue;
			var nums = (lower.slice(0, i) + " " + lower.slice(i + name.length)).match(/\d+/g) || [];
			if (nums.length < 2) continue;
			var d, yy;
			if (nums[0].length === 4) { yy = +nums[0]; d = +nums[1]; } else { d = +nums[0]; yy = +nums[1]; }
			return serial(yy, MONTHS[name], d);
		}
		return null;
	}

	function numbersOf(list) {
		var out = [];
		for (var i = 0; i < list.length; i++) if (isNum(list[i])) out.push(list[i]);
		return out;
	}
	function quantile(sorted, p) {   // same as QUARTILE.INC / PERCENTILE.INC
		if (!sorted.length) return null;
		var h = (sorted.length - 1) * p, lo = Math.floor(h);
		return sorted[lo] + (h - lo) * ((sorted[lo + 1] !== undefined ? sorted[lo + 1] : sorted[lo]) - sorted[lo]);
	}
	function describe(nums) {
		var n = nums.length;
		if (!n) return { n: 0 };
		var sorted = nums.slice().sort(function (a, b) { return a - b; });
		var sum = 0;
		for (var i = 0; i < n; i++) sum += nums[i];
		var mean = sum / n, ss = 0, s3 = 0;
		for (i = 0; i < n; i++) { var d = nums[i] - mean; ss += d * d; s3 += d * d * d; }
		var variance = n > 1 ? ss / (n - 1) : 0, sd = Math.sqrt(variance);
		var q1 = quantile(sorted, 0.25), q3 = quantile(sorted, 0.75), iqr = q3 - q1;
		var counts = {}, mode = null, best = 1;
		for (i = 0; i < n; i++) {
			var c = (counts[nums[i]] = (counts[nums[i]] || 0) + 1);
			if (c > best) { best = c; mode = nums[i]; }
		}
		var outliers = 0;
		for (i = 0; i < n; i++) if (nums[i] < q1 - 1.5 * iqr || nums[i] > q3 + 1.5 * iqr) outliers++;
		var skew = (n > 2 && sd > 0) ? (n / ((n - 1) * (n - 2))) * (s3 / Math.pow(sd, 3)) : 0;
		return {
			n: n, sum: sum, mean: mean, median: quantile(sorted, 0.5), mode: mode, sd: sd, variance: variance,
			min: sorted[0], max: sorted[n - 1], q1: q1, q3: q3, iqr: iqr, outliers: outliers, skew: skew,
			range: sorted[n - 1] - sorted[0], cv: mean !== 0 ? sd / Math.abs(mean) : null
		};
	}
	function key(v, ci) {
		if (isBlank(v)) return "";
		var s = typeof v === "string" ? v.trim().replace(/\s+/g, " ") : String(v);
		return ci ? s.toLowerCase() : s;
	}
	function columnValues(g, k, skipHeader) {
		var out = [];
		for (var i = skipHeader ? 1 : 0; i < g.rows; i++) out.push(g.values[i][k]);
		return out;
	}
	function isNumericColumn(g, k, skipHeader) {
		var vals = columnValues(g, k, skipHeader), filled = 0, num = 0;
		for (var i = 0; i < vals.length; i++) {
			if (isBlank(vals[i])) continue;
			filled++;
			if (isNum(vals[i])) num++;
		}
		return filled > 0 && num / filled >= 0.8;
	}

	// A numeric column whose first number is formatted as a date (d, m, y in the number format).
	function isDateColumn(g, k) {
		for (var i = 1; i < Math.min(g.rows, 30); i++) {
			if (!isNum(g.values[i][k])) continue;
			var nf = String(g.ws.GetRangeByNumber(g.r1 + i, g.c1 + k).GetNumberFormat() || "");
			return /[dy]/i.test(nf.replace(/"[^"]*"|\[[^\]]*\]/g, ""));
		}
		return false;
	}

	// Deletes rows of the work range only (cells below shift up), bottom block first.
	function deleteRows(g, rowsToDelete) {
		rowsToDelete.sort(function (a, b) { return b - a; });
		var i = 0;
		while (i < rowsToDelete.length) {
			var end = rowsToDelete[i], start = end;
			while (i + 1 < rowsToDelete.length && rowsToDelete[i + 1] === start - 1) { i++; start--; }
			block(g.ws, g.r1 + start, g.c1, g.r1 + end, g.c2).Delete("up");
			i++;
		}
	}

	// Inserts `count` empty columns to the right of sheet column `afterCol`, for the rows of g only.
	function insertColumnsRight(g, afterCol, count) {
		block(g.ws, g.r1, afterCol + 1, g.r2, afterCol + count).Insert("right");
	}

	var CHART_W = 16 * 360000, CHART_H = 8.5 * 360000;   // EMU (1 cm = 360000)

	// ---------------------------------------------------------------- tools
	var TOOLS = {};

	// What the panel and Claude need to know about the current table.
	TOOLS.context = function () {
		var ws = Api.GetActiveSheet();
		var active = ws.GetActiveCell();
		var out = {
			sheet: ws.GetName(),
			sheets: Api.GetSheets().map(function (s) { return s.GetName(); }),
			activeCell: active ? {
				address: active.GetAddress(false, false, "xlA1", false),
				formula: active.GetFormula(),
				value: active.GetValue(),
				text: active.GetText()
			} : null
		};
		var r = workRange(args.expand);
		if (!r) return out;
		var dim = dims(r), maxRows = args.maxRows || 60, maxCols = 40;
		// read only the top of big tables: the panel and Claude need headers and a sample
		var g = readRange(block(dim.ws, dim.r1, dim.c1, Math.min(dim.r2, dim.r1 + maxRows - 1), Math.min(dim.c2, dim.c1 + maxCols - 1)));
		out.address = addr(dim.r1, dim.c1) + ":" + addr(dim.r2, dim.c2);
		out.rows = dim.r2 - dim.r1 + 1;
		out.cols = dim.c2 - dim.c1 + 1;
		out.columns = [];
		for (var k = 0; k < g.cols; k++) {
			var numeric = isNumericColumn(g, k, true);
			out.columns.push({ index: k, letter: colName(g.c1 + k), header: header(g, k), numeric: numeric, date: numeric && isDateColumn(g, k) });
		}
		out.sample = [];
		for (var i = 0; i < g.rows; i++) {
			var line = [];
			for (k = 0; k < g.cols; k++) line.push(g.isFormula[i][k] ? { v: g.values[i][k], f: g.formulas[i][k] } : g.values[i][k]);
			out.sample.push(line);
		}
		return out;
	};

	// Rows [from, from + count) of the work range (row 0 = header), for Claude batches.
	TOOLS.rows = function () {
		var r = workRange(true);
		if (!r) return { error: "noSelection" };
		var dim = dims(r), from = dim.r1 + (args.from | 0), to = Math.min(dim.r2, from + (args.count || 50) - 1);
		if (from > dim.r2) return { rows: [] };
		var g = readRange(block(dim.ws, from, dim.c1, to, dim.c2));
		return { rows: g.values, total: dim.r2 - dim.r1 + 1 };
	};

	// Cleans text in place. Formula cells are never touched.
	TOOLS.clean = function () {
		var r = workRange(true);
		if (!r) return { error: "noSelection" };
		var g = readRange(r), ops = args.ops || {}, changed = 0, converted = 0;
		var out = g.values.map(function (row) { return row.slice(); });
		var start = args.header ? 1 : 0;
		for (var i = start; i < g.rows; i++) {
			for (var k = 0; k < g.cols; k++) {
				if (g.isFormula[i][k]) continue;
				var v = out[i][k];
				if (typeof v !== "string") continue;
				var s = v;
				if (ops.nonprint) s = s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F​-‏‪-‮⁦-⁩﻿]/g, "").replace(/[\r\n\t]+/g, " ");
				if (ops.trim) s = s.replace(/[   ]/g, " ").replace(/\s+/g, " ").trim();
				if (ops.arabic) s = normalizeArabic(s, !!ops.taMarbuta);
				if (ops.tashkeel && !ops.arabic) s = s.replace(/[ً-ْٰـ]/g, "");
				if (ops.digits === "latin") s = toLatinDigits(s);
				if (ops.digits === "arabic") s = toArabicDigits(s);
				if (ops.caseMode === "upper") s = s.toUpperCase();
				else if (ops.caseMode === "lower") s = s.toLowerCase();
				else if (ops.caseMode === "proper") s = properCase(s);
				else if (ops.caseMode === "sentence") s = sentenceCase(s);
				var nv = s;
				if (ops.toNumber) {
					var n = parseNumber(s);
					if (n !== null) { nv = n; converted++; }
				}
				if (ops.toDate && typeof nv === "string") {
					var d = parseDate(s, ops.dateOrder || "dmy");
					if (d !== null) { nv = d; converted++; }
				}
				if (nv !== v) {
					out[i][k] = nv;
					setCell(g.ws, g.r1 + i, g.c1 + k, nv);
					if (typeof nv === "number" && ops.toDate && typeof s === "string" && parseDate(s, ops.dateOrder || "dmy") === nv) {
						g.ws.GetRangeByNumber(g.r1 + i, g.c1 + k).SetNumberFormat("dd/mm/yyyy");
					}
					changed++;
				}
			}
		}
		if (ops.fillDown) {
			for (k = 0; k < g.cols; k++) {
				var last = null;
				for (i = start; i < g.rows; i++) {
					if (g.isFormula[i][k]) { last = null; continue; }
					if (isBlank(out[i][k])) {
						if (last !== null) { setCell(g.ws, g.r1 + i, g.c1 + k, last); out[i][k] = last; changed++; }
					} else last = out[i][k];
				}
			}
		}
		return { changed: changed, converted: converted, address: g.address };
	};

	TOOLS.removeRows = function () {
		var r = workRange(true);
		if (!r) return { error: "noSelection" };
		var g = readRange(r), start = args.header ? 1 : 0, del = [], seen = {};
		var cols = (args.cols && args.cols.length) ? args.cols : null;
		for (var i = start; i < g.rows; i++) {
			var row = g.values[i];
			if (args.mode === "blank") {
				var empty = true;
				for (var k = 0; k < g.cols; k++) if (!isBlank(row[k]) || g.isFormula[i][k]) { empty = false; break; }
				if (empty) del.push(i);
			} else {
				var parts = [];
				for (k = 0; k < g.cols; k++) if (!cols || cols.indexOf(k) !== -1) parts.push(key(row[k], !args.caseSensitive));
				var id = parts.join("\u0001");
				if (seen[id]) del.push(i); else seen[id] = true;
			}
		}
		if (del.length) deleteRows(g, del);
		return { removed: del.length, kept: g.rows - start - del.length, address: g.address };
	};

	TOOLS.split = function () {
		var r = workRange(true);
		if (!r) return { error: "noSelection" };
		var g = readRange(r), k = args.col | 0, start = args.header ? 1 : 0;
		var delim = args.delim === "\\t" ? "\t" : args.delim;
		var splitter = args.delim === "space" ? /\s+/ : (args.delim === "auto" ? /\s*[,;|\/\t،؛]\s*/ : delim);
		var parts = [], maxParts = 1;
		for (var i = 0; i < g.rows; i++) {
			var v = g.values[i][k];
			if (i < start || g.isFormula[i][k] || typeof v !== "string") { parts.push(null); continue; }
			var p = v.split(splitter).map(function (x) { return x.trim(); });
			if (args.limit && p.length > args.limit) p = p.slice(0, args.limit - 1).concat([p.slice(args.limit - 1).join(typeof delim === "string" ? delim : " ")]);
			parts.push(p);
			maxParts = Math.max(maxParts, p.length);
		}
		maxParts = Math.min(maxParts, 30);
		if (maxParts < 2) return { error: "nothingToSplit" };
		insertColumnsRight(g, g.c1 + k, maxParts - 1);
		var grid = [];
		for (i = 0; i < g.rows; i++) {
			var line = [];
			for (var j = 0; j < maxParts; j++) {
				if (i < start) line.push(j === 0 ? g.values[i][k] : header(g, k) + " " + (j + 1));
				else if (parts[i] === null) line.push(j === 0 ? (g.isFormula[i][k] ? g.formulas[i][k] : g.values[i][k]) : "");
				else line.push(parts[i][j] !== undefined ? parts[i][j] : "");
			}
			grid.push(line);
		}
		block(g.ws, g.r1, g.c1 + k, g.r2, g.c1 + k + maxParts - 1).SetValue(grid);
		return { columns: maxParts, address: g.address };
	};

	TOOLS.merge = function () {
		var r = workRange(true);
		if (!r) return { error: "noSelection" };
		var g = readRange(r), cols = (args.cols || []).slice().sort(function (a, b) { return a - b; });
		if (cols.length < 2) return { error: "pickTwo" };
		var sep = args.sep === undefined ? " " : args.sep, start = args.header ? 1 : 0;
		var at = g.c1 + cols[cols.length - 1];
		insertColumnsRight(g, at, 1);
		var grid = [];
		for (var i = 0; i < g.rows; i++) {
			var bits = [];
			for (var j = 0; j < cols.length; j++) {
				var v = i < start ? header(g, cols[j]) : g.values[i][cols[j]];
				if (!isBlank(v)) bits.push(String(v));
			}
			grid.push([bits.join(sep)]);
		}
		block(g.ws, g.r1, at + 1, g.r2, at + 1).SetValue(grid);
		return { column: colName(at + 1), address: g.address };
	};

	var EXTRACT = {
		email: /[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}/,
		phone: /(?:\+|00)?[\d٠-٩][\d٠-٩\s\-()]{6,}[\d٠-٩]/,
		url: /(?:https?:\/\/|www\.)[^\s,;]+/i,
		number: /-?[\d٠-٩]+(?:[.,٫][\d٠-٩]+)*/,
		digits: null, letters: null
	};
	TOOLS.extract = function () {
		var r = workRange(true);
		if (!r) return { error: "noSelection" };
		var g = readRange(r), k = args.col | 0, what = args.what, start = args.header ? 1 : 0, found = 0;
		var at = g.c1 + k;
		insertColumnsRight(g, at, 1);
		var grid = [];
		for (var i = 0; i < g.rows; i++) {
			if (i < start) { grid.push([header(g, k) + " (" + (args.label || what) + ")"]); continue; }
			var v = g.values[i][k], s = isBlank(v) ? "" : String(v), res = "";
			if (what === "digits") res = toLatinDigits(s).replace(/[^\d]/g, "");
			else if (what === "letters") res = s.replace(/[\d٠-٩۰-۹]/g, "").replace(/[^\p{L}\s]/gu, "").replace(/\s+/g, " ").trim();
			else {
				var m = s.match(EXTRACT[what]);
				if (m) {
					res = m[0].trim();
					if (what === "number") { var n = parseNumber(res); res = n === null ? res : n; }
					if (what === "phone") res = toLatinDigits(res).replace(/[\s\-()]/g, "");
				}
			}
			if (res !== "") found++;
			grid.push([res]);
		}
		block(g.ws, g.r1, at + 1, g.r2, at + 1).SetValue(grid);
		return { found: found, column: colName(at + 1) };
	};

	TOOLS.stats = function () {
		var r = workRange(args.expand !== false);
		if (!r) return { error: "noSelection" };
		var g = readRange(r), all = [], blanks = 0, distinct = {}, nDistinct = 0, text = 0;
		for (var i = 0; i < g.rows; i++) for (var k = 0; k < g.cols; k++) {
			var v = g.values[i][k];
			if (isBlank(v)) { blanks++; continue; }
			if (!isNum(v)) text++;
			all.push(v);
			var kk = key(v, true);
			if (!distinct[kk]) { distinct[kk] = 1; nDistinct++; }
		}
		var d = describe(numbersOf(all));
		d.cells = g.rows * g.cols; d.blanks = blanks; d.distinct = nDistinct; d.text = text; d.address = g.address;
		if (args.insert) {
			var src = quoteSheet(g.sheet) + "!" + g.address.split(":").map(function (a) { return a.replace(/([A-Z]+)(\d+)/, "$$$1$$$2"); }).join(":");
			var L = args.labels;
			var rows = [
				[L.title, ""],
				[L.count, "=COUNT(" + src + ")"], [L.sum, "=SUM(" + src + ")"], [L.mean, "=AVERAGE(" + src + ")"],
				[L.median, "=MEDIAN(" + src + ")"], [L.mode, "=IFERROR(MODE.SNGL(" + src + "),\"-\")"],
				[L.sd, "=IFERROR(STDEV.S(" + src + "),0)"], [L.min, "=MIN(" + src + ")"], [L.max, "=MAX(" + src + ")"],
				[L.q1, "=QUARTILE.INC(" + src + ",1)"], [L.q3, "=QUARTILE.INC(" + src + ",3)"],
				[L.skew, "=IFERROR(SKEW(" + src + "),0)"], [L.blanks, "=COUNTBLANK(" + src + ")"]
			];
			var ws = newSheet(L.sheet);
			block(ws, 0, 0, rows.length - 1, 1).SetValue(rows);
			styleHeader(block(ws, 0, 0, 0, 1));
			block(ws, 1, 1, rows.length - 1, 1).SetNumberFormat("#,##0.00");
			ws.GetRange("B2").SetNumberFormat("#,##0");
			ws.GetRange("B" + rows.length).SetNumberFormat("#,##0");
			ws.SetColumnWidth(0, 28); ws.SetColumnWidth(1, 18);
			d.sheet = ws.GetName();
		}
		return d;
	};

	TOOLS.profile = function () {
		var r = workRange(true);
		if (!r) return { error: "noSelection" };
		var g = readRange(r), L = args.labels, out = [[L.column, L.type, L.filled, L.blanks, L.distinct, L.min, L.max, L.mean, L.top]];
		for (var k = 0; k < g.cols; k++) {
			var vals = columnValues(g, k, true), filled = 0, nums = [], txt = 0, freq = {}, top = null, topN = 0, dist = 0;
			for (var i = 0; i < vals.length; i++) {
				var v = vals[i];
				if (isBlank(v)) continue;
				filled++;
				if (isNum(v)) nums.push(v); else txt++;
				var kk = key(v, true);
				freq[kk] = (freq[kk] || 0) + 1;
				if (freq[kk] === 1) dist++;
				if (freq[kk] > topN) { topN = freq[kk]; top = v; }
			}
			var type = !filled ? L.empty : (nums.length && txt ? L.mixed : (nums.length ? L.number : L.text));
			var d = describe(nums);
			out.push([header(g, k), type, vals.length ? filled / vals.length : 0, vals.length - filled, dist,
				d.n ? d.min : "", d.n ? d.max : "", d.n ? d.mean : "", top === null ? "" : (String(top) + " (" + topN + ")")]);
		}
		var ws = newSheet(L.sheet);
		block(ws, 0, 0, out.length - 1, out[0].length - 1).SetValue(out);
		styleHeader(block(ws, 0, 0, 0, out[0].length - 1));
		block(ws, 1, 2, out.length - 1, 2).SetNumberFormat("0%");
		block(ws, 1, 5, out.length - 1, 7).SetNumberFormat("#,##0.00");
		ws.SetColumnWidth(0, 24); ws.SetColumnWidth(1, 12); ws.SetColumnWidth(8, 30);
		for (var c = 2; c < 8; c++) ws.SetColumnWidth(c, 13);
		// flag columns with many blanks or mixed types
		for (var row = 1; row < out.length; row++) {
			if (out[row][2] < 0.9) ws.GetRangeByNumber(row, 2).SetFillColor(rgb("#FDE68A"));
			if (out[row][1] === L.mixed) ws.GetRangeByNumber(row, 1).SetFillColor(rgb("#FECACA"));
		}
		return { sheet: ws.GetName(), columns: g.cols };
	};

	// Group & summarize with live SUMIFS/COUNTIFS/AVERAGEIFS formulas (a light pivot table).
	TOOLS.groupSummary = function () {
		var r = workRange(true);
		if (!r) return { error: "noSelection" };
		var g = readRange(r), gc = args.groupCol | 0, vcs = args.valueCols || [], agg = args.agg || "sum", L = args.labels;
		if (g.rows < 2) return { error: "noData" };
		var groups = [], index = {}, totals = {};
		for (var i = 1; i < g.rows; i++) {
			var v = g.values[i][gc];
			if (isBlank(v)) continue;
			var kk = key(v, true);
			if (!(kk in index)) { index[kk] = groups.length; groups.push(v); totals[kk] = 0; }
			var first = vcs.length ? g.values[i][vcs[0]] : 1;
			totals[kk] += agg === "count" ? 1 : (isNum(first) ? first : 0);
		}
		if (!groups.length) return { error: "noData" };
		groups.sort(function (a, b) { return totals[key(b, true)] - totals[key(a, true)]; });
		var keyRef = colRef(g, gc);
		var fn = { sum: "SUMIFS", avg: "AVERAGEIFS", min: "MINIFS", max: "MAXIFS" }[agg];
		var head = [header(g, gc)];
		if (agg === "count") head.push(L.count);
		else vcs.forEach(function (vc) { head.push(L[agg] + " " + header(g, vc)); });
		var grid = [head];
		groups.forEach(function (gv, n) {
			var row = [gv], cell = "$A" + (n + 2);
			if (agg === "count") row.push("=COUNTIFS(" + keyRef + "," + cell + ")");
			else vcs.forEach(function (vc) {
				var f = fn + "(" + colRef(g, vc) + "," + keyRef + "," + cell + ")";
				row.push(agg === "sum" ? "=" + f : "=IFERROR(" + f + ",0)");
			});
			grid.push(row);
		});
		var width = head.length, last = grid.length;      // last data row index (0-based) = groups.length
		var total = [L.total];
		for (var c = 1; c < width; c++) {
			var colL = colName(c);
			if (agg === "sum" || agg === "count") total.push("=SUM(" + colL + "2:" + colL + last + ")");
			else if (agg === "avg") total.push("=AVERAGE(" + colRef(g, vcs[c - 1]) + ")");
			else total.push("=" + (agg === "min" ? "MIN" : "MAX") + "(" + colL + "2:" + colL + last + ")");
		}
		grid.push(total);
		var ws = newSheet(L.sheet);
		block(ws, 0, 0, grid.length - 1, width - 1).SetValue(grid);
		styleHeader(block(ws, 0, 0, 0, width - 1));
		var totalRow = block(ws, grid.length - 1, 0, grid.length - 1, width - 1);
		totalRow.SetBold(true); totalRow.SetFillColor(rgb("#EEF0FF"));
		block(ws, 1, 1, grid.length - 1, width - 1).SetNumberFormat(agg === "count" ? "#,##0" : "#,##0.00");
		ws.SetColumnWidth(0, 26);
		for (c = 1; c < width; c++) ws.SetColumnWidth(c, 18);
		if (args.chart) {
			var shown = Math.min(groups.length, 15);
			var dataRef = quoteSheet(ws.GetName()) + "!$A$1:$" + colName(width - 1) + "$" + (shown + 1);
			ws.AddChart(dataRef, false, args.chart === "auto" ? (shown <= 6 && width === 2 ? "doughnut" : "bar") : args.chart,
				2, CHART_W, CHART_H, width + 1, 0, 1, 0);
		}
		return { sheet: ws.GetName(), groups: groups.length };
	};

	TOOLS.highlight = function () {
		var r = workRange(true);
		if (!r) return { error: "noSelection" };
		var g = readRange(r), mode = args.mode, start = args.header ? 1 : 0, marks = [];
		var color = rgb(args.color || "#FDE68A");
		if (mode === "clear") { block(g.ws, g.r1 + start, g.c1, g.r2, g.c2).SetFillColor(null); return { count: 0 }; }
		var i, k;
		if (mode === "duplicates") {
			for (k = 0; k < g.cols; k++) {
				var seen = {};
				for (i = start; i < g.rows; i++) { var kk = key(g.values[i][k], true); if (kk) (seen[kk] = seen[kk] || []).push(i); }
				for (var s in seen) if (seen[s].length > 1) seen[s].forEach(function (row) { marks.push([row, k]); });
			}
		} else if (mode === "outliers") {
			for (k = 0; k < g.cols; k++) {
				var d = describe(numbersOf(columnValues(g, k, !!start)));
				if (d.n < 4) continue;
				for (i = start; i < g.rows; i++) {
					var v = g.values[i][k];
					if (isNum(v) && (v < d.q1 - 1.5 * d.iqr || v > d.q3 + 1.5 * d.iqr)) marks.push([i, k]);
				}
			}
		} else if (mode === "top" || mode === "bottom") {
			var cells = [];
			for (i = start; i < g.rows; i++) for (k = 0; k < g.cols; k++) if (isNum(g.values[i][k])) cells.push([g.values[i][k], i, k]);
			cells.sort(function (a, b) { return mode === "top" ? b[0] - a[0] : a[0] - b[0]; });
			cells.slice(0, Math.max(1, args.n | 0 || 10)).forEach(function (c) { marks.push([c[1], c[2]]); });
		} else {
			for (i = start; i < g.rows; i++) for (k = 0; k < g.cols; k++) {
				var val = g.values[i][k];
				if (mode === "blanks" && isBlank(val) && !g.isFormula[i][k]) marks.push([i, k]);
				else if (mode === "errors" && isErr(val)) marks.push([i, k]);
				else if (mode === "textNumbers" && typeof val === "string" && !g.isFormula[i][k] && parseNumber(val) !== null) marks.push([i, k]);
			}
		}
		marks.forEach(function (m) { g.ws.GetRangeByNumber(g.r1 + m[0], g.c1 + m[1]).SetFillColor(color); });
		return { count: marks.length };
	};

	TOOLS.correlation = function () {
		var r = workRange(true);
		if (!r) return { error: "noSelection" };
		var g = readRange(r), L = args.labels, numCols = [];
		for (var k = 0; k < g.cols; k++) if (isNumericColumn(g, k, true) && !isDateColumn(g, k)) numCols.push(k);
		if (numCols.length < 2) return { error: "needTwoNumeric" };
		var n = numCols.length, grid = [[""].concat(numCols.map(function (c) { return header(g, c); }))], corr = [];
		for (var a = 0; a < n; a++) {
			var row = [header(g, numCols[a])], crow = [];
			for (var b = 0; b < n; b++) {
				row.push(a === b ? 1 : "=IFERROR(CORREL(" + colRef(g, numCols[a]) + "," + colRef(g, numCols[b]) + "),\"\")");
				// same value in JS, only to pick the cell color
				var xs = [], ys = [];
				for (var i = 1; i < g.rows; i++) {
					var x = g.values[i][numCols[a]], y = g.values[i][numCols[b]];
					if (isNum(x) && isNum(y)) { xs.push(x); ys.push(y); }
				}
				var mx = 0, my = 0;
				xs.forEach(function (v, j) { mx += v; my += ys[j]; });
				mx /= xs.length || 1; my /= ys.length || 1;
				var sxy = 0, sxx = 0, syy = 0;
				xs.forEach(function (v, j) { sxy += (v - mx) * (ys[j] - my); sxx += (v - mx) * (v - mx); syy += (ys[j] - my) * (ys[j] - my); });
				crow.push(sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0);
			}
			grid.push(row); corr.push(crow);
		}
		var ws = newSheet(L.sheet);
		block(ws, 0, 0, n, n).SetValue(grid);
		styleHeader(block(ws, 0, 0, 0, n));
		styleHeader(block(ws, 1, 0, n, 0));
		block(ws, 1, 1, n, n).SetNumberFormat("0.00");
		ws.SetColumnWidth(0, 22);
		var strongest = null;
		for (a = 0; a < n; a++) {
			ws.SetColumnWidth(a + 1, 14);
			for (b = 0; b < n; b++) {
				var c = corr[a][b], t = Math.min(1, Math.abs(c));
				// white -> indigo for positive, white -> rose for negative
				var base = c >= 0 ? [67, 56, 202] : [225, 29, 72];
				var mix = function (ch) { return Math.round(255 + (ch - 255) * t * 0.75); };
				ws.GetRangeByNumber(a + 1, b + 1).SetFillColor(Api.CreateColorFromRGB(mix(base[0]), mix(base[1]), mix(base[2])));
				if (t > 0.55) ws.GetRangeByNumber(a + 1, b + 1).SetFontColor(rgb("#FFFFFF"));
				if (a < b && (!strongest || Math.abs(c) > Math.abs(strongest.r))) strongest = { a: header(g, numCols[a]), b: header(g, numCols[b]), r: c };
			}
		}
		return { sheet: ws.GetName(), columns: n, strongest: strongest };
	};

	TOOLS.histogram = function () {
		var r = workRange(true);
		if (!r) return { error: "noSelection" };
		var g = readRange(r), k = args.col | 0, L = args.labels;
		var nums = numbersOf(columnValues(g, k, true));
		if (nums.length < 2) return { error: "noData" };
		var d = describe(nums), bins = args.bins | 0 || Math.max(5, Math.min(20, Math.ceil(Math.log2(nums.length) + 1)));
		var width = (d.max - d.min) / bins || 1;
		var mag = Math.pow(10, Math.floor(Math.log10(width)));
		width = Math.ceil(width / mag) * mag;                       // round bin width to a nice number
		var lo = Math.floor(d.min / mag) * mag;
		var ref = colRef(g, k), grid = [[L.bin, L.count, L.from, L.to]];
		for (var b = 0; b < bins; b++) {
			var from = +(lo + b * width).toPrecision(12), to = +(lo + (b + 1) * width).toPrecision(12), row = b + 2;
			var last = b === bins - 1;
			grid.push([from + " – " + to,
				"=COUNTIFS(" + ref + ",\">=\"&C" + row + "," + ref + ",\"" + (last ? "<=" : "<") + "\"&D" + row + ")", from, to]);
		}
		var ws = newSheet(L.sheet + " - " + header(g, k));
		block(ws, 0, 0, bins, 3).SetValue(grid);
		styleHeader(block(ws, 0, 0, 0, 3));
		ws.SetColumnWidth(0, 22);
		ws.AddChart(quoteSheet(ws.GetName()) + "!$A$1:$B$" + (bins + 1), false, "bar", 2, CHART_W, CHART_H, 5, 0, 1, 0);
		return { sheet: ws.GetName(), bins: bins, stats: d };
	};

	function pickChartType(g) {
		var firstNumeric = isNumericColumn(g, 0, true);
		var numericCols = 0;
		for (var k = 0; k < g.cols; k++) if (isNumericColumn(g, k, true)) numericCols++;
		var cats = g.rows - 1;
		if (firstNumeric && numericCols === g.cols && g.cols === 2) return "scatter";
		var dateLike = !firstNumeric ? false : true;
		if (dateLike && cats > 12) return "lineNormal";
		if (numericCols === 1 && cats <= 6) return "doughnut";
		if (cats > 20) return "lineNormal";
		if (cats > 8) return "horizontalBar";
		return "bar";
	}

	TOOLS.chart = function () {
		var r = workRange(true);
		if (!r) return { error: "noSelection" };
		var g = readRange(r);
		var type = args.type && args.type !== "auto" ? args.type : pickChartType(g);
		var ref = quoteSheet(g.sheet) + "!" + absAddr(g.r1, g.c1) + ":" + absAddr(g.r2, g.c2);
		g.ws.AddChart(ref, false, type, args.style || 2, CHART_W, CHART_H, g.c2 + 2, 0, g.r1, 0);
		return { type: type, address: g.address };
	};

	// One-click dashboard: KPI cards, a ranking table with a chart and, with a date column, a monthly trend.
	TOOLS.dashboard = function () {
		var r = workRange(true);
		if (!r) return { error: "noSelection" };
		var g = readRange(r), L = args.labels, cat = args.catCol | 0, val = args.valCol | 0, dc = args.dateCol;
		if (g.rows < 3) return { error: "noData" };
		var vRef = colRef(g, val), cRef = colRef(g, cat);
		var ws = newSheet(L.sheet);
		ws.SetDisplayGridlines(false);
		for (var c = 0; c < 5; c++) ws.SetColumnWidth(c, 22);
		var title = ws.GetRange("A1");
		title.SetValue(L.title + " — " + header(g, val));
		title.SetFontSize(20); title.SetBold(true); title.SetFontColor(rgb("#1B1D24"));
		var sub = ws.GetRange("A2");
		sub.SetValue(L.source + ": " + g.sheet + "!" + g.address);
		sub.SetFontColor(rgb("#6B7280"));

		var kpis = [[L.total, "=SUM(" + vRef + ")", "#,##0"], [L.average, "=AVERAGE(" + vRef + ")", "#,##0.00"],
			[L.count, "=COUNTA(" + cRef + ")", "#,##0"], [L.max, "=MAX(" + vRef + ")", "#,##0"],
			[L.categories, "=SUMPRODUCT((" + cRef + "<>\"\")/COUNTIF(" + cRef + "," + cRef + "&\"\"))", "#,##0"]];
		kpis.forEach(function (kp, col) {
			var lab = ws.GetRangeByNumber(3, col), num = ws.GetRangeByNumber(4, col);
			lab.SetValue(kp[0]); lab.SetFontColor(rgb("#4338CA")); lab.SetBold(true);
			num.SetValue(kp[1]); num.SetFontSize(18); num.SetBold(true);
			num.SetNumberFormat(kp[2]); num.SetAlignHorizontal("left");
		});
		var cards = block(ws, 3, 0, 4, 4);
		cards.SetFillColor(rgb("#EEF0FF"));
		cards.SetBorders("InsideVertical", "Thick", rgb("#FFFFFF"));
		ws.SetRowHeight(4, 30);

		// ranking by category: table in A:C, chart next to it
		var totals = {}, groups = [], i;
		for (i = 1; i < g.rows; i++) {
			var gv = g.values[i][cat];
			if (isBlank(gv)) continue;
			var kk = key(gv, true);
			if (!(kk in totals)) { totals[kk] = 0; groups.push(gv); }
			if (isNum(g.values[i][val])) totals[kk] += g.values[i][val];
		}
		groups.sort(function (a, b) { return totals[key(b, true)] - totals[key(a, true)]; });
		var top = groups.slice(0, args.topN || 10);
		var t0 = 7;
		var rows = [[header(g, cat), header(g, val), L.share]];
		top.forEach(function (gv, n) {
			var row = t0 + 2 + n;
			rows.push([gv, "=SUMIFS(" + vRef + "," + cRef + ",$A" + row + ")", "=IFERROR(B" + row + "/SUM(" + vRef + "),0)"]);
		});
		ws.GetRangeByNumber(t0 - 1, 0).SetValue(L.ranking);
		ws.GetRangeByNumber(t0 - 1, 0).SetBold(true);
		block(ws, t0, 0, t0 + top.length, 2).SetValue(rows);
		styleHeader(block(ws, t0, 0, t0, 2));
		block(ws, t0 + 1, 1, t0 + top.length, 1).SetNumberFormat("#,##0");
		block(ws, t0 + 1, 2, t0 + top.length, 2).SetNumberFormat("0.0%");
		ws.AddChart(quoteSheet(ws.GetName()) + "!$A$" + (t0 + 1) + ":$B$" + (t0 + 1 + top.length), false,
			top.length <= 6 ? "doughnut" : "horizontalBar", 2, CHART_W, CHART_H, 3, 0, t0 - 1, 0);

		var out = { sheet: ws.GetName(), categories: groups.length };
		// monthly trend
		if (dc !== undefined && dc !== null && dc >= 0) {
			var months = {}, list = [];
			for (i = 1; i < g.rows; i++) {
				var dv = g.values[i][dc];
				if (!isNum(dv)) continue;
				var dt = new Date(Date.UTC(1899, 11, 30) + Math.floor(dv) * 86400000);
				var mk = dt.getUTCFullYear() * 12 + dt.getUTCMonth();
				if (!months[mk]) { months[mk] = 1; list.push(mk); }
			}
			list.sort(function (a, b) { return a - b; });
			if (list.length >= 2) {
				list = list.slice(-24);
				var m0 = Math.max(t0 + top.length + 4, t0 + 19), dRef = colRef(g, dc);
				ws.GetRangeByNumber(m0 - 1, 0).SetValue(L.trend);
				ws.GetRangeByNumber(m0 - 1, 0).SetBold(true);
				ws.GetRangeByNumber(m0, 0).SetValue(L.month);
				ws.GetRangeByNumber(m0, 1).SetValue(header(g, val));
				styleHeader(block(ws, m0, 0, m0, 1));
				list.forEach(function (mk, n) {
					var y = Math.floor(mk / 12), m = mk % 12 + 1;
					var start = "DATE(" + y + "," + m + ",1)";
					// text labels, so the chart uses them as categories and not as a second series
					ws.GetRangeByNumber(m0 + 1 + n, 0).SetValue("'" + y + "-" + (m < 10 ? "0" : "") + m);
					ws.GetRangeByNumber(m0 + 1 + n, 1).SetValue("=SUMIFS(" + vRef + "," + dRef + ",\">=\"&" + start + "," + dRef + ",\"<\"&EDATE(" + start + ",1))");
				});
				block(ws, m0 + 1, 1, m0 + list.length, 1).SetNumberFormat("#,##0");
				ws.AddChart(quoteSheet(ws.GetName()) + "!$A$" + (m0 + 1) + ":$B$" + (m0 + 1 + list.length), false,
					"lineNormalMarker", 2, CHART_W, CHART_H, 3, 0, m0 - 1, 0);
				out.months = list.length;
			}
		}
		return out;
	};

	TOOLS.formatTable = function () {
		var r = workRange(true);
		if (!r) return { error: "noSelection" };
		var g = readRange(r);
		g.ws.FormatAsTable(g.address);
		for (var k = 0; k < g.cols; k++) {
			if (!isNumericColumn(g, k, true)) continue;
			var nums = numbersOf(columnValues(g, k, true)), frac = nums.some(function (n) { return Math.abs(n % 1) > 1e-9; });
			var big = nums.some(function (n) { return Math.abs(n) >= 1000; });
			if (frac || big) block(g.ws, g.r1 + 1, g.c1 + k, g.r2, g.c1 + k).SetNumberFormat(frac ? "#,##0.00" : "#,##0");
		}
		block(g.ws, g.r1, g.c1, g.r1, g.c2).SetBold(true);
		block(g.ws, g.r1, g.c1, g.r2, g.c2).AutoFit(false, true);
		if (args.freeze && g.r1 === 0) Api.SetFreezePanesType("row");
		return { address: g.address };
	};

	// Finds formula errors in the active sheet; optionally wraps the failing formulas in IFERROR.
	TOOLS.audit = function () {
		var ws = Api.GetActiveSheet(), used = ws.GetUsedRange();
		if (!used) return { formulas: 0, errors: [] };
		var g = readRange(used), errors = [], formulas = 0, textNumbers = 0, fixed = 0;
		for (var i = 0; i < g.rows; i++) for (var k = 0; k < g.cols; k++) {
			var v = g.values[i][k];
			if (g.isFormula[i][k]) {
				formulas++;
				if (isErr(v)) {
					errors.push({ address: addr(g.r1 + i, g.c1 + k), error: v, formula: g.formulas[i][k] });
					if (args.wrap && !/^=IFERROR\(/i.test(g.formulas[i][k])) {
						setCell(ws, g.r1 + i, g.c1 + k, "=IFERROR(" + g.formulas[i][k].slice(1) + "," + (args.fallback === undefined ? "\"\"" : args.fallback) + ")");
						fixed++;
					}
				}
			} else if (typeof v === "string" && /\d/.test(v) && parseNumber(v) !== null) textNumbers++;
		}
		return { formulas: formulas, errors: errors.slice(0, 200), errorCount: errors.length, textNumbers: textNumbers, fixed: fixed };
	};

	TOOLS.insertFormula = function () {
		var ws = Api.GetActiveSheet();
		var target = args.address ? ws.GetRange(args.address) : ws.GetActiveCell();
		if (!target) return { error: "noSelection" };
		var ok = target.SetValue(args.formula);
		return { ok: ok !== false, address: target.GetAddress(false, false, "xlA1", false), text: target.GetText() };
	};

	TOOLS.select = function () {
		var ws = args.sheet ? Api.GetSheet(args.sheet) : Api.GetActiveSheet();
		if (!ws) return { error: "noSheet" };
		ws.SetActive();
		ws.GetRange(args.address).Select();
		return { ok: true };
	};

	// Writes one new column (header + values) right after the work range, e.g. Claude's results.
	TOOLS.writeColumn = function () {
		var r = workRange(true);
		if (!r) return { error: "noSelection" };
		var g = readRange(r), values = args.values || [], at = g.c2;
		insertColumnsRight(g, at, 1);
		var grid = [[args.header || ""]];
		for (var i = 1; i < g.rows; i++) grid.push([values[i - 1] === undefined || values[i - 1] === null ? "" : values[i - 1]]);
		block(g.ws, g.r1, at + 1, g.r2, at + 1).SetValue(grid);
		var h = g.ws.GetRangeByNumber(g.r1, at + 1);
		h.SetBold(true);
		block(g.ws, g.r1, at + 1, g.r2, at + 1).AutoFit(false, true);
		return { column: colName(at + 1), rows: g.rows - 1 };
	};

	// Writes a table (2D array) into a new sheet, e.g. a table Claude made.
	TOOLS.writeTable = function () {
		var grid = args.rows || [];
		if (!grid.length) return { error: "noData" };
		var width = 0;
		grid.forEach(function (row) { width = Math.max(width, row.length); });
		grid = grid.map(function (row) { while (row.length < width) row.push(""); return row; });
		var ws = newSheet(args.sheet || "Claude");
		block(ws, 0, 0, grid.length - 1, width - 1).SetValue(grid);
		styleHeader(block(ws, 0, 0, 0, width - 1));
		block(ws, 0, 0, grid.length - 1, width - 1).AutoFit(false, true);
		return { sheet: ws.GetName(), rows: grid.length };
	};

	// Table of contents sheet with links to every sheet.
	TOOLS.sheetIndex = function () {
		var L = args.labels, names = Api.GetSheets().map(function (s) { return s.GetName(); });
		var ws = newSheet(L.sheet);
		ws.GetRange("A1").SetValue(L.title);
		ws.GetRange("A1").SetBold(true); ws.GetRange("A1").SetFontSize(16);
		names.forEach(function (n, i) {
			var cellAddr = "A" + (i + 3);
			ws.SetHyperlink(cellAddr, "", n + "!A1", n, n);
			var used = Api.GetSheet(n).GetUsedRange();
			ws.GetRange("B" + (i + 3)).SetValue(used ? used.GetAddress(false, false, "xlA1", false) : "");
		});
		ws.SetColumnWidth(0, 30); ws.SetColumnWidth(1, 16);
		return { sheet: ws.GetName(), sheets: names.length };
	};

	TOOLS.unhideSheets = function () {
		var n = 0;
		Api.GetSheets().forEach(function (s) { if (!s.GetVisible()) { s.SetVisible(true); n++; } });
		return { count: n };
	};

	var fn = TOOLS[tool];
	if (!fn) return { error: "unknownTool", tool: tool };
	try {
		return fn();
	} catch (e) {
		return { error: "exception", message: String(e && e.message || e) };
	}
};
