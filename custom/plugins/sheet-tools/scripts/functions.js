/*
 * FortyOffice extra worksheet functions (TAFQEET, SPELLNUMBER, HIJRI, ARNORMALIZE, ...).
 *
 * The background plugin registers this function with Api.AddCustomFunctionLibrary(). The editor
 * keeps its source text and runs it again every time a workbook opens, so everything it needs is
 * declared inside it. The JSDoc above each AddCustomFunction call is what the editor shows in the
 * formula autocomplete and the Insert Function dialog.
 */
window.FO_FUNCTIONS_LIBRARY = function () {
	var AR_DIGITS = "٠١٢٣٤٥٦٧٨٩", FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
	function latin(s) {
		return String(s).replace(/[٠-٩]/g, function (d) { return AR_DIGITS.indexOf(d); })
			.replace(/[۰-۹]/g, function (d) { return FA_DIGITS.indexOf(d); });
	}

	// ---------------------------------------------------------------- Arabic number words
	var ONES = ["", "واحد", "اثنان", "ثلاثة", "أربعة", "خمسة", "ستة", "سبعة", "ثمانية", "تسعة"];
	var TEENS = ["عشرة", "أحد عشر", "اثنا عشر", "ثلاثة عشر", "أربعة عشر", "خمسة عشر", "ستة عشر", "سبعة عشر", "ثمانية عشر", "تسعة عشر"];
	var TENS = ["", "", "عشرون", "ثلاثون", "أربعون", "خمسون", "ستون", "سبعون", "ثمانون", "تسعون"];
	var HUNDREDS = ["", "مائة", "مائتان", "ثلاثمائة", "أربعمائة", "خمسمائة", "ستمائة", "سبعمائة", "ثمانمائة", "تسعمائة"];
	// [singular, dual, plural (3-10), accusative singular (11-99)]
	var SCALES = [null, ["ألف", "ألفان", "آلاف", "ألفاً"], ["مليون", "مليونان", "ملايين", "مليوناً"],
		["مليار", "ملياران", "مليارات", "ملياراً"], ["تريليون", "تريليونان", "تريليونات", "تريليوناً"]];
	var CURRENCIES = {
		EGP: { unit: ["جنيه", "جنيهان", "جنيهات", "جنيهاً"], sub: ["قرش", "قرشان", "قروش", "قرشاً"], digits: 2, suffix: "مصري" },
		SAR: { unit: ["ريال", "ريالان", "ريالات", "ريالاً"], sub: ["هللة", "هللتان", "هللات", "هللة"], digits: 2, suffix: "سعودي" },
		AED: { unit: ["درهم", "درهمان", "دراهم", "درهماً"], sub: ["فلس", "فلسان", "فلوس", "فلساً"], digits: 2, suffix: "إماراتي" },
		KWD: { unit: ["دينار", "ديناران", "دنانير", "ديناراً"], sub: ["فلس", "فلسان", "فلوس", "فلساً"], digits: 3, suffix: "كويتي" },
		USD: { unit: ["دولار", "دولاران", "دولارات", "دولاراً"], sub: ["سنت", "سنتان", "سنتات", "سنتاً"], digits: 2, suffix: "أمريكي" },
		EUR: { unit: ["يورو", "يورو", "يورو", "يورو"], sub: ["سنت", "سنتان", "سنتات", "سنتاً"], digits: 2, suffix: "" },
		NONE: null
	};

	function below1000(n) {
		var h = Math.floor(n / 100), rest = n % 100, parts = [];
		if (h) parts.push(HUNDREDS[h]);
		if (rest) {
			if (rest < 10) parts.push(ONES[rest]);
			else if (rest < 20) parts.push(TEENS[rest - 10]);
			else {
				var o = rest % 10, t = Math.floor(rest / 10);
				parts.push(o ? ONES[o] + " و" + TENS[t] : TENS[t]);
			}
		}
		return parts.join(" و");
	}
	function counted(n, forms) {          // n of a noun, with the right Arabic noun form
		var r = n % 100;
		if (n === 1) return forms[0];
		if (n === 2) return forms[1];
		if (r >= 3 && r <= 10) return arabicWords(n) + " " + forms[2];
		if (r >= 11 && r <= 99) return arabicWords(n) + " " + forms[3];
		return arabicWords(n) + " " + forms[0];
	}
	function arabicWords(n) {
		if (n === 0) return "صفر";
		var groups = [], g = 0, parts = [];
		while (n > 0) { groups.push(n % 1000); n = Math.floor(n / 1000); }
		for (g = groups.length - 1; g >= 0; g--) {
			var v = groups[g];
			if (!v) continue;
			if (g === 0) { parts.push(below1000(v)); continue; }
			var f = SCALES[g];
			if (v === 1) parts.push(f[0]);
			else if (v === 2) parts.push(f[1]);
			else if (v >= 3 && v <= 10) parts.push(below1000(v) + " " + f[2]);
			else if (v % 100 >= 11) parts.push(below1000(v) + " " + f[3]);
			else parts.push(below1000(v) + " " + f[0]);
		}
		return parts.join(" و");
	}

	/**
	 * Writes an amount in Arabic words, for invoices and cheques (تفقيط). Example: =TAFQEET(1250.5) gives "فقط ألف ومائتان وخمسون جنيهاً مصرياً وخمسون قرشاً لا غير".
	 * @customfunction
	 * @param {number} amount The amount to write in words.
	 * @param {string} [currency] EGP (default), SAR, AED, KWD, USD, EUR or NONE for a plain number.
	 * @returns {string} The amount in Arabic words.
	 */
	Api.AddCustomFunction(function TAFQEET(amount, currency) {
		var num = typeof amount === "number" ? amount : parseFloat(latin(amount));
		if (!isFinite(num)) return "#VALUE!";
		var code = String(currency || "EGP").toUpperCase();
		var cur = code in CURRENCIES ? CURRENCIES[code] : CURRENCIES.EGP;
		var neg = num < 0;
		num = Math.abs(num);
		if (!cur) {
			var whole = Math.floor(num), fracStr = String(+(num - whole).toFixed(6)).split(".")[1];
			return (neg ? "سالب " : "") + arabicWords(whole) + (fracStr ? " فاصل " + fracStr.split("").map(function (d) { return d === "0" ? "صفر" : ONES[+d]; }).join(" ") : "");
		}
		var scale = Math.pow(10, cur.digits);
		var total = Math.round(num * scale), units = Math.floor(total / scale), sub = total % scale;
		var adj = cur.suffix ? function (n) {      // the adjective agrees with the noun form
			var r = n % 100;
			if (n === 2) return " " + cur.suffix + "ان";
			if (r >= 3 && r <= 10) return " " + cur.suffix + "ة";
			if (r >= 11 && r <= 99) return " " + cur.suffix + "اً";
			return " " + cur.suffix;
		} : function () { return ""; };
		var text = "";
		if (units) text += counted(units, cur.unit) + adj(units);
		if (sub) text += (units ? " و" : "") + counted(sub, cur.sub);
		if (!units && !sub) text = "صفر " + cur.unit[0];
		return "فقط " + (neg ? "سالب " : "") + text + " لا غير";
	});

	var EN_ONES = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve",
		"thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
	var EN_TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
	var EN_SCALES = ["", " thousand", " million", " billion", " trillion"];
	function en1000(n) {
		var h = Math.floor(n / 100), r = n % 100, s = h ? EN_ONES[h] + " hundred" : "";
		if (r) s += (s ? " and " : "") + (r < 20 ? EN_ONES[r] : EN_TENS[Math.floor(r / 10)] + (r % 10 ? "-" + EN_ONES[r % 10] : ""));
		return s;
	}
	function enWords(n) {
		if (n === 0) return "zero";
		var parts = [], g = 0;
		while (n > 0) { if (n % 1000) parts.unshift(en1000(n % 1000) + EN_SCALES[g]); n = Math.floor(n / 1000); g++; }
		return parts.join(" ");
	}

	/**
	 * Writes a number or an amount in English words. Example: =SPELLNUMBER(1250.5,"USD") gives "One thousand two hundred and fifty dollars and fifty cents only".
	 * @customfunction
	 * @param {number} amount The number to write in words.
	 * @param {string} [currency] USD, EGP, SAR, EUR, GBP, or empty for a plain number.
	 * @returns {string} The number in English words.
	 */
	Api.AddCustomFunction(function SPELLNUMBER(amount, currency) {
		var num = typeof amount === "number" ? amount : parseFloat(latin(amount));
		if (!isFinite(num)) return "#VALUE!";
		var names = { USD: ["dollar", "cent"], EGP: ["Egyptian pound", "piastre"], SAR: ["Saudi riyal", "halala"],
			EUR: ["euro", "cent"], GBP: ["pound", "penny"], AED: ["dirham", "fils"] }[String(currency || "").toUpperCase()];
		var neg = num < 0;
		num = Math.abs(num);
		var s;
		if (!names) {
			var whole = Math.floor(num), frac = String(+(num - whole).toFixed(6)).split(".")[1];
			s = enWords(whole) + (frac ? " point " + frac.split("").map(function (d) { return d === "0" ? "zero" : EN_ONES[+d]; }).join(" ") : "");
		} else {
			var cents = Math.round(num * 100), u = Math.floor(cents / 100), c = cents % 100;
			var plural = function (w, n) { return n === 1 ? w : (w === "penny" ? "pence" : w + "s"); };
			s = enWords(u) + " " + plural(names[0], u) + (c ? " and " + enWords(c) + " " + plural(names[1], c) : "") + " only";
		}
		s = (neg ? "minus " : "") + s;
		return s.charAt(0).toUpperCase() + s.slice(1);
	});

	/**
	 * Converts a date to the Hijri (Umm al-Qura) calendar. Example: =HIJRI(TODAY()).
	 * @customfunction
	 * @param {number} date The date (a date cell or a date serial number).
	 * @param {string} [style] "long" (default, e.g. 12 رمضان 1447 هـ), "short" (1447/09/12) or "en".
	 * @returns {string} The Hijri date.
	 */
	Api.AddCustomFunction(function HIJRI(date, style) {
		var serial = typeof date === "number" ? date : parseFloat(date);
		if (!isFinite(serial)) return "#VALUE!";
		var d = new Date(Date.UTC(1899, 11, 30) + Math.floor(serial) * 86400000);
		var st = String(style || "long").toLowerCase();
		try {
			if (st === "short") {
				var parts = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { timeZone: "UTC", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(d);
				var get = function (t) { for (var i = 0; i < parts.length; i++) if (parts[i].type === t) return parts[i].value; return ""; };
				return get("year") + "/" + get("month") + "/" + get("day");
			}
			var loc = st === "en" ? "en-u-ca-islamic-umalqura" : "ar-u-ca-islamic-umalqura-nu-latn";
			return new Intl.DateTimeFormat(loc, { timeZone: "UTC", year: "numeric", month: "long", day: "numeric" }).format(d);
		} catch (e) {
			return "#N/A";
		}
	});

	/**
	 * Normalizes Arabic text for matching and lookups: removes diacritics and tatweel, unifies أ إ آ to ا and ى to ي. Example: =XLOOKUP(ARNORMALIZE(A2), ...).
	 * @customfunction
	 * @param {string} text The text to normalize.
	 * @param {boolean} [taMarbuta] TRUE to also turn ة into ه.
	 * @returns {string} The normalized text.
	 */
	Api.AddCustomFunction(function ARNORMALIZE(text, taMarbuta) {
		var s = String(text === null || text === undefined ? "" : text)
			.replace(/[ً-ْٰـ]/g, "").replace(/[إأآٱ]/g, "ا").replace(/ى/g, "ي")
			.replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/\s+/g, " ").trim();
		return taMarbuta ? s.replace(/ة/g, "ه") : s;
	});

	/**
	 * Writes the digits of a number or text with Arabic-Indic digits (٠١٢٣٤٥٦٧٨٩).
	 * @customfunction
	 * @param {any} value The number or text.
	 * @returns {string} The same text with Arabic-Indic digits.
	 */
	Api.AddCustomFunction(function ARDIGITS(value) {
		return String(value === null || value === undefined ? "" : value).replace(/[0-9]/g, function (d) { return AR_DIGITS.charAt(+d); });
	});

	/**
	 * Turns Arabic-Indic and Persian digits into Western digits, and returns a number when the result is one.
	 * @customfunction
	 * @param {any} value The text with Arabic-Indic digits, e.g. "١٢٣٫٥".
	 * @returns {any} The number (123.5), or the converted text.
	 */
	Api.AddCustomFunction(function LATINDIGITS(value) {
		var s = latin(value === null || value === undefined ? "" : value).replace(/٫/g, ".").replace(/٬/g, ",");
		return /^-?\d+(\.\d+)?$/.test(s.trim()) ? parseFloat(s) : s;
	});

	/**
	 * Returns the first number found in a text, e.g. =EXTRACTNUMBER("Total: EGP 1,250.75") gives 1250.75.
	 * @customfunction
	 * @param {string} text The text that contains a number.
	 * @param {number} [occurrence] Which number to return when there are several (1 = first).
	 * @returns {any} The number, or an empty text when there is none.
	 */
	Api.AddCustomFunction(function EXTRACTNUMBER(text, occurrence) {
		var s = latin(text === null || text === undefined ? "" : text).replace(/٫/g, ".").replace(/٬/g, ",");
		var all = s.match(/-?\d+(?:,\d{3})*(?:\.\d+)?/g);
		if (!all) return "";
		var i = Math.max(1, occurrence || 1) - 1;
		return i < all.length ? parseFloat(all[i].replace(/,/g, "")) : "";
	});

	/**
	 * Returns the first e-mail address found in a text.
	 * @customfunction
	 * @param {string} text The text that contains an e-mail address.
	 * @returns {string} The e-mail address, or an empty text.
	 */
	Api.AddCustomFunction(function EXTRACTEMAIL(text) {
		var m = String(text === null || text === undefined ? "" : text).match(/[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}/);
		return m ? m[0] : "";
	});
};
