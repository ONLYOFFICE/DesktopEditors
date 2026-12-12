/* FortyOffice PDF Tools: helpers that do not touch the editor (page ranges, files, ZIP, downloads). */
(function (window) {
	"use strict";

	var U = {};

	// Arabic-Indic and Persian digits to ASCII, Arabic comma/semicolon to ASCII
	U.normalizeDigits = function (s) {
		return String(s || "")
			.replace(/[٠-٩]/g, function (c) { return String(c.charCodeAt(0) - 0x0660); })
			.replace(/[۰-۹]/g, function (c) { return String(c.charCodeAt(0) - 0x06F0); })
			.replace(/،/g, ",").replace(/؛/g, ";").replace(/[–—]/g, "-");
	};

	/**
	 * Parses "1-3, 5, 8-", "odd", "even", "all", "last" into 0-based page indexes (in the given order).
	 * keepOrder: keep order and duplicates (for reordering); otherwise sorted and unique.
	 * Returns null when the text is not a valid range.
	 */
	U.parseRange = function (text, count, keepOrder) {
		text = U.normalizeDigits(text).toLowerCase().trim();
		if (!text || text === "all" || text === "*")
			text = "1-" + count;
		var out = [];
		var parts = text.split(/[,\s]+/).filter(Boolean);
		for (var i = 0; i < parts.length; i++) {
			var part = parts[i].replace(/last|end/g, String(count));
			if (part === "odd" || part === "even") {
				for (var k = part === "odd" ? 1 : 2; k <= count; k += 2) out.push(k - 1);
				continue;
			}
			var m = /^(\d*)-(\d*)$/.exec(part);
			if (m) {
				var a = m[1] ? parseInt(m[1], 10) : 1;
				var b = m[2] ? parseInt(m[2], 10) : count;
				if (a < 1 || b < 1 || a > count || b > count) return null;
				if (a <= b) for (var x = a; x <= b; x++) out.push(x - 1);
				else for (var y = a; y >= b; y--) out.push(y - 1);
				continue;
			}
			if (/^\d+$/.test(part)) {
				var n = parseInt(part, 10);
				if (n < 1 || n > count) return null;
				out.push(n - 1);
				continue;
			}
			return null;
		}
		if (keepOrder)
			return out;
		var seen = {};
		return out.filter(function (v) { return seen[v] ? false : (seen[v] = true); }).sort(function (a, b) { return a - b; });
	};

	// "1-3; 4-10; 11-" -> [[0,1,2],[3..9],[10..]]
	U.parseGroups = function (text, count) {
		var groups = U.normalizeDigits(text).split(/;|\n/).map(function (s) { return s.trim(); }).filter(Boolean);
		var out = [];
		for (var i = 0; i < groups.length; i++) {
			var g = U.parseRange(groups[i], count, false);
			if (!g || !g.length) return null;
			out.push(g);
		}
		return out.length ? out : null;
	};

	U.chunk = function (pages, size) {
		var out = [];
		for (var i = 0; i < pages.length; i += size) out.push(pages.slice(i, i + size));
		return out;
	};

	U.hexToRgb = function (hex) {
		hex = String(hex || "#000000").replace("#", "");
		if (hex.length === 3) hex = hex.split("").map(function (c) { return c + c; }).join("");
		var n = parseInt(hex, 16) || 0;
		return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
	};

	U.readAsDataURL = function (file) {
		return new Promise(function (resolve, reject) {
			var r = new FileReader();
			r.onload = function () { resolve(r.result); };
			r.onerror = function () { reject(r.error); };
			r.readAsDataURL(file);
		});
	};

	U.dataUrlToBase64 = function (url) {
		var i = String(url).indexOf(",");
		return i >= 0 ? url.substring(i + 1) : url;
	};

	U.imageSize = function (dataUrl) {
		return new Promise(function (resolve, reject) {
			var img = new Image();
			img.onload = function () { resolve({ w: img.naturalWidth, h: img.naturalHeight }); };
			img.onerror = reject;
			img.src = dataUrl;
		});
	};

	U.base64ToBytes = function (b64) {
		var bin = atob(b64);
		var out = new Uint8Array(bin.length);
		for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
		return out;
	};

	// ---- minimal ZIP writer (store only), enough to bundle several PDFs into one download ----
	var CRC_TABLE = (function () {
		var t = new Uint32Array(256);
		for (var n = 0; n < 256; n++) {
			var c = n;
			for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
			t[n] = c >>> 0;
		}
		return t;
	})();

	U.crc32 = function (bytes) {
		var c = 0xFFFFFFFF;
		for (var i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
		return (c ^ 0xFFFFFFFF) >>> 0;
	};

	// files: [{name, bytes: Uint8Array}] -> Uint8Array of a .zip
	U.zip = function (files) {
		var enc = new TextEncoder();
		var chunks = [], central = [], offset = 0;
		var now = new Date();
		var dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
		var dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
		files.forEach(function (f) {
			var name = enc.encode(f.name);
			var crc = U.crc32(f.bytes);
			var size = f.bytes.length;
			var local = new DataView(new ArrayBuffer(30));
			local.setUint32(0, 0x04034b50, true);
			local.setUint16(4, 20, true);
			local.setUint16(6, 0x0800, true); // UTF-8 names
			local.setUint16(8, 0, true);
			local.setUint16(10, dosTime, true);
			local.setUint16(12, dosDate, true);
			local.setUint32(14, crc, true);
			local.setUint32(18, size, true);
			local.setUint32(22, size, true);
			local.setUint16(26, name.length, true);
			local.setUint16(28, 0, true);
			chunks.push(new Uint8Array(local.buffer), name, f.bytes);

			var cen = new DataView(new ArrayBuffer(46));
			cen.setUint32(0, 0x02014b50, true);
			cen.setUint16(4, 20, true);
			cen.setUint16(6, 20, true);
			cen.setUint16(8, 0x0800, true);
			cen.setUint16(10, 0, true);
			cen.setUint16(12, dosTime, true);
			cen.setUint16(14, dosDate, true);
			cen.setUint32(16, crc, true);
			cen.setUint32(20, size, true);
			cen.setUint32(24, size, true);
			cen.setUint16(28, name.length, true);
			cen.setUint32(42, offset, true);
			central.push(new Uint8Array(cen.buffer), name);
			offset += 30 + name.length + size;
		});
		var cenSize = central.reduce(function (s, c) { return s + c.length; }, 0);
		var end = new DataView(new ArrayBuffer(22));
		end.setUint32(0, 0x06054b50, true);
		end.setUint16(8, files.length, true);
		end.setUint16(10, files.length, true);
		end.setUint32(12, cenSize, true);
		end.setUint32(16, offset, true);
		var all = chunks.concat(central, [new Uint8Array(end.buffer)]);
		var total = all.reduce(function (s, c) { return s + c.length; }, 0);
		var out = new Uint8Array(total), pos = 0;
		all.forEach(function (c) { out.set(c, pos); pos += c.length; });
		return out;
	};

	// saves through the app's download handler, which shows the system "Save as" dialog
	U.download = function (name, data, mime) {
		var blob = data instanceof Blob ? data : new Blob([data], { type: mime || "application/octet-stream" });
		var url = URL.createObjectURL(blob);
		var a = document.createElement("a");
		a.href = url;
		a.download = name;
		a.style.display = "none";
		document.body.appendChild(a);
		a.click();
		setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 60000);
	};

	U.safeName = function (s) {
		return String(s || "document").replace(/[\\/:*?"<>|]+/g, "_").trim() || "document";
	};

	U.escapeHtml = function (s) {
		return String(s).replace(/[&<>"']/g, function (c) {
			return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c];
		});
	};

	U.loadScript = function (src) {
		return new Promise(function (resolve, reject) {
			var s = document.createElement("script");
			s.src = src;
			s.onload = resolve;
			s.onerror = reject;
			document.head.appendChild(s);
		});
	};

	// patterns for Smart Redact; digits also match Arabic-Indic and Persian digits
	var D = "[0-9\\u0660-\\u0669\\u06F0-\\u06F9]";
	U.PATTERNS = {
		email: /[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}/g,
		phone: new RegExp("(?:\\+|00)?" + D + "[" + D.slice(1, -1) + "\\s\\-().]{7,}" + D, "g"),
		nid: new RegExp("(?<!" + D + ")[23\\u0662\\u0663]" + D + "{13}(?!" + D + ")", "g"),
		card: new RegExp("(?<!" + D + ")(?:" + D + "[ \\-]?){12,18}" + D + "(?!" + D + ")", "g"),
		iban: /\b[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]){11,30}\b/g,
		url: /\b(?:https?:\/\/|www\.)[^\s<>"']+/gi,
		date: new RegExp("(?:" + D + "{1,2}[\\/.\\-]" + D + "{1,2}[\\/.\\-]" + D + "{2,4}|" + D + "{4}[\\/.\\-]" + D + "{1,2}[\\/.\\-]" + D + "{1,2})", "g")
	};

	// Luhn check keeps "card" from matching every long number
	U.luhn = function (s) {
		var digits = U.normalizeDigits(s).replace(/\D/g, "");
		if (digits.length < 13 || digits.length > 19) return false;
		var sum = 0, dbl = false;
		for (var i = digits.length - 1; i >= 0; i--) {
			var d = digits.charCodeAt(i) - 48;
			if (dbl) { d *= 2; if (d > 9) d -= 9; }
			sum += d;
			dbl = !dbl;
		}
		return sum % 10 === 0;
	};

	window.FOT = window.FOT || {};
	window.FOT.U = U;
	if (typeof module !== "undefined") module.exports = U;
})(typeof window !== "undefined" ? window : globalThis);
