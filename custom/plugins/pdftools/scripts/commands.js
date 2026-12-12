/* FortyOffice PDF Tools: the code that runs inside the PDF editor (Document Builder API).
 *
 * Every function here is sent to the editor as source text with Asc.plugin.callCommand, so it
 * cannot use closures: it reads its input from Asc.scope.p and returns plain JSON.
 * FOT.run(name, params) wraps it with try/catch and resolves to {ok, ...} or {ok:false, error}.
 *
 * Units: page sizes and positions are in points (pt); drawings take EMU (1 pt = 12700 EMU).
 */
(function (window) {
	"use strict";

	var C = {};

	// names given to the drawings we add, so Clean Up can find them again
	C.TAG_WATERMARK = "FortyOffice-Watermark";
	C.TAG_HEADER = "FortyOffice-HeaderFooter";
	C.TAG_OCR = "FortyOffice-OCR";

	C.info = function () {
		var d = Api.GetDocument();
		var n = d.GetPagesCount();
		var cur = 0;
		var sizes = [];
		for (var i = 0; i < n && i < 2000; i++) {
			var pg = d.GetPage(i);
			sizes.push([Math.round(pg.GetWidth()), Math.round(pg.GetHeight()), pg.GetRotation() || 0]);
		}
		return { ok: true, count: n, sizes: sizes, current: cur };
	};

	C.rotate = function () {
		var p = Asc.scope.p, d = Api.GetDocument(), n = 0;
		p.pages.forEach(function (i) {
			var pg = d.GetPage(i);
			if (!pg) return;
			var a = ((pg.GetRotation() || 0) + p.angle) % 360;
			if (a < 0) a += 360;
			if (pg.SetRotation(a)) n++;
		});
		return { ok: true, count: n };
	};

	C.remove = function () {
		var p = Asc.scope.p, d = Api.GetDocument(), n = 0;
		var pages = p.pages.slice().sort(function (a, b) { return b - a; });
		if (pages.length >= d.GetPagesCount())
			return { ok: false, error: "all" };
		pages.forEach(function (i) {
			if (d.RemovePage(i)) n++;
		});
		return { ok: true, count: n };
	};

	C.insertBlank = function () {
		var p = Asc.scope.p, d = Api.GetDocument(), n = 0;
		var pos = Math.max(0, Math.min(p.pos, d.GetPagesCount()));
		for (var k = 0; k < p.count; k++) {
			if (d.AddPage(pos + k, p.w || undefined, p.h || undefined)) n++;
		}
		return { ok: true, count: n };
	};

	// Rebuilds the document in a new page order (indexes may repeat or be left out).
	// Each page is cut out with Split and the pieces are merged back at the end, then the
	// old pages are removed, so annotations, fields and edits travel with their page.
	C.arrange = function () {
		var p = Asc.scope.p, d = Api.GetDocument();
		var n = d.GetPagesCount();
		var order = p.order.filter(function (i) { return i >= 0 && i < n; });
		if (!order.length)
			return { ok: false, error: "empty" };

		// consecutive ascending runs are cut as one piece (Split keeps pages in ascending order)
		var pieces = [], run = [order[0]];
		for (var k = 1; k < order.length; k++) {
			if (order[k] === run[run.length - 1] + 1) run.push(order[k]);
			else { pieces.push(run); run = [order[k]]; }
		}
		pieces.push(run);

		var files = pieces.map(function (r) { return d.Split(r); });
		if (!d.Merge(n, 0, files))
			return { ok: false, error: "merge" };
		for (var i = 0; i < n; i++)
			d.RemovePage(0);
		return { ok: true, count: d.GetPagesCount() };
	};

	// p.items: [{kind:"pdf", data:base64} | {kind:"image", data:dataUrl, w:pt, h:pt, pw:pt, ph:pt}]
	C.merge = function () {
		var p = Asc.scope.p, d = Api.GetDocument();
		var pos = Math.max(0, Math.min(p.pos, d.GetPagesCount()));
		var added = 0, failed = [];
		p.items.forEach(function (it, idx) {
			var before = d.GetPagesCount();
			try {
				if (it.kind === "pdf") {
					if (!d.Merge(pos, 0, [it.data])) { failed.push(idx); return; }
				} else {
					var pg = d.AddPage(pos, it.pw, it.ph);
					var img = Api.CreateImage(it.data, it.w * 12700, it.h * 12700);
					pg.AddObject(img);
					img.SetPosition(((it.pw - it.w) / 2) * 12700, ((it.ph - it.h) / 2) * 12700);
				}
			} catch (e) {
				failed.push(idx);
				return;
			}
			var diff = d.GetPagesCount() - before;
			pos += diff;
			added += diff;
		});
		return { ok: true, pages: added, failed: failed };
	};

	// p.groups: [[page indexes], ...] -> one base64 PDF per group
	C.split = function () {
		var p = Asc.scope.p, d = Api.GetDocument();
		var out = p.groups.map(function (g) { return d.Split(g).ToBase64(); });
		var removed = 0;
		if (p.removeAfter) {
			var all = {};
			p.groups.forEach(function (g) { g.forEach(function (i) { all[i] = true; }); });
			var idx = Object.keys(all).map(Number).sort(function (a, b) { return b - a; });
			if (idx.length < d.GetPagesCount()) {
				idx.forEach(function (i) { if (d.RemovePage(i)) removed++; });
			}
		}
		return { ok: true, files: out, removed: removed };
	};

	// text watermark or image watermark (p.kind), drawn on top of the page content
	C.watermark = function () {
		var p = Asc.scope.p, d = Api.GetDocument(), n = 0;
		var EMU = 12700;
		p.pages.forEach(function (i) {
			var pg = d.GetPage(i);
			if (!pg) return;
			var W = pg.GetWidth(), H = pg.GetHeight();
			var obj, w, h;
			if (p.kind === "image") {
				w = W * p.scale;
				h = w * p.ratio;
				obj = Api.CreateImage(p.image, w * EMU, h * EMU);
			} else {
				var diag = Math.sqrt(W * W + H * H);
				var rad = Math.abs(p.rotation) * Math.PI / 180;
				// box long enough for the text along its angle, never wider than the page diagonal
				w = Math.min(diag * 0.95, Math.max(W, (Math.abs(Math.cos(rad)) * W + Math.abs(Math.sin(rad)) * H) * 0.95));
				h = p.size * 1.6 * Math.max(1, p.text.split("\n").length);
				obj = Api.CreateShape("rect", w * EMU, h * EMU, Api.CreateNoFill(), Api.CreateStroke(0, Api.CreateNoFill()));
				var para = obj.GetContent().GetElement(0);
				para.SetJc("center");
				var prev = null;
				p.text.split("\n").forEach(function (line) {
					if (prev) prev.AddLineBreak();
					var run = para.AddText(line);
					run.SetFontSize(Math.round(p.size * 2));
					run.SetFontFamily(p.font);
					run.SetBold(!!p.bold);
					var fill = Api.CreateSolidFill(Api.CreateRGBColor(p.color[0], p.color[1], p.color[2]));
					try { fill.SetTransparent(1 - p.opacity); } catch (e) {}
					try { run.SetFill(fill); } catch (e) { run.SetColor(p.color[0], p.color[1], p.color[2]); }
					prev = run;
				});
				try { obj.SetVerticalTextAlign("center"); } catch (e) {}
			}
			var m = p.margin;
			var x = (W - w) / 2, y = (H - h) / 2;
			if (p.pos.indexOf("top") === 0) y = m;
			if (p.pos.indexOf("bottom") === 0) y = H - h - m;
			if (/left$/.test(p.pos)) x = m;
			if (/right$/.test(p.pos)) x = W - w - m;
			pg.AddObject(obj);
			obj.SetPosition(x * EMU, y * EMU);
			if (p.kind !== "image" && p.rotation)
				obj.SetRotation(p.rotation);
			try { obj.SetName(p.tag); } catch (e) {}
			n++;
		});
		return { ok: true, count: n };
	};

	// p.slots: {hl, hc, hr, fl, fc, fr} text templates; tokens are replaced per page
	C.headerFooter = function () {
		var p = Asc.scope.p, d = Api.GetDocument(), n = 0;
		var EMU = 12700;
		var total = d.GetPagesCount();
		function pad(num, len) {
			var s = String(num);
			while (s.length < len) s = "0" + s;
			return s;
		}
		p.pages.forEach(function (i, k) {
			var pg = d.GetPage(i);
			if (!pg) return;
			var W = pg.GetWidth(), H = pg.GetHeight();
			var m = p.margin;
			var boxW = (W - 2 * m) / 3;
			var boxH = p.size * 2.2;
			var num = p.start + k;
			var any = false;
			["hl", "hc", "hr", "fl", "fc", "fr"].forEach(function (slot) {
				var tpl = p.slots[slot];
				if (!tpl) return;
				var text = tpl.split("{page}").join(String(num))
					.split("{total}").join(String(p.totalOverride || total))
					.split("{date}").join(p.date)
					.split("{bates}").join(p.batesPrefix + pad(p.batesStart + k, p.batesDigits));
				var shape = Api.CreateShape("rect", boxW * EMU, boxH * EMU, Api.CreateNoFill(), Api.CreateStroke(0, Api.CreateNoFill()));
				var content = shape.GetContent();
				var para = content.GetElement(0);
				para.SetJc(slot[1] === "l" ? "left" : (slot[1] === "c" ? "center" : "right"));
				var run = para.AddText(text);
				run.SetFontSize(Math.round(p.size * 2));
				run.SetFontFamily(p.font);
				run.SetBold(!!p.bold);
				run.SetColor(p.color[0], p.color[1], p.color[2]);
				try { shape.SetVerticalTextAlign(slot[0] === "h" ? "top" : "bottom"); } catch (e) {}
				var col = slot[1] === "l" ? 0 : (slot[1] === "c" ? 1 : 2);
				pg.AddObject(shape);
				shape.SetPosition((m + col * boxW) * EMU, (slot[0] === "h" ? m : H - m - boxH) * EMU);
				try { shape.SetName(p.tag); } catch (e) {}
				any = true;
			});
			if (any) n++;
		});
		return { ok: true, count: n };
	};

	// removes drawings whose name starts with one of p.tags, and optionally all annotations
	C.cleanUp = function () {
		var p = Asc.scope.p, d = Api.GetDocument(), n = 0;
		p.pages.forEach(function (i) {
			var pg = d.GetPage(i);
			if (!pg) return;
			if (p.tags.length) {
				pg.GetAllDrawings().forEach(function (dr) {
					var name = "";
					try { name = dr.GetName() || ""; } catch (e) {}
					for (var t = 0; t < p.tags.length; t++) {
						if (name.indexOf(p.tags[t]) === 0) {
							if (dr.Delete()) n++;
							break;
						}
					}
				});
			}
			if (p.annots) {
				pg.GetAllAnnots().forEach(function (a) {
					var type = String(a.GetClassType() || "");
					if (/link/i.test(type)) return;
					if (a.Delete()) n++;
				});
			}
		});
		return { ok: true, count: n };
	};

	C.listAnnots = function () {
		var p = Asc.scope.p, d = Api.GetDocument(), out = [];
		p.pages.forEach(function (i) {
			var pg = d.GetPage(i);
			if (!pg) return;
			pg.GetAllAnnots().forEach(function (a) {
				var type = String(a.GetClassType() || "");
				if (/link/i.test(type)) return;
				var item = { page: i, type: type, author: "", text: "", date: 0 };
				try { item.author = a.GetAuthorName() || ""; } catch (e) {}
				try { item.text = a.GetContents() || ""; } catch (e) {}
				try { item.date = a.GetModDate() || a.GetCreationDate() || 0; } catch (e) {}
				try { if (!item.text && a.GetSubject) item.text = a.GetSubject() || ""; } catch (e) {}
				out.push(item);
			});
		});
		return { ok: true, items: out };
	};

	// text layer of each page (select the whole page, read the selection)
	C.pageText = function () {
		var p = Asc.scope.p, d = Api.GetDocument(), out = [];
		p.pages.forEach(function (i) {
			var pg = d.GetPage(i);
			if (!pg) { out.push(""); return; }
			var text = "";
			try {
				pg.SetSelection({ start: { x: 0, y: 0 }, end: { x: pg.GetWidth(), y: pg.GetHeight() } });
				text = pg.GetSelectedText() || "";
			} catch (e) {}
			out.push(text);
		});
		try {
			var last = d.GetPage(p.pages[p.pages.length - 1]);
			last && last.SetSelection({ start: { x: 0, y: 0 }, end: { x: 0, y: 0 } });
		} catch (e) {}
		return { ok: true, texts: out };
	};

	C.highlight = function () {
		var p = Asc.scope.p, d = Api.GetDocument(), n = 0;
		p.pages.forEach(function (i) {
			var pg = d.GetPage(i);
			if (!pg) return;
			var found = pg.Search({ text: p.text, matchCase: !!p.matchCase, wholeWords: !!p.wholeWords }) || [];
			found.forEach(function (quads) {
				if (!quads || !quads.length) return;
				var a = Api.CreateHighlightAnnot(quads);
				try { a.SetFillColor(Api.RGB(p.color[0], p.color[1], p.color[2])); } catch (e) {}
				try { a.SetOpacity(0.5); } catch (e) {}
				pg.AddObject(a);
				n++;
			});
		});
		return { ok: true, count: n };
	};

	C.redact = function () {
		var p = Asc.scope.p, d = Api.GetDocument(), n = 0;
		p.texts.forEach(function (text) {
			var annots = d.SearchAndRedact({ text: text, matchCase: true, wholeWords: false }) || [];
			n += annots.length;
		});
		var applied = false;
		if (p.apply && n > 0)
			applied = !!d.ApplyRedact();
		return { ok: true, count: n, applied: applied };
	};

	C.makeEditable = function () {
		var p = Asc.scope.p, d = Api.GetDocument(), n = 0;
		p.pages.forEach(function (i) {
			var pg = d.GetPage(i);
			if (!pg) return;
			try { pg.RecognizeContent(); n++; } catch (e) {}
		});
		return { ok: true, count: n };
	};

	// invisible text layer from OCR lines: p.lines = [{page, x, y, w, h, text}] in pt
	C.ocrLayer = function () {
		var p = Asc.scope.p, d = Api.GetDocument(), n = 0;
		var EMU = 12700;
		p.lines.forEach(function (ln) {
			var pg = d.GetPage(ln.page);
			if (!pg || !ln.text) return;
			var shape = Api.CreateShape("rect", Math.max(ln.w, 4) * EMU, Math.max(ln.h * 1.3, 4) * EMU, Api.CreateNoFill(), Api.CreateStroke(0, Api.CreateNoFill()));
			try { shape.SetPaddings(0, 0, 0, 0); } catch (e) {}
			var para = shape.GetContent().GetElement(0);
			para.SetJc("left");
			var run = para.AddText(ln.text);
			run.SetFontSize(Math.max(2, Math.round(ln.h * 0.85 * 2)));
			run.SetFontFamily("Arial");
			var fill = Api.CreateSolidFill(Api.CreateRGBColor(0, 0, 0));
			try { fill.SetTransparent(0.996); run.SetFill(fill); } catch (e) { run.SetColor(255, 255, 255); }
			pg.AddObject(shape);
			shape.SetPosition(ln.x * EMU, ln.y * EMU);
			try { shape.SetName(p.tag); } catch (e) {}
			n++;
		});
		return { ok: true, count: n };
	};

	function wrap(fn) {
		return "function () { try { var r = (" + fn.toString() + ")(); return r; } catch (e) { " +
			"return { ok: false, error: String((e && e.message) || e) }; } }";
	}

	window.FOT = window.FOT || {};
	window.FOT.C = C;
	window.FOT.run = function (name, params) {
		return new Promise(function (resolve) {
			window.Asc.scope = window.Asc.scope || {};
			window.Asc.scope.p = params || {};
			window.Asc.plugin.callCommand(wrap(C[name]), false, true, function (ret) {
				resolve(ret || { ok: false, error: "no result" });
			});
		});
	};
	window.FOT.method = function (name, args) {
		return new Promise(function (resolve) {
			window.Asc.plugin.executeMethod(name, args || [], function (ret) { resolve(ret); });
		});
	};
})(window);
