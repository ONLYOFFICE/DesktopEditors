/* FortyOffice Pro Tools: Arabic and English texts. Arabic is used when the editor runs in Arabic. */
(function (window) {
	var STR = {
		en: {
			appName: "Pro Tools", brand: "FortyOffice",
			tabClean: "Clean", tabAnalyze: "Analyze", tabReports: "Reports", tabFormulas: "Formulas", tabClaude: "Claude",
			tbClean: "Clean data", tbAnalyze: "Analyze", tbDashboard: "Dashboard", tbPivot: "Summarize", tbFormulas: "Smart formulas", tbClaude: "Ask Claude",
			cmMenu: "FortyOffice Pro Tools", cmClean: "Quick clean (spaces, hidden characters)", cmDupes: "Remove duplicate rows", cmStats: "Quick statistics", cmClaude: "Ask Claude about this data",
			working: "Working…", refresh: "Refresh", noSelection: "Select a table or a range first.", rows: "rows", cols: "columns", range: "Range",
			headerRow: "First row is a header",
			undoHint: "Undo with Ctrl+Z / ⌘Z.",

			cleanTitle: "Clean text", cleanDesc: "Fixes the cells of the selection in place. Formulas are never changed.",
			optTrim: "Trim and collapse spaces", optNonprint: "Remove hidden characters and line breaks", optArabic: "Normalize Arabic (أ إ آ → ا, ى → ي, no diacritics)",
			optTa: "Also ة → ه", optTashkeel: "Remove diacritics and tatweel only", optDigits: "Digits", digitsKeep: "Keep as is", digitsLatin: "Arabic-Indic → 0-9", digitsArabic: "0-9 → ٠-٩",
			optCase: "Letter case", caseKeep: "Keep as is", caseUpper: "UPPER CASE", caseLower: "lower case", caseProper: "Proper Case", caseSentence: "Sentence case",
			optToNumber: "Numbers stored as text → numbers (1,250 · ١٢٥٠ · EGP 50 · (30) · 15%)", optToDate: "Text dates → real dates", dateOrder: "Date order",
			dmy: "Day/Month/Year", mdy: "Month/Day/Year", optFillDown: "Fill empty cells from the cell above",
			runClean: "Clean selection", cleanDone: "{changed} cells changed ({converted} converted to numbers or dates).",
			dupesTitle: "Remove duplicates", dupesDesc: "Keeps the first row of each group. Choose the columns that define a duplicate (none = whole row).",
			caseInsensitive: "Ignore upper/lower case and extra spaces", runDupes: "Remove duplicate rows", runBlanks: "Remove empty rows",
			removedRows: "{removed} rows removed, {kept} kept.",
			splitTitle: "Split a column", splitDesc: "Splits text into new columns inserted next to it.", column: "Column", delimiter: "Separator",
			delimAuto: "Auto (, ; | / tab ، ؛)", delimComma: "Comma ,", delimSemicolon: "Semicolon ;", delimSpace: "Space", delimDash: "Dash -", delimSlash: "Slash /", delimCustom: "Other…",
			runSplit: "Split", splitDone: "Split into {columns} columns.",
			mergeTitle: "Merge columns", mergeDesc: "Joins the chosen columns into a new column.", separator: "Separator", runMerge: "Merge", mergeDone: "Merged into column {column}.", pickTwo: "Pick at least two columns.",
			extractTitle: "Extract from text", extractDesc: "Pulls a part of each cell into a new column.", extractWhat: "Extract",
			exEmail: "E-mail", exPhone: "Phone number", exUrl: "Link (URL)", exNumber: "First number", exDigits: "Digits only", exLetters: "Letters only",
			runExtract: "Extract", extractDone: "Found in {found} rows, written to column {column}.",

			statsTitle: "Quick statistics", statsDesc: "Count, sum, average, median, spread and outliers of the numbers in the selection.", runStats: "Calculate", statsToSheet: "Save as a sheet (live formulas)",
			stCount: "Numbers", stSum: "Sum", stMean: "Average", stMedian: "Median", stMode: "Mode", stSd: "Std. deviation", stMin: "Min", stMax: "Max",
			stQ1: "Q1 (25%)", stQ3: "Q3 (75%)", stOutliers: "Outliers", stBlanks: "Empty cells", stDistinct: "Distinct values", stSkew: "Skewness", stCv: "Variation", stText: "Text cells",
			profileTitle: "Data profile", profileDesc: "One row per column: type, how full it is, distinct values, min/max/average and the most common value. Weak columns are flagged.",
			runProfile: "Profile the table", profileDone: "Profile written to sheet “{sheet}”.",
			hlTitle: "Highlight cells", hlDesc: "Colors the cells that match, so problems stand out.", hlMode: "Find",
			hlDuplicates: "Duplicates (per column)", hlOutliers: "Outliers (per column, IQR rule)", hlTop: "Top N values", hlBottom: "Bottom N values", hlBlanks: "Empty cells", hlErrors: "Formula errors", hlTextNumbers: "Numbers stored as text",
			runHighlight: "Highlight", clearHighlight: "Clear fill colors", hlDone: "{count} cells highlighted.",
			corrTitle: "Correlation matrix", corrDesc: "How strongly each pair of numeric columns moves together (live CORREL formulas, colored).", runCorr: "Build matrix",
			corrDone: "Matrix in sheet “{sheet}”. Strongest link: {a} ↔ {b} ({r}).", needTwoNumeric: "The table needs at least two numeric columns.",
			histTitle: "Distribution (histogram)", histDesc: "Groups a numeric column into ranges, counts each range and charts it.", bins: "Ranges (empty = automatic)", runHist: "Build histogram", histDone: "Histogram with {bins} ranges in sheet “{sheet}”.",

			dashTitle: "One-click dashboard", dashDesc: "KPI cards, a ranking with a chart and a monthly trend, all with live formulas on a new sheet.",
			catCol: "Category column", valCol: "Value column", dateCol: "Date column (optional)", none: "None", topN: "Show top",
			runDash: "Build dashboard", dashDone: "Dashboard ready in sheet “{sheet}”.",
			pivotTitle: "Summarize by group", pivotDesc: "A quick pivot: one row per group with live SUMIFS / COUNTIFS formulas, sorted, with a total and a chart.",
			groupBy: "Group by", values: "Values", agg: "Calculation", aggSum: "Sum", aggAvg: "Average", aggCount: "Count", aggMin: "Minimum", aggMax: "Maximum",
			chart: "Chart", chartNone: "No chart", chartAuto: "Automatic", runPivot: "Summarize", pivotDone: "{groups} groups in sheet “{sheet}”.",
			chartTitle: "Smart chart", chartDesc: "Picks the right chart for the selection and places it next to the data.", chartType: "Type",
			ctAuto: "Automatic", ctBar: "Columns", ctHBar: "Bars", ctLine: "Line", ctPie: "Pie", ctDoughnut: "Doughnut", ctArea: "Area", ctScatter: "Scatter", ctStacked: "Stacked columns", ctCombo: "Columns + line",
			runChart: "Insert chart", chartDone: "Chart added ({type}).",
			fmtTitle: "Professional table", fmtDesc: "Table style with filters, number formats, fitted columns and a frozen header row.", freeze: "Freeze the header row", runFmt: "Format as table", fmtDone: "Table formatted.",
			wbTitle: "Workbook", runIndex: "Sheet index with links", runUnhide: "Show hidden sheets", indexDone: "Index sheet “{sheet}” created.", unhideDone: "{count} sheets shown.",

			fbTitle: "Formula builder", fbDesc: "Pick what you need, fill the boxes (click ⤓ to take the selected range) and insert into the active cell.",
			template: "I want to", target: "Insert into", activeCell: "active cell", preview: "Formula", insert: "Insert formula", useSel: "Take the selected range", inserted: "Formula inserted in {address}.", sheetDone: "Done, see sheet “{sheet}”.",
			auditTitle: "Formula check", auditDesc: "Finds every formula error on this sheet (#N/A, #DIV/0!, #REF!…) and numbers stored as text.",
			runAudit: "Check this sheet", wrapIferror: "Hide errors with IFERROR", auditDone: "{formulas} formulas checked: {errorCount} errors, {textNumbers} numbers stored as text.", auditFixed: "{fixed} formulas wrapped with IFERROR.",
			fnTitle: "New FortyOffice functions", fnDesc: "Available in every workbook. Click one to insert an example in the active cell.",

			claudeTitle: "Ask Claude about your data", claudeDesc: "Claude sees the selected table (headers and up to 60 rows) and the active cell.",
			askPlaceholder: "e.g. Write a formula for each customer's total in March", ask: "Ask", thinking: "Claude is thinking…",
			chipFormula: "Write a formula", chipExplain: "Explain the active cell's formula", chipSummary: "Summarize this data", chipIdeas: "Suggest analyses and charts", chipIssues: "Find data problems",
			promptExplain: "Explain the formula in the active cell step by step, and suggest a better or safer version if there is one.",
			promptSummary: "Summarize this data: what it contains, the key numbers, trends and anything unusual.",
			promptIdeas: "Suggest the most useful analyses, pivot summaries and charts for this data, and give the formulas.",
			promptIssues: "Check this data for quality problems: duplicates, inconsistent spelling, wrong types, missing values, outliers. List them with cell addresses and how to fix them.",
			insertFormulaAt: "Insert formula in {cell}", tableToSheet: "Put the table in a new sheet", copied: "Copied.", copy: "Copy",
			fillTitle: "Fill a column with Claude", fillDesc: "Claude reads each row and writes the result in a new column: classify, translate, extract, clean up, score…",
			fillInstruction: "What should Claude write for each row?", fillPlaceholder: "e.g. Classify the complaint as Billing, Delivery or Quality", fillHeader: "New column name",
			runFill: "Fill column", fillProgress: "Rows {done} of {total}…", fillDone: "Column {column} filled for {rows} rows.", cancel: "Cancel", fillLimit: "Up to 2,000 rows at a time: select fewer rows.",
			setupTitle: "Connect Claude", setupDesc: "Paste your Anthropic API key. It stays on this computer and is sent only to Anthropic.",
			apiKey: "API key", model: "Model", save: "Save", test: "Test", getKey: "Get a key at console.anthropic.com", settings: "Claude settings", keySaved: "Connected to Claude.",
			modelOpus: "Claude Opus 5.5 (best)", modelSonnet: "Claude Sonnet 5.5 (fast)", modelHaiku: "Claude Haiku 5.5 (fastest, cheapest)",
			errKey: "The API key was refused. Check it in Claude settings.", errNet: "Could not reach Claude. Check the internet connection.", errRefusal: "Claude declined this request.", errGeneric: "Something went wrong: {message}",

			noData: "Not enough data in the selection.", nothingToSplit: "No cell in this column contains the separator.", exception: "The editor reported an error: {message}",

			// texts written into sheets
			L_stats: "Statistics", L_title: "Statistic", L_count: "Count", L_sum: "Sum", L_mean: "Average", L_median: "Median", L_mode: "Mode", L_sd: "Std. deviation",
			L_min: "Min", L_max: "Max", L_q1: "Q1", L_q3: "Q3", L_skew: "Skewness", L_blanks: "Empty cells",
			L_profile: "Data profile", L_column: "Column", L_type: "Type", L_filled: "Filled", L_distinct: "Distinct", L_top: "Most common",
			L_number: "Number", L_text: "Text", L_mixed: "Mixed", L_empty: "Empty",
			L_summary: "Summary", L_total: "Total", L_avg: "Average", L_correlation: "Correlation", L_histogram: "Histogram", L_bin: "Range", L_from: "From", L_to: "To",
			L_dashboard: "Dashboard", L_dashTitle: "Dashboard", L_source: "Source", L_average: "Average", L_categories: "Categories", L_share: "Share", L_ranking: "Ranking", L_trend: "Monthly trend", L_month: "Month",
			L_index: "Index", L_indexTitle: "Sheets in this workbook"
		},
		ar: {
			appName: "أدوات احترافية", brand: "FortyOffice",
			tabClean: "تنظيف", tabAnalyze: "تحليل", tabReports: "تقارير", tabFormulas: "معادلات", tabClaude: "Claude",
			tbClean: "تنظيف البيانات", tbAnalyze: "تحليل", tbDashboard: "لوحة مؤشرات", tbPivot: "تلخيص", tbFormulas: "معادلات ذكية", tbClaude: "اسأل Claude",
			cmMenu: "أدوات FortyOffice الاحترافية", cmClean: "تنظيف سريع (مسافات وحروف مخفية)", cmDupes: "حذف الصفوف المكررة", cmStats: "إحصاء سريع", cmClaude: "اسأل Claude عن البيانات دي",
			working: "جاري التنفيذ…", refresh: "تحديث", noSelection: "حدد جدول أو نطاق الأول.", rows: "صف", cols: "عمود", range: "النطاق",
			headerRow: "الصف الأول عناوين",
			undoHint: "تقدر ترجع بـ Ctrl+Z / ⌘Z.",

			cleanTitle: "تنظيف النصوص", cleanDesc: "بيصلح خلايا التحديد مكانها. المعادلات مش بتتغير أبداً.",
			optTrim: "شيل المسافات الزيادة", optNonprint: "شيل الحروف المخفية وفواصل الأسطر", optArabic: "توحيد الحروف العربية (أ إ آ ← ا، ى ← ي، بدون تشكيل)",
			optTa: "كمان ة ← ه", optTashkeel: "شيل التشكيل والتطويل بس", optDigits: "الأرقام", digitsKeep: "زي ما هي", digitsLatin: "٠-٩ ← 0-9", digitsArabic: "0-9 ← ٠-٩",
			optCase: "حالة الحروف الإنجليزي", caseKeep: "زي ما هي", caseUpper: "UPPER CASE", caseLower: "lower case", caseProper: "Proper Case", caseSentence: "Sentence case",
			optToNumber: "أرقام مكتوبة كنص ← أرقام (1,250 · ١٢٥٠ · 50 ج.م · (30) · 15%)", optToDate: "تواريخ مكتوبة كنص ← تواريخ حقيقية", dateOrder: "ترتيب التاريخ",
			dmy: "يوم/شهر/سنة", mdy: "شهر/يوم/سنة", optFillDown: "املأ الخلايا الفاضية من الخلية اللي فوقها",
			runClean: "نظّف التحديد", cleanDone: "اتغيرت {changed} خلية ({converted} اتحولت لأرقام أو تواريخ).",
			dupesTitle: "حذف المكرر", dupesDesc: "بيسيب أول صف من كل مجموعة. اختار الأعمدة اللي بتحدد التكرار (ولا حاجة = الصف كله).",
			caseInsensitive: "تجاهل حالة الحروف والمسافات الزيادة", runDupes: "احذف الصفوف المكررة", runBlanks: "احذف الصفوف الفاضية",
			removedRows: "اتحذف {removed} صف، وفضل {kept}.",
			splitTitle: "تقسيم عمود", splitDesc: "بيقسم النص على أعمدة جديدة جنبه.", column: "العمود", delimiter: "الفاصل",
			delimAuto: "تلقائي (, ; | / tab ، ؛)", delimComma: "فاصلة ,", delimSemicolon: "فاصلة منقوطة ;", delimSpace: "مسافة", delimDash: "شرطة -", delimSlash: "شرطة مائلة /", delimCustom: "غير كده…",
			runSplit: "قسّم", splitDone: "اتقسم على {columns} أعمدة.",
			mergeTitle: "دمج أعمدة", mergeDesc: "بيجمع الأعمدة اللي تختارها في عمود جديد.", separator: "الفاصل", runMerge: "ادمج", mergeDone: "اتدمجوا في العمود {column}.", pickTwo: "اختار عمودين على الأقل.",
			extractTitle: "استخراج من النص", extractDesc: "بيطلع جزء من كل خلية في عمود جديد.", extractWhat: "استخرج",
			exEmail: "الإيميل", exPhone: "رقم الموبايل/التليفون", exUrl: "اللينك", exNumber: "أول رقم", exDigits: "الأرقام بس", exLetters: "الحروف بس",
			runExtract: "استخرج", extractDone: "اتلقى في {found} صف، واتكتب في العمود {column}.",

			statsTitle: "إحصاء سريع", statsDesc: "العدد والمجموع والمتوسط والوسيط والانحراف والقيم الشاذة لأرقام التحديد.", runStats: "احسب", statsToSheet: "احفظه في ورقة (معادلات حية)",
			stCount: "عدد الأرقام", stSum: "المجموع", stMean: "المتوسط", stMedian: "الوسيط", stMode: "المنوال", stSd: "الانحراف المعياري", stMin: "أقل قيمة", stMax: "أعلى قيمة",
			stQ1: "الربيع الأول", stQ3: "الربيع الثالث", stOutliers: "قيم شاذة", stBlanks: "خلايا فاضية", stDistinct: "قيم مختلفة", stSkew: "الالتواء", stCv: "معامل الاختلاف", stText: "خلايا نصية",
			profileTitle: "ملف تعريف البيانات", profileDesc: "صف لكل عمود: نوعه، نسبة امتلائه، القيم المختلفة، أقل/أعلى/متوسط، وأكتر قيمة متكررة. الأعمدة الضعيفة بتتلوّن.",
			runProfile: "اعمل ملف التعريف", profileDone: "ملف التعريف في ورقة «{sheet}».",
			hlTitle: "تمييز الخلايا", hlDesc: "بيلوّن الخلايا اللي تنطبق عليها، علشان المشاكل تبان.", hlMode: "دوّر على",
			hlDuplicates: "المكرر (في كل عمود)", hlOutliers: "القيم الشاذة (في كل عمود)", hlTop: "أعلى N قيمة", hlBottom: "أقل N قيمة", hlBlanks: "الخلايا الفاضية", hlErrors: "أخطاء المعادلات", hlTextNumbers: "أرقام مكتوبة كنص",
			runHighlight: "ميّز", clearHighlight: "امسح الألوان", hlDone: "اتميزت {count} خلية.",
			corrTitle: "مصفوفة الارتباط", corrDesc: "قد إيه كل عمودين أرقام بيتحركوا مع بعض (معادلات CORREL حية وملونة).", runCorr: "اعمل المصفوفة",
			corrDone: "المصفوفة في ورقة «{sheet}». أقوى علاقة: {a} ↔ {b} ({r}).", needTwoNumeric: "الجدول محتاج عمودين أرقام على الأقل.",
			histTitle: "التوزيع التكراري", histDesc: "بيقسم عمود أرقام لفئات، ويعد كل فئة ويرسمها.", bins: "عدد الفئات (فاضي = تلقائي)", runHist: "اعمل التوزيع", histDone: "توزيع بـ {bins} فئات في ورقة «{sheet}».",

			dashTitle: "لوحة مؤشرات بضغطة", dashDesc: "كروت مؤشرات، ترتيب برسم بياني، واتجاه شهري، كلهم بمعادلات حية في ورقة جديدة.",
			catCol: "عمود التصنيف", valCol: "عمود القيمة", dateCol: "عمود التاريخ (اختياري)", none: "ولا حاجة", topN: "اعرض أعلى",
			runDash: "اعمل اللوحة", dashDone: "اللوحة جاهزة في ورقة «{sheet}».",
			pivotTitle: "تلخيص حسب مجموعة", pivotDesc: "Pivot سريع: صف لكل مجموعة بمعادلات SUMIFS / COUNTIFS حية، مترتب، بإجمالي ورسم بياني.",
			groupBy: "جمّع حسب", values: "القيم", agg: "الحساب", aggSum: "مجموع", aggAvg: "متوسط", aggCount: "عدد", aggMin: "أقل قيمة", aggMax: "أعلى قيمة",
			chart: "رسم بياني", chartNone: "من غير رسم", chartAuto: "تلقائي", runPivot: "لخّص", pivotDone: "{groups} مجموعة في ورقة «{sheet}».",
			chartTitle: "رسم بياني ذكي", chartDesc: "بيختار الرسم المناسب للتحديد ويحطه جنب البيانات.", chartType: "النوع",
			ctAuto: "تلقائي", ctBar: "أعمدة", ctHBar: "أشرطة", ctLine: "خطي", ctPie: "دائري", ctDoughnut: "حلقي", ctArea: "مساحي", ctScatter: "نقطي", ctStacked: "أعمدة مكدسة", ctCombo: "أعمدة + خط",
			runChart: "أضف الرسم", chartDone: "اتضاف الرسم ({type}).",
			fmtTitle: "جدول احترافي", fmtDesc: "شكل جدول بفلاتر، تنسيق أرقام، أعمدة على قد المحتوى، وتثبيت صف العناوين.", freeze: "ثبّت صف العناوين", runFmt: "نسّق كجدول", fmtDone: "الجدول اتنسق.",
			wbTitle: "المصنف", runIndex: "فهرس الأوراق بلينكات", runUnhide: "أظهر الأوراق المخفية", indexDone: "اتعملت ورقة الفهرس «{sheet}».", unhideDone: "ظهرت {count} أوراق.",

			fbTitle: "منشئ المعادلات", fbDesc: "اختار اللي محتاجه، املأ الخانات (دوس ⤓ ياخد النطاق المحدد) وحطها في الخلية النشطة.",
			template: "عايز", target: "حطها في", activeCell: "الخلية النشطة", preview: "المعادلة", insert: "أدخل المعادلة", useSel: "خد النطاق المحدد", inserted: "المعادلة اتحطت في {address}.", sheetDone: "تمام، شوف ورقة «{sheet}».",
			auditTitle: "فحص المعادلات", auditDesc: "بيلاقي كل أخطاء المعادلات في الورقة دي (#N/A و#DIV/0! و#REF!…) والأرقام المكتوبة كنص.",
			runAudit: "افحص الورقة", wrapIferror: "اخفي الأخطاء بـ IFERROR", auditDone: "اتفحصت {formulas} معادلة: {errorCount} خطأ، و{textNumbers} رقم مكتوب كنص.", auditFixed: "اتلفت {fixed} معادلة بـ IFERROR.",
			fnTitle: "دوال FortyOffice الجديدة", fnDesc: "موجودة في كل ملف. دوس على أي واحدة تتحط كمثال في الخلية النشطة.",

			claudeTitle: "اسأل Claude عن بياناتك", claudeDesc: "Claude بيشوف الجدول المحدد (العناوين ولحد 60 صف) والخلية النشطة.",
			askPlaceholder: "مثلاً: اكتبلي معادلة تجيب إجمالي كل عميل في مارس", ask: "اسأل", thinking: "Claude بيفكر…",
			chipFormula: "اكتب معادلة", chipExplain: "اشرح معادلة الخلية النشطة", chipSummary: "لخّص البيانات", chipIdeas: "اقترح تحليلات ورسوم", chipIssues: "دوّر على مشاكل البيانات",
			promptExplain: "اشرح المعادلة اللي في الخلية النشطة خطوة بخطوة، واقترح نسخة أحسن أو أأمن لو فيه.",
			promptSummary: "لخّص البيانات دي: فيها إيه، أهم الأرقام، الاتجاهات، وأي حاجة غريبة.",
			promptIdeas: "اقترح أهم التحليلات والملخصات (Pivot) والرسوم البيانية المفيدة للبيانات دي، واكتب المعادلات.",
			promptIssues: "افحص جودة البيانات دي: تكرار، كتابة مش موحدة، أنواع غلط، قيم ناقصة، قيم شاذة. اكتبهم بعناوين الخلايا وإزاي نصلحهم.",
			insertFormulaAt: "حط المعادلة في {cell}", tableToSheet: "حط الجدول في ورقة جديدة", copied: "اتنسخ.", copy: "نسخ",
			fillTitle: "املأ عمود بـ Claude", fillDesc: "Claude بيقرا كل صف ويكتب النتيجة في عمود جديد: تصنيف، ترجمة، استخراج، تنظيف، تقييم…",
			fillInstruction: "Claude يكتب إيه لكل صف؟", fillPlaceholder: "مثلاً: صنّف الشكوى: فواتير، توصيل، أو جودة", fillHeader: "اسم العمود الجديد",
			runFill: "املأ العمود", fillProgress: "صف {done} من {total}…", fillDone: "العمود {column} اتملا لـ {rows} صف.", cancel: "إلغاء", fillLimit: "لحد 2,000 صف في المرة: حدد صفوف أقل.",
			setupTitle: "وصّل Claude", setupDesc: "حط مفتاح Anthropic API بتاعك. بيفضل على الجهاز ده وبيتبعت لـ Anthropic بس.",
			apiKey: "مفتاح API", model: "الموديل", save: "حفظ", test: "تجربة", getKey: "هات مفتاح من console.anthropic.com", settings: "إعدادات Claude", keySaved: "اتوصل بـ Claude.",
			modelOpus: "Claude Opus 5.5 (الأقوى)", modelSonnet: "Claude Sonnet 5.5 (سريع)", modelHaiku: "Claude Haiku 5.5 (الأسرع والأرخص)",
			errKey: "المفتاح اترفض. راجعه في إعدادات Claude.", errNet: "مش قادر يوصل لـ Claude. راجع النت.", errRefusal: "Claude رفض الطلب ده.", errGeneric: "حصلت مشكلة: {message}",

			noData: "مفيش بيانات كفاية في التحديد.", nothingToSplit: "مفيش خلية في العمود ده فيها الفاصل.", exception: "المحرر رجّع خطأ: {message}",

			L_stats: "إحصاءات", L_title: "المقياس", L_count: "العدد", L_sum: "المجموع", L_mean: "المتوسط", L_median: "الوسيط", L_mode: "المنوال", L_sd: "الانحراف المعياري",
			L_min: "أقل قيمة", L_max: "أعلى قيمة", L_q1: "الربيع الأول", L_q3: "الربيع الثالث", L_skew: "الالتواء", L_blanks: "خلايا فاضية",
			L_profile: "تعريف البيانات", L_column: "العمود", L_type: "النوع", L_filled: "ممتلئ", L_distinct: "قيم مختلفة", L_top: "الأكثر تكراراً",
			L_number: "رقم", L_text: "نص", L_mixed: "مختلط", L_empty: "فاضي",
			L_summary: "ملخص", L_total: "الإجمالي", L_avg: "متوسط", L_correlation: "الارتباط", L_histogram: "التوزيع", L_bin: "الفئة", L_from: "من", L_to: "إلى",
			L_dashboard: "لوحة المؤشرات", L_dashTitle: "لوحة المؤشرات", L_source: "المصدر", L_average: "المتوسط", L_categories: "التصنيفات", L_share: "النسبة", L_ranking: "الترتيب", L_trend: "الاتجاه الشهري", L_month: "الشهر",
			L_index: "الفهرس", L_indexTitle: "أوراق المصنف"
		}
	};

	var I18N = {
		lang: "en",
		init: function (code) {
			this.lang = String(code || "").toLowerCase().indexOf("ar") === 0 ? "ar" : "en";
			return this.lang;
		},
		t: function (k, vars) {
			var s = (STR[this.lang] && STR[this.lang][k]) || STR.en[k] || k;
			if (vars) s = s.replace(/\{(\w+)\}/g, function (m, n) { return vars[n] === undefined ? m : vars[n]; });
			return s;
		},
		isRtl: function () { return this.lang === "ar"; }
	};
	window.FO_I18N = I18N;
})(window);
