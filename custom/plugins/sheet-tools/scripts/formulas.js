/* FortyOffice Pro Tools: formula builder templates and the list of the extra functions. */
(function (window) {
	function q(s) {                      // text criteria in quotes, numbers and cell refs as they are
		s = String(s || "").trim();
		if (!s) return '""';
		if (/^[<>=]/.test(s) || /^-?\d+(\.\d+)?$/.test(s) || /^\$?[A-Z]{1,3}\$?\d+$/i.test(s) || /^'?[^!]+'?![$A-Z0-9:]+$/i.test(s)) {
			return /^[<>=]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
		}
		return '"' + s.replace(/"/g, '""') + '"';
	}
	function v(s, d) { s = String(s || "").trim(); return s || d; }

	// kind: range | cell | text | number
	var TEMPLATES = [
		{ id: "lookup", en: ["Look up a value in a table", "Finds a value in one column and returns the matching value of another column (XLOOKUP)."],
			ar: ["أجيب قيمة من جدول تاني", "يدوّر على قيمة في عمود ويرجع القيمة المقابلة لها من عمود تاني (XLOOKUP)."],
			fields: [["lookup", "cell", "Value to find", "القيمة اللي بتدور عليها", "A2"], ["in", "range", "Look in", "دوّر في", "Sheet2!$A$2:$A$500"],
				["ret", "range", "Return from", "رجّع من", "Sheet2!$C$2:$C$500"], ["missing", "text", "If not found", "لو مش موجودة", "Not found"]],
			build: function (f) { return "=XLOOKUP(" + v(f.lookup, "A2") + "," + v(f["in"], "A:A") + "," + v(f.ret, "B:B") + "," + q(f.missing) + ")"; } },
		{ id: "sumifs", en: ["Sum with conditions", "Adds the numbers whose row matches up to two conditions (SUMIFS)."],
			ar: ["أجمع بشروط", "يجمع الأرقام اللي صفها بيحقق شرط أو اتنين (SUMIFS)."],
			fields: [["sum", "range", "Numbers to add", "الأرقام اللي تتجمع", "$D$2:$D$500"], ["c1", "range", "Condition column 1", "عمود الشرط 1", "$B$2:$B$500"],
				["v1", "text", "Must be (value, cell, >100…)", "لازم يساوي (قيمة، خلية، >100…)", "Cairo"], ["c2", "range", "Condition column 2 (optional)", "عمود الشرط 2 (اختياري)", ""],
				["v2", "text", "Must be (optional)", "لازم يساوي (اختياري)", ""]],
			build: function (f) {
				var s = "=SUMIFS(" + v(f.sum, "D:D") + "," + v(f.c1, "B:B") + "," + q(f.v1);
				if (String(f.c2 || "").trim()) s += "," + f.c2.trim() + "," + q(f.v2);
				return s + ")";
			} },
		{ id: "countifs", en: ["Count with conditions", "Counts the rows that match a condition (COUNTIFS)."], ar: ["أعد بشروط", "يعد الصفوف اللي بتحقق شرط (COUNTIFS)."],
			fields: [["c1", "range", "Condition column", "عمود الشرط", "$B$2:$B$500"], ["v1", "text", "Must be", "لازم يساوي", "Cairo"]],
			build: function (f) { return "=COUNTIFS(" + v(f.c1, "B:B") + "," + q(f.v1) + ")"; } },
		{ id: "averageifs", en: ["Average with a condition", "Average of the numbers whose row matches a condition (AVERAGEIFS)."], ar: ["متوسط بشرط", "متوسط الأرقام اللي صفها بيحقق شرط (AVERAGEIFS)."],
			fields: [["avg", "range", "Numbers", "الأرقام", "$D$2:$D$500"], ["c1", "range", "Condition column", "عمود الشرط", "$B$2:$B$500"], ["v1", "text", "Must be", "لازم يساوي", "Cairo"]],
			build: function (f) { return "=IFERROR(AVERAGEIFS(" + v(f.avg, "D:D") + "," + v(f.c1, "B:B") + "," + q(f.v1) + "),0)"; } },
		{ id: "unique", en: ["List the unique values, sorted", "A live list without duplicates (SORT + UNIQUE)."], ar: ["قائمة بالقيم من غير تكرار ومترتبة", "قائمة حية من غير تكرار (SORT + UNIQUE)."],
			fields: [["r", "range", "Values", "القيم", "$B$2:$B$500"]],
			build: function (f) { return "=SORT(UNIQUE(FILTER(" + v(f.r, "B2:B500") + "," + v(f.r, "B2:B500") + "<>\"\")))"; } },
		{ id: "filter", en: ["Show only the rows that match", "A live filtered copy of a table (FILTER)."], ar: ["أعرض الصفوف اللي بتحقق شرط بس", "نسخة حية متفلترة من الجدول (FILTER)."],
			fields: [["t", "range", "Table", "الجدول", "$A$2:$F$500"], ["c", "range", "Condition column", "عمود الشرط", "$C$2:$C$500"], ["val", "text", "Equals", "يساوي", "Cairo"]],
			build: function (f) { return "=FILTER(" + v(f.t, "A2:F500") + "," + v(f.c, "C2:C500") + "=" + q(f.val) + ",\"\")"; } },
		{ id: "running", en: ["Running total", "Cumulative sum down a column. Fill it down."], ar: ["إجمالي تراكمي", "مجموع تراكمي على طول العمود. اسحبها لتحت."],
			fields: [["first", "cell", "First number of the column", "أول رقم في العمود", "B2"]],
			build: function (f) {
				var c = v(f.first, "B2").replace(/\$/g, ""), m = /^([A-Z]+)(\d+)$/i.exec(c);
				return m ? "=SUM($" + m[1] + "$" + m[2] + ":" + m[1] + m[2] + ")" : "=SUM($B$2:B2)";
			} },
		{ id: "share", en: ["Percent of total", "This row's share of the column total. Format as %."], ar: ["النسبة من الإجمالي", "نصيب الصف ده من إجمالي العمود. نسّقها %."],
			fields: [["cell", "cell", "Value", "القيمة", "B2"], ["all", "range", "Whole column", "العمود كله", "$B$2:$B$500"]],
			build: function (f) { return "=IFERROR(" + v(f.cell, "B2") + "/SUM(" + v(f.all, "$B$2:$B$500") + "),0)"; } },
		{ id: "rank", en: ["Rank (1 = highest)", "Position of a value in its column (RANK.EQ)."], ar: ["الترتيب (1 = الأعلى)", "ترتيب القيمة في عمودها (RANK.EQ)."],
			fields: [["cell", "cell", "Value", "القيمة", "B2"], ["all", "range", "Whole column", "العمود كله", "$B$2:$B$500"]],
			build: function (f) { return "=RANK.EQ(" + v(f.cell, "B2") + "," + v(f.all, "$B$2:$B$500") + ",0)"; } },
		{ id: "growth", en: ["Growth % between two values", "(new − old) ÷ old, safe when old is 0."], ar: ["نسبة النمو بين قيمتين", "(الجديد − القديم) ÷ القديم، ومن غير خطأ لو القديم صفر."],
			fields: [["old", "cell", "Old value", "القيمة القديمة", "B2"], ["new", "cell", "New value", "القيمة الجديدة", "C2"]],
			build: function (f) { return "=IFERROR((" + v(f["new"], "C2") + "-" + v(f.old, "B2") + ")/ABS(" + v(f.old, "B2") + "),0)"; } },
		{ id: "age", en: ["Age or years of service", "Whole years from a date until today (DATEDIF)."], ar: ["السن أو سنين الخدمة", "عدد السنين الكاملة من تاريخ لحد النهارده (DATEDIF)."],
			fields: [["d", "cell", "Date", "التاريخ", "C2"]],
			build: function (f) { return "=DATEDIF(" + v(f.d, "C2") + ",TODAY(),\"Y\")"; } },
		{ id: "workdays", en: ["Working days between two dates", "Skips Friday and Saturday (Egypt and Gulf weekend) and optional holidays."], ar: ["أيام العمل بين تاريخين", "من غير الجمعة والسبت (إجازة مصر والخليج) والإجازات لو حددتها."],
			fields: [["s", "cell", "Start date", "تاريخ البداية", "A2"], ["e", "cell", "End date", "تاريخ النهاية", "B2"], ["h", "range", "Holidays (optional)", "الإجازات (اختياري)", ""]],
			build: function (f) { return "=NETWORKDAYS.INTL(" + v(f.s, "A2") + "," + v(f.e, "B2") + ",7" + (String(f.h || "").trim() ? "," + f.h.trim() : "") + ")"; } },
		{ id: "join", en: ["Join a list into one cell", "Joins the values with a separator, skipping empty cells (TEXTJOIN)."], ar: ["أجمع قائمة في خلية واحدة", "يجمع القيم بفاصل ويتجاهل الفاضي (TEXTJOIN)."],
			fields: [["r", "range", "Values", "القيم", "A2:A20"], ["sep", "text", "Separator", "الفاصل", "، "]],
			build: function (f) { return "=TEXTJOIN(" + q(f.sep === undefined ? ", " : f.sep) + ",TRUE," + v(f.r, "A2:A20") + ")"; } },
		{ id: "tafqeet", en: ["Amount in Arabic words (تفقيط)", "For invoices and cheques: فقط ألف جنيه مصري لا غير."], ar: ["تفقيط المبلغ بالحروف", "للفواتير والشيكات: فقط ألف جنيه مصري لا غير."],
			fields: [["n", "cell", "Amount", "المبلغ", "D2"], ["cur", "text", "Currency (EGP, SAR, AED, KWD, USD, EUR)", "العملة (EGP، SAR، AED، KWD، USD، EUR)", "EGP"]],
			build: function (f) { return "=TAFQEET(" + v(f.n, "D2") + "," + q(v(f.cur, "EGP").toUpperCase()) + ")"; } },
		{ id: "vat", en: ["Add VAT (14%)", "Amount with Egyptian VAT; change the rate if needed."], ar: ["إضافة ضريبة القيمة المضافة (14%)", "المبلغ بالضريبة المصرية؛ غيّر النسبة لو محتاج."],
			fields: [["n", "cell", "Amount before tax", "المبلغ قبل الضريبة", "D2"], ["rate", "number", "Rate %", "النسبة %", "14"]],
			build: function (f) { return "=ROUND(" + v(f.n, "D2") + "*(1+" + (parseFloat(f.rate) || 14) / 100 + "),2)"; } }
	];

	var FUNCTIONS = [
		{ name: "TAFQEET", example: "=TAFQEET(1250.5)", en: "Amount in Arabic words, with currency (EGP, SAR, AED, KWD, USD, EUR).", ar: "المبلغ بالحروف العربي مع العملة (EGP، SAR، AED، KWD، USD، EUR)." },
		{ name: "SPELLNUMBER", example: "=SPELLNUMBER(1250.5,\"USD\")", en: "Number or amount in English words.", ar: "الرقم أو المبلغ بالحروف الإنجليزي." },
		{ name: "HIJRI", example: "=HIJRI(TODAY())", en: "Hijri (Umm al-Qura) date: \"long\", \"short\" or \"en\".", ar: "التاريخ الهجري (أم القرى): \"long\" أو \"short\" أو \"en\"." },
		{ name: "ARNORMALIZE", example: "=ARNORMALIZE(A2)", en: "Arabic text ready for matching: no diacritics, unified أ/ا and ى/ي.", ar: "نص عربي جاهز للمطابقة: من غير تشكيل، وأ/ا وى/ي موحدين." },
		{ name: "LATINDIGITS", example: "=LATINDIGITS(\"١٢٣٫٥\")", en: "Arabic-Indic digits to a real number.", ar: "الأرقام الهندية (١٢٣) لرقم حقيقي." },
		{ name: "ARDIGITS", example: "=ARDIGITS(2025)", en: "Writes a number with Arabic-Indic digits.", ar: "يكتب الرقم بالأرقام الهندية." },
		{ name: "EXTRACTNUMBER", example: "=EXTRACTNUMBER(A2)", en: "First number inside a text (\"Total: EGP 1,250\" → 1250).", ar: "أول رقم جوه النص (\"الإجمالي 1,250 ج\" ← 1250)." },
		{ name: "EXTRACTEMAIL", example: "=EXTRACTEMAIL(A2)", en: "First e-mail address inside a text.", ar: "أول إيميل جوه النص." }
	];

	window.FO_FORMULAS = { templates: TEMPLATES, functions: FUNCTIONS };
})(window);
