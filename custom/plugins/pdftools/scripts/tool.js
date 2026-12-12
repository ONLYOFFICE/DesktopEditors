/* FortyOffice PDF Tools: the dialog window. One page serves every tool; ?tool=<id> picks the form. */
(function (window, document) {
	"use strict";

	var T = function () { return window.FOT.t.apply(null, arguments); };
	var U = window.FOT.U;
	var C = window.FOT.C;
	var run = window.FOT.run;
	var method = window.FOT.method;

	var query = new URLSearchParams(window.location.search);
	var TOOL = query.get("tool") || "rotate";
	var doc = { count: 1, current: 0, sizes: [], title: "document" };
	var busy = false;
	var current = null; // the active tool definition
	var lastFiles = null; // split results, for "Save again"

	// ---------- small DOM helpers ----------
	function $(id) { return document.getElementById(id); }

	function el(tag, attrs, children) {
		var e = document.createElement(tag);
		attrs = attrs || {};
		Object.keys(attrs).forEach(function (k) {
			var v = attrs[k];
			if (v === undefined || v === null || v === false) return;
			if (k === "text") e.textContent = v;
			else if (k === "html") e.innerHTML = v;
			else if (k === "class") e.className = v;
			else if (k.indexOf("on") === 0) e.addEventListener(k.substring(2), v);
			else if (v === true) e.setAttribute(k, "");
			else e.setAttribute(k, v);
		});
		(children || []).forEach(function (c) {
			if (c === null || c === undefined) return;
			e.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
		});
		return e;
	}

	function row(label, control, hint) {
		return el("div", { class: "fot-row" }, [
			label ? el("label", { class: "fot-label", for: control && control.id, text: label }) : el("span", { class: "fot-label" }),
			el("div", { class: "fot-control" }, [control, hint ? el("div", { class: "fot-hint", text: hint }) : null])
		]);
	}

	function input(id, value, attrs) {
		attrs = attrs || {};
		attrs.id = id;
		attrs.class = "form-control fot-input " + (attrs.class || "");
		attrs.type = attrs.type || "text";
		var e = el("input", attrs);
		if (value !== undefined) e.value = value;
		return e;
	}

	function textarea(id, value, attrs) {
		attrs = attrs || {};
		attrs.id = id;
		attrs.class = "form-control fot-input fot-textarea";
		var e = el("textarea", attrs);
		e.value = value || "";
		return e;
	}

	function select(id, options, value) {
		var s = el("select", { id: id, class: "form-control fot-input" });
		options.forEach(function (o) {
			var opt = el("option", { value: o[0], text: o[1] });
			s.appendChild(opt);
		});
		if (value !== undefined) s.value = value;
		return s;
	}

	function check(id, label, checked) {
		var c = el("input", { type: "checkbox", id: id });
		c.checked = !!checked;
		return el("label", { class: "fot-check" }, [c, el("span", { text: label })]);
	}

	function note(text, kind) {
		return el("div", { class: "fot-note" + (kind ? " fot-note-" + kind : ""), text: text });
	}

	function val(id) { var e = $(id); return e ? e.value : ""; }
	function checked(id) { var e = $(id); return !!(e && e.checked); }
	function num(id, def) {
		var n = parseFloat(U.normalizeDigits(val(id)));
		return isNaN(n) ? def : n;
	}

	function setStatus(text, kind) {
		var s = $("status");
		s.textContent = text || "";
		s.className = "fot-status" + (kind ? " fot-status-" + kind : "");
	}

	function setBusy(on, text) {
		busy = on;
		$("btn-apply").disabled = on;
		$("btn-secondary").disabled = on;
		document.body.classList.toggle("fot-busy", on);
		if (on) setStatus(text || T("Working..."), "busy");
	}

	function fail(msg) {
		setStatus(msg, "error");
		return false;
	}

	// page range picker: all / current / custom
	function rangePicker(prefix, mode) {
		var sel = select(prefix + "-mode", [
			["all", T("All pages")],
			["current", T("Current page") + " (" + (doc.current + 1) + ")"],
			["custom", T("Custom range")]
		], mode || "all");
		var inp = input(prefix + "-text", "", { placeholder: T("e.g. 1-3, 5, 8-") });
		inp.hidden = sel.value !== "custom";
		sel.addEventListener("change", function () {
			inp.hidden = sel.value !== "custom";
			if (!inp.hidden) inp.focus();
		});
		var wrap = el("div", { class: "fot-range" }, [sel, inp]);
		wrap.id = prefix + "-wrap";
		return row(T("Pages:"), wrap, T("The document has %1 pages.", doc.count) + " " + T("Page range help"));
	}

	function rangePages(prefix) {
		var mode = val(prefix + "-mode");
		if (mode === "all") return U.parseRange("all", doc.count);
		if (mode === "current") return [doc.current];
		var pages = U.parseRange(val(prefix + "-text"), doc.count, false);
		if (!pages) throw new Error(T("Invalid page range."));
		if (!pages.length) throw new Error(T("No pages selected."));
		return pages;
	}

	function result(r) {
		if (!r || r.ok === false)
			throw new Error((r && r.error) || "unknown error");
		return r;
	}

	async function refreshInfo() {
		try {
			var info = await run("info", {});
			if (info && info.ok) {
				doc.count = info.count;
				doc.sizes = info.sizes;
			}
		} catch (e) {}
		try {
			var cur = await method("GetCurrentPage");
			if (typeof cur === "number" && cur >= 0) doc.current = cur;
		} catch (e) {}
		if (doc.current >= doc.count) doc.current = Math.max(0, doc.count - 1);
	}

	function colorInput(id, value) {
		return input(id, value, { type: "color", class: "fot-color" });
	}

	function fontRow() {
		var font = input("font", "Arial", { list: "fot-fonts" });
		var dl = el("datalist", { id: "fot-fonts" }, ["Arial", "Almarai", "Times New Roman", "Calibri", "Tahoma", "Verdana", "Courier New", "Georgia", "Segoe UI", "Helvetica"].map(function (f) {
			return el("option", { value: f });
		}));
		return row(T("Font:"), el("div", { class: "fot-inline" }, [font, dl, check("bold", T("Bold"), true)]));
	}

	// ---------- tools ----------
	var TOOLS = {};

	TOOLS.rotate = {
		title: "Rotate pages",
		build: function (f) {
			f.appendChild(rangePicker("pages", "all"));
			f.appendChild(row(T("Rotate by:"), select("angle", [["90", T("90° clockwise")], ["-90", T("90° counterclockwise")], ["180", T("180°")]], "90")));
		},
		apply: async function () {
			var pages = rangePages("pages");
			var r = result(await run("rotate", { pages: pages, angle: parseInt(val("angle"), 10) }));
			setStatus(T("Rotated %1 pages.", r.count), "ok");
		}
	};

	TOOLS.remove = {
		title: "Delete pages",
		build: function (f) {
			f.appendChild(rangePicker("pages", "current"));
			f.appendChild(note(T("Delete warning"), "warn"));
		},
		apply: async function () {
			var pages = rangePages("pages");
			if (pages.length >= doc.count) return fail(T("You cannot delete every page of the document."));
			var r = await run("remove", { pages: pages });
			if (r && r.error === "all") return fail(T("You cannot delete every page of the document."));
			result(r);
			setStatus(T("Deleted %1 pages.", r.count), "ok");
		}
	};

	var PAGE_SIZES = {
		same: null,
		a4p: [595.28, 841.89], a4l: [841.89, 595.28],
		letp: [612, 792], letl: [792, 612],
		a3p: [841.89, 1190.55], a5p: [419.53, 595.28]
	};

	TOOLS.insert = {
		title: "Insert blank pages",
		build: function (f) {
			f.appendChild(row(T("Number of pages:"), input("count", "1", { type: "number", min: "1", max: "500" })));
			f.appendChild(row(T("Insert after page:"), input("after", String(doc.current + 1), { type: "number", min: "0", max: String(doc.count) }), T("(0 = at the beginning)")));
			f.appendChild(row(T("Page size:"), select("size", [
				["same", T("Same as neighbouring page")], ["a4p", T("A4 portrait")], ["a4l", T("A4 landscape")],
				["letp", T("Letter portrait")], ["letl", T("Letter landscape")], ["a3p", T("A3 portrait")], ["a5p", T("A5 portrait")]
			], "same")));
		},
		apply: async function () {
			var count = Math.max(1, Math.min(500, Math.round(num("count", 1))));
			var after = Math.max(0, Math.min(doc.count, Math.round(num("after", doc.current + 1))));
			var size = PAGE_SIZES[val("size")];
			var r = result(await run("insertBlank", { pos: after, count: count, w: size ? size[0] : 0, h: size ? size[1] : 0 }));
			setStatus(T("Inserted %1 pages.", r.count), "ok");
		}
	};

	TOOLS.arrange = {
		title: "Reorder pages",
		build: function (f) {
			f.appendChild(row(T("New page order:"), textarea("order", "1-" + doc.count, { rows: "3" }), T("Reorder help")));
		},
		apply: async function () {
			var order = U.parseRange(val("order"), doc.count, true);
			if (!order) return fail(T("Invalid page range."));
			if (!order.length) return fail(T("No pages selected."));
			var r = result(await run("arrange", { order: order }));
			setStatus(T("Reordered: the document now has %1 pages.", r.count), "ok");
		}
	};

	TOOLS.reverse = {
		title: "Reverse page order",
		build: function (f) {
			f.appendChild(rangePicker("pages", "all"));
			f.appendChild(note(T("Reorder hint reverse")));
		},
		apply: async function () {
			var sel = rangePages("pages");
			if (sel.length < 2) return fail(T("No pages selected."));
			var order = [], rev = sel.slice().reverse(), k = 0;
			for (var i = 0; i < doc.count; i++)
				order.push(sel.indexOf(i) >= 0 ? rev[k++] : i);
			var r = result(await run("arrange", { order: order }));
			setStatus(T("Reordered: the document now has %1 pages.", r.count), "ok");
		}
	};

	TOOLS.duplicate = {
		title: "Duplicate pages",
		build: function (f) {
			f.appendChild(rangePicker("pages", "current"));
			f.appendChild(row(T("Copies of each page:"), input("copies", "1", { type: "number", min: "1", max: "50" })));
			f.appendChild(row(T("Put copies:"), select("where", [["after", T("Right after each page")], ["end", T("At the end of the document")]], "after")));
		},
		apply: async function () {
			var sel = rangePages("pages");
			var copies = Math.max(1, Math.min(50, Math.round(num("copies", 1))));
			var order = [], i, c;
			if (val("where") === "after") {
				for (i = 0; i < doc.count; i++) {
					order.push(i);
					if (sel.indexOf(i) >= 0) for (c = 0; c < copies; c++) order.push(i);
				}
			} else {
				for (i = 0; i < doc.count; i++) order.push(i);
				for (c = 0; c < copies; c++) order = order.concat(sel);
			}
			var r = result(await run("arrange", { order: order }));
			setStatus(T("Reordered: the document now has %1 pages.", r.count), "ok");
		}
	};

	// ---- merge ----
	var mergeFiles = [];

	function renderMergeList() {
		var list = $("merge-list");
		list.innerHTML = "";
		mergeFiles.forEach(function (file, i) {
			var isPdf = /\.pdf$/i.test(file.name) || file.type === "application/pdf";
			list.appendChild(el("li", { class: "fot-file" }, [
				el("span", { class: "fot-file-kind " + (isPdf ? "pdf" : "img"), text: isPdf ? "PDF" : "IMG" }),
				el("span", { class: "fot-file-name", text: file.name, title: file.name }),
				el("span", { class: "fot-file-size", text: (file.size / 1048576).toFixed(1) + " MB" }),
				el("button", { type: "button", class: "fot-icon-btn", title: T("Move up"), text: "▲", disabled: i === 0, onclick: function () {
					mergeFiles.splice(i - 1, 0, mergeFiles.splice(i, 1)[0]); renderMergeList();
				} }),
				el("button", { type: "button", class: "fot-icon-btn", title: T("Move down"), text: "▼", disabled: i === mergeFiles.length - 1, onclick: function () {
					mergeFiles.splice(i + 1, 0, mergeFiles.splice(i, 1)[0]); renderMergeList();
				} }),
				el("button", { type: "button", class: "fot-icon-btn", title: T("Remove"), text: "✕", onclick: function () {
					mergeFiles.splice(i, 1); renderMergeList();
				} })
			]));
		});
	}

	function dropZone(id, accept, multiple, onFiles) {
		var fileInput = el("input", { type: "file", id: id, accept: accept, multiple: multiple, hidden: true });
		var zone = el("div", { class: "fot-drop", tabindex: "0", role: "button" }, [
			el("div", { class: "fot-drop-icon", text: "⇪" }),
			el("div", { text: T("Drop files here or click to choose") })
		]);
		zone.addEventListener("click", function () { fileInput.click(); });
		zone.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") fileInput.click(); });
		zone.addEventListener("dragover", function (e) { e.preventDefault(); zone.classList.add("over"); });
		zone.addEventListener("dragleave", function () { zone.classList.remove("over"); });
		zone.addEventListener("drop", function (e) {
			e.preventDefault();
			zone.classList.remove("over");
			onFiles(Array.prototype.slice.call(e.dataTransfer.files || []));
		});
		fileInput.addEventListener("change", function () {
			onFiles(Array.prototype.slice.call(fileInput.files || []));
			fileInput.value = "";
		});
		return el("div", {}, [zone, fileInput]);
	}

	TOOLS.merge = {
		title: "Merge",
		build: function (f) {
			f.appendChild(row(T("Files to insert (PDF, PNG, JPG):"), el("div", {}, [
				dropZone("merge-input", ".pdf,application/pdf,image/png,image/jpeg,image/gif,image/bmp,image/webp", true, function (files) {
					files.forEach(function (file) {
						if (/\.pdf$/i.test(file.name) || /^image\//.test(file.type) || file.type === "application/pdf")
							mergeFiles.push(file);
						else
							setStatus(T("Unsupported file: %1", file.name), "error");
					});
					renderMergeList();
				}),
				el("ul", { id: "merge-list", class: "fot-files" })
			])));
			var where = select("where", [["end", T("End of document")], ["start", T("Beginning of document")], ["after", T("After page:")]], "end");
			var after = input("after", String(doc.current + 1), { type: "number", min: "0", max: String(doc.count), class: "fot-small" });
			after.hidden = true;
			where.addEventListener("change", function () { after.hidden = where.value !== "after"; });
			f.appendChild(row(T("Insert at:"), el("div", { class: "fot-inline" }, [where, after])));
			f.appendChild(row(T("Image pages:"), select("imgmode", [["a4", T("Fit each image on an A4 page")], ["native", T("Page the size of the image")]], "a4")));
			renderMergeList();
		},
		apply: async function () {
			if (!mergeFiles.length) return fail(T("Add at least one file."));
			var pos = val("where") === "start" ? 0 : (val("where") === "after" ? Math.max(0, Math.min(doc.count, Math.round(num("after", doc.count)))) : doc.count);
			var items = [], names = [];
			for (var i = 0; i < mergeFiles.length; i++) {
				var file = mergeFiles[i];
				setBusy(true, T("Working...") + " " + file.name);
				var dataUrl;
				try { dataUrl = await U.readAsDataURL(file); } catch (e) { return fail(T("Could not read %1.", file.name)); }
				if (/\.pdf$/i.test(file.name) || file.type === "application/pdf") {
					items.push({ kind: "pdf", data: U.dataUrlToBase64(dataUrl) });
				} else {
					var sz;
					try { sz = await U.imageSize(dataUrl); } catch (e) { return fail(T("Could not read %1.", file.name)); }
					var w = sz.w * 0.75, h = sz.h * 0.75, pw = w, ph = h; // 96 dpi px -> pt
					if (val("imgmode") === "a4") {
						var land = sz.w > sz.h;
						pw = land ? 841.89 : 595.28;
						ph = land ? 595.28 : 841.89;
						var k = Math.min((pw - 36) / w, (ph - 36) / h);
						w *= k; h *= k;
					}
					items.push({ kind: "image", data: dataUrl, w: w, h: h, pw: pw, ph: ph });
				}
				names.push(file.name);
			}
			setBusy(true);
			var r = result(await run("merge", { pos: pos, items: items }));
			var failed = (r.failed || []).map(function (i) { return names[i]; });
			if (failed.length)
				setStatus(T("Password-protected or damaged PDF: %1", failed.join(", ")), "error");
			else
				setStatus(T("Inserted %1 files (%2 pages).", items.length, r.pages), "ok");
			mergeFiles = mergeFiles.filter(function (f, i) { return (r.failed || []).indexOf(i) >= 0; });
			renderMergeList();
		}
	};

	// ---- split / extract ----
	function rangeLabel(pages) {
		if (!pages.length) return "";
		var parts = [], start = pages[0], prev = pages[0];
		for (var i = 1; i <= pages.length; i++) {
			if (i < pages.length && pages[i] === prev + 1) { prev = pages[i]; continue; }
			parts.push(start === prev ? String(start + 1) : (start + 1) + "-" + (prev + 1));
			if (i < pages.length) { start = prev = pages[i]; }
		}
		return parts.join(",");
	}

	function saveSplit() {
		if (!lastFiles || !lastFiles.length) return;
		if (lastFiles.length === 1) {
			U.download(lastFiles[0].name, lastFiles[0].bytes, "application/pdf");
		} else {
			U.download(U.safeName(val("fname")) + ".zip", U.zip(lastFiles), "application/zip");
		}
	}

	TOOLS.split = {
		title: "Split",
		secondary: { text: "Save again", onclick: saveSplit },
		build: function (f) {
			var mode = select("mode", [
				["extract", T("Extract pages into one PDF")],
				["ranges", T("One PDF per range (separate ranges with ;)")],
				["every", T("Split every N pages")],
				["single", T("Every page as a separate PDF")]
			], "extract");
			f.appendChild(row(T("Mode:"), mode));
			var r1 = rangePicker("pages", "custom");
			var r2 = row(T("Ranges:"), input("groups", "", { placeholder: T("e.g. 1-3; 4-10; 11-") }));
			var r3 = row(T("Pages per file:"), input("every", "1", { type: "number", min: "1" }));
			f.appendChild(r1); f.appendChild(r2); f.appendChild(r3);
			function sync() {
				r1.hidden = mode.value !== "extract";
				r2.hidden = mode.value !== "ranges";
				r3.hidden = mode.value !== "every";
			}
			mode.addEventListener("change", sync);
			sync();
			f.appendChild(row(T("File name:"), input("fname", U.safeName(doc.title).replace(/\.pdf$/i, ""))));
			f.appendChild(row("", check("removeAfter", T("Remove extracted pages from this document"), false)));
			f.appendChild(note(T("Several files are saved together in one .zip archive.")));
		},
		apply: async function () {
			var groups;
			var mode = val("mode");
			if (mode === "extract") groups = [rangePages("pages")];
			else if (mode === "ranges") { groups = U.parseGroups(val("groups"), doc.count); if (!groups) return fail(T("Invalid page range.")); }
			else if (mode === "every") groups = U.chunk(U.parseRange("all", doc.count), Math.max(1, Math.round(num("every", 1))));
			else groups = U.chunk(U.parseRange("all", doc.count), 1);
			var r = result(await run("split", { groups: groups, removeAfter: checked("removeAfter") && mode === "extract" }));
			var base = U.safeName(val("fname"));
			lastFiles = r.files.map(function (b64, i) {
				return { name: base + (groups.length > 1 || mode === "extract" ? "_p" + rangeLabel(groups[i]) : "") + ".pdf", bytes: U.base64ToBytes(b64) };
			});
			setStatus(T("Created %1 files. Choose where to save them.", lastFiles.length), "ok");
			$("btn-secondary").hidden = false;
			saveSplit();
		}
	};

	// ---- watermark ----
	var wmImage = null;

	TOOLS.watermark = {
		title: "Watermark",
		build: function (f) {
			var kind = select("kind", [["text", T("Text")], ["image", T("Image")]], "text");
			f.appendChild(row(T("Type:"), kind));
			var textBox = el("div", {}, [
				row(T("Watermark text:"), textarea("text", T("CONFIDENTIAL"), { rows: "2" })),
				fontRow(),
				row(T("Size:"), el("div", { class: "fot-inline" }, [
					input("size", "60", { type: "number", min: "6", max: "400", class: "fot-small" }),
					el("span", { class: "fot-unit", text: "pt" }),
					el("span", { class: "fot-gap" }),
					el("label", { class: "fot-label-inline", for: "color", text: T("Color:") }),
					colorInput("color", "#C0392B")
				])),
				row(T("Rotation:"), select("rotation", [["-45", T("Diagonal (-45°)")], ["0", T("Horizontal")], ["45", T("Diagonal (45°)")], ["-90", T("Vertical")]], "-45"))
			]);
			var imgBox = el("div", {}, [
				row(T("Image file:"), dropZone("wm-input", "image/png,image/jpeg,image/gif,image/bmp,image/webp", false, async function (files) {
					if (!files.length) return;
					var dataUrl = await U.readAsDataURL(files[0]);
					var sz = await U.imageSize(dataUrl);
					wmImage = { data: dataUrl, ratio: sz.h / sz.w, name: files[0].name };
					$("wm-name").textContent = files[0].name;
				})),
				row("", el("div", { id: "wm-name", class: "fot-hint" })),
				row(T("Width (% of page):"), input("scale", "40", { type: "number", min: "5", max: "100", class: "fot-small" }))
			]);
			f.appendChild(textBox);
			f.appendChild(imgBox);
			f.appendChild(row(T("Opacity:"), el("div", { class: "fot-inline" }, [
				el("input", { type: "range", id: "opacity", min: "5", max: "100", value: "30", class: "fot-slider",
					oninput: function () { $("opacity-val").textContent = this.value + "%"; } }),
				el("span", { id: "opacity-val", class: "fot-unit", text: "30%" })
			])));
			f.appendChild(row(T("Position:"), select("pos", [
				["center", T("Center")], ["top", T("Top")], ["bottom", T("Bottom")],
				["top-left", T("Top left")], ["top-right", T("Top right")], ["bottom-left", T("Bottom left")], ["bottom-right", T("Bottom right")]
			], "center")));
			f.appendChild(rangePicker("pages", "all"));
			function sync() {
				textBox.hidden = kind.value !== "text";
				imgBox.hidden = kind.value !== "image";
			}
			kind.addEventListener("change", sync);
			sync();
		},
		apply: async function () {
			var pages = rangePages("pages");
			var p = {
				pages: pages, kind: val("kind"), pos: val("pos"), margin: 36,
				opacity: Math.max(0.05, Math.min(1, num("opacity", 30) / 100)), tag: C.TAG_WATERMARK
			};
			if (p.kind === "image") {
				if (!wmImage) return fail(T("Choose an image."));
				p.image = wmImage.data;
				p.ratio = wmImage.ratio;
				p.scale = Math.max(0.05, Math.min(1, num("scale", 40) / 100));
			} else {
				p.text = val("text").trim();
				if (!p.text) return fail(T("Enter the watermark text."));
				p.font = val("font") || "Arial";
				p.bold = checked("bold");
				p.size = Math.max(6, Math.min(400, num("size", 60)));
				p.color = U.hexToRgb(val("color"));
				p.rotation = parseInt(val("rotation"), 10) || 0;
			}
			var r = result(await run("watermark", p));
			setStatus(T("Added a watermark to %1 pages.", r.count), "ok");
		}
	};

	// ---- header & footer ----
	TOOLS.header = {
		title: "Header & Footer",
		build: function (f) {
			var presets = select("preset", [
				["", "—"],
				["pxofy", T("Page X of Y (bottom center)")],
				["pnum", T("Page number (bottom right)")],
				["bates", T("Bates number (bottom right)")],
				["date", T("Date (top right)")]
			], "");
			presets.addEventListener("change", function () {
				var v = presets.value;
				["hl", "hc", "hr", "fl", "fc", "fr"].forEach(function (s) { if (v) $(s).value = ""; });
				if (v === "pxofy") $("fc").value = T("Page {page} of {total}");
				if (v === "pnum") $("fr").value = "{page}";
				if (v === "bates") $("fr").value = "{bates}";
				if (v === "date") $("hr").value = "{date}";
			});
			f.appendChild(row(T("Presets:"), presets));
			var grid = el("div", { class: "fot-grid3" }, [
				input("hl", "", { placeholder: T("Header left:").replace(":", "") }),
				input("hc", "", { placeholder: T("Header center:").replace(":", "") }),
				input("hr", "", { placeholder: T("Header right:").replace(":", "") }),
				input("fl", "", { placeholder: T("Footer left:").replace(":", "") }),
				input("fc", T("Page {page} of {total}"), { placeholder: T("Footer center:").replace(":", "") }),
				input("fr", "", { placeholder: T("Footer right:").replace(":", "") })
			]);
			f.appendChild(row("", grid, T("Tokens help")));
			f.appendChild(fontRow());
			f.appendChild(row(T("Size:"), el("div", { class: "fot-inline" }, [
				input("size", "10", { type: "number", min: "5", max: "72", class: "fot-small" }),
				el("span", { class: "fot-unit", text: "pt" }),
				el("span", { class: "fot-gap" }),
				el("label", { class: "fot-label-inline", for: "color", text: T("Color:") }),
				colorInput("color", "#333333"),
				el("span", { class: "fot-gap" }),
				el("label", { class: "fot-label-inline", for: "margin", text: T("Margin (pt):") }),
				input("margin", "24", { type: "number", min: "0", max: "200", class: "fot-small" })
			])));
			f.appendChild(row(T("Start numbering at:"), input("start", "1", { type: "number", class: "fot-small" })));
			f.appendChild(row(T("Bates prefix:"), el("div", { class: "fot-inline" }, [
				input("bprefix", "DOC-", { class: "fot-medium" }),
				el("span", { class: "fot-gap" }),
				el("label", { class: "fot-label-inline", for: "bdigits", text: T("Bates digits:") }),
				input("bdigits", "6", { type: "number", min: "1", max: "12", class: "fot-small" })
			])));
			f.appendChild(rangePicker("pages", "all"));
		},
		apply: async function () {
			var slots = {};
			var any = false;
			["hl", "hc", "hr", "fl", "fc", "fr"].forEach(function (s) { slots[s] = val(s).trim(); if (slots[s]) any = true; });
			if (!any) return fail(T("Fill at least one position."));
			var pages = rangePages("pages");
			var start = Math.round(num("start", 1));
			var r = result(await run("headerFooter", {
				pages: pages, slots: slots, font: val("font") || "Arial", bold: checked("bold"),
				size: Math.max(5, Math.min(72, num("size", 10))), color: U.hexToRgb(val("color")),
				margin: Math.max(0, num("margin", 24)), start: start,
				totalOverride: pages.length + start - 1,
				date: new Date().toLocaleDateString(window.FOT.isArabic() ? "ar-EG" : undefined),
				batesPrefix: val("bprefix"), batesStart: start, batesDigits: Math.max(1, Math.min(12, Math.round(num("bdigits", 6)))),
				tag: C.TAG_HEADER
			}));
			setStatus(T("Added headers/footers to %1 pages.", r.count), "ok");
		}
	};

	// ---- smart redact ----
	var redactFound = [];

	TOOLS.redact = {
		title: "Smart Redact",
		secondary: { text: "Find", onclick: function () { guard(findRedactions); } },
		build: function (f) {
			var boxes = el("div", { class: "fot-checks" }, [
				check("p-email", T("Email addresses"), true),
				check("p-phone", T("Phone numbers"), true),
				check("p-nid", T("National ID numbers (14 digits)"), true),
				check("p-card", T("Credit card numbers"), true),
				check("p-iban", T("IBAN / bank accounts"), false),
				check("p-url", T("Web links"), false),
				check("p-date", T("Dates"), false)
			]);
			f.appendChild(row(T("Look for:"), boxes));
			f.appendChild(row(T("Words or phrases (one per line):"), textarea("words", "", { rows: "3" })));
			f.appendChild(row(T("Regular expression (advanced):"), input("regex", "", { dir: "ltr" })));
			f.appendChild(rangePicker("pages", "all"));
			f.appendChild(el("div", { id: "redact-results", class: "fot-results" }));
			f.appendChild(note(T("Redact warning"), "warn"));
			$("btn-apply").textContent = T("Mark for redaction");
		},
		apply: async function () {
			if (!redactFound.length) {
				await findRedactions();
				if (!redactFound.length) return;
			}
			var texts = [];
			document.querySelectorAll("#redact-results input[type=checkbox]").forEach(function (c) {
				if (c.checked) texts.push(redactFound[parseInt(c.getAttribute("data-i"), 10)].text);
			});
			if (!texts.length) return fail(T("Nothing found."));
			var applyNow = checked("applyNow");
			var r = result(await run("redact", { texts: texts, apply: applyNow }));
			setStatus(applyNow && r.applied ? T("Redacted %1 areas permanently.", r.count) : T("Marked %1 areas. Review them, then use Redact > Apply redaction.", r.count), "ok");
			redactFound = [];
			$("redact-results").innerHTML = "";
		}
	};

	async function pageTexts(pages) {
		var r = result(await run("pageText", { pages: pages }));
		return r.texts;
	}

	async function findRedactions() {
		var pages = rangePages("pages");
		setBusy(true);
		var texts = await pageTexts(pages);
		var found = {}; // text -> {text, kind, count}
		function add(text, kind) {
			text = String(text).replace(/[\s.,;:)\]]+$/, "").replace(/^[\s(\[]+/, "");
			if (text.length < 2) return;
			if (!found[text]) found[text] = { text: text, kind: kind, count: 0 };
			found[text].count++;
		}
		var kinds = ["email", "phone", "nid", "card", "iban", "url", "date"].filter(function (k) { return checked("p-" + k); });
		var words = val("words").split("\n").map(function (s) { return s.trim(); }).filter(Boolean);
		var custom = null;
		if (val("regex").trim()) {
			try { custom = new RegExp(val("regex").trim(), "g"); } catch (e) { setBusy(false); return fail(T("Error: %1", e.message)); }
		}
		texts.forEach(function (text) {
			kinds.forEach(function (k) {
				(text.match(U.PATTERNS[k]) || []).forEach(function (m) {
					if (k === "card" && !U.luhn(m)) return;
					if (k === "phone" && U.normalizeDigits(m).replace(/\D/g, "").length > 15) return;
					add(m, k);
				});
			});
			words.forEach(function (w) {
				var re = new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
				(text.match(re) || []).forEach(function (m) { add(m, "word"); });
			});
			if (custom) (text.match(custom) || []).forEach(function (m) { add(m, "regex"); });
		});
		redactFound = Object.keys(found).map(function (k) { return found[k]; });
		var box = $("redact-results");
		box.innerHTML = "";
		setBusy(false);
		if (!redactFound.length) return setStatus(T("Nothing found."), "warn");
		var total = redactFound.reduce(function (s, x) { return s + x.count; }, 0);
		box.appendChild(el("div", { class: "fot-hint", text: T("Found %1 different items (%2 in total). Untick what should stay visible.", redactFound.length, total) }));
		var list = el("div", { class: "fot-list" });
		redactFound.forEach(function (item, i) {
			var c = el("input", { type: "checkbox", "data-i": String(i) });
			c.checked = true;
			list.appendChild(el("label", { class: "fot-check fot-list-item" }, [c,
				el("span", { class: "fot-mono", dir: "auto", text: item.text }),
				el("span", { class: "fot-badge", text: "×" + item.count })]));
		});
		box.appendChild(list);
		box.appendChild(check("applyNow", T("Mark and apply now"), false));
		setStatus("");
	}

	// ---- highlight all ----
	TOOLS.highlight = {
		title: "Highlight All",
		build: function (f) {
			f.appendChild(row(T("Find text:"), input("text", "", { dir: "auto" })));
			f.appendChild(row(T("Color:"), colorInput("color", "#FFE100")));
			f.appendChild(row("", el("div", { class: "fot-checks" }, [check("case", T("Match case"), false), check("whole", T("Whole words only"), false)])));
			f.appendChild(rangePicker("pages", "all"));
		},
		apply: async function () {
			var text = val("text").trim();
			if (!text) return fail(T("Enter text to find."));
			var r = result(await run("highlight", { pages: rangePages("pages"), text: text, matchCase: checked("case"), wholeWords: checked("whole"), color: U.hexToRgb(val("color")) }));
			setStatus(T("Highlighted %1 places.", r.count), r.count ? "ok" : "warn");
		}
	};

	// ---- OCR ----
	var TESSERACT = "https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.min.js";
	var ocrText = "";

	TOOLS.ocr = {
		title: "OCR",
		secondary: { text: "Copy", onclick: function () { copyText(ocrText); } },
		build: function (f) {
			f.appendChild(row(T("Languages:"), select("lang", [["ara+eng", T("Arabic + English")], ["ara", T("Arabic")], ["eng", T("English")], ["fra+eng", T("French") + " + " + T("English")]], "ara+eng")));
			f.appendChild(row(T("Output:"), select("out", [
				["layer", T("Make the PDF searchable (invisible text layer)")],
				["replace", T("Replace pages with editable text")],
				["text", T("Only show the text")]
			], "layer")));
			f.appendChild(row(T("Quality:"), select("quality", [["1600", T("Standard (faster)")], ["2600", T("High (slower)")]], "1600")));
			f.appendChild(rangePicker("pages", "current"));
			f.appendChild(textarea("ocr-text", "", { rows: "6", readonly: true, dir: "auto", class: "fot-out" }));
			f.appendChild(note(T("OCR note")));
			$("ocr-text").hidden = true;
		},
		apply: async function () {
			var pages = rangePages("pages");
			var out = val("out");
			setBusy(true, T("Loading OCR engine..."));
			if (!window.Tesseract) {
				try { await U.loadScript(TESSERACT); } catch (e) { return fail(T("Could not load the OCR engine. Check the internet connection.")); }
			}
			var worker;
			try {
				worker = await window.Tesseract.createWorker(val("lang").split("+"), 1, {});
			} catch (e) {
				return fail(T("Could not load the OCR engine. Check the internet connection."));
			}
			var maxSize = parseInt(val("quality"), 10) || 1600;
			var allText = [], lines = [];
			try {
				for (var k = 0; k < pages.length; k++) {
					var pi = pages[k];
					setBusy(true, T("Recognizing page %1 (%2 of %3)...", pi + 1, k + 1, pages.length));
					var img = await method("GetPageImage", [pi, { maxSize: maxSize, annotations: false, fields: false, drawings: false, withInfo: true }]);
					if (!img) continue;
					var src = typeof img === "string" ? img : img.image;
					var res = await worker.recognize(src, { tessedit_pageseg_mode: window.Tesseract.PSM ? window.Tesseract.PSM.AUTO : "3" }, { text: true, blocks: true });
					var data = res.data || {};
					allText.push(data.text || "");
					if (out === "layer") {
						var pageW = (doc.sizes[pi] && doc.sizes[pi][0]) || (img.widthMM ? img.widthMM * 72 / 25.4 : 595);
						var scale = pageW / (img.width || maxSize);
						(data.blocks || []).forEach(function (b) {
							(b.paragraphs || []).forEach(function (p) {
								(p.lines || []).forEach(function (ln) {
									var t = (ln.text || "").replace(/\s+$/, "");
									if (!t.trim() || ln.confidence < 30) return;
									var bb = ln.bbox;
									lines.push({ page: pi, text: t, x: bb.x0 * scale, y: bb.y0 * scale, w: (bb.x1 - bb.x0) * scale, h: (bb.y1 - bb.y0) * scale });
								});
							});
						});
					} else if (out === "replace") {
						var html = (data.blocks || []).map(function (b) {
							return (b.paragraphs || []).map(function (p) {
								return "<p dir=\"auto\">" + U.escapeHtml((p.text || "").trim()).replace(/\n/g, "<br>") + "</p>";
							}).join("");
						}).join("") || "<p>" + U.escapeHtml(data.text || "") + "</p>";
						await method("ReplacePageContent", [pi, { type: "html", separateParagraphs: true, options: { content: html, separateParagraphs: true } }]);
					}
				}
			} finally {
				try { await worker.terminate(); } catch (e) {}
			}
			if (out === "layer" && lines.length) {
				setBusy(true);
				result(await run("ocrLayer", { lines: lines, tag: C.TAG_OCR }));
			}
			ocrText = allText.join("\n\n");
			var ta = $("ocr-text");
			ta.value = ocrText;
			ta.hidden = false;
			$("btn-secondary").hidden = !ocrText;
			setStatus(T("Recognized %1 pages.", pages.length), "ok");
		}
	};

	function copyText(text) {
		if (!text) return;
		var done = function () { setStatus(T("Copied."), "ok"); };
		if (navigator.clipboard && navigator.clipboard.writeText) {
			navigator.clipboard.writeText(text).then(done, function () { legacyCopy(text); done(); });
		} else { legacyCopy(text); done(); }
	}

	function legacyCopy(text) {
		var ta = el("textarea", {});
		ta.value = text;
		document.body.appendChild(ta);
		ta.select();
		try { document.execCommand("copy"); } catch (e) {}
		ta.remove();
	}

	// ---- extract text ----
	var extracted = "";

	TOOLS.text = {
		title: "Extract Text",
		secondary: { text: "Copy", onclick: function () { copyText(extracted); } },
		build: function (f) {
			f.appendChild(rangePicker("pages", "all"));
			f.appendChild(row("", check("markers", T("Separate pages with a marker"), true)));
			f.appendChild(textarea("out-text", "", { rows: "8", readonly: true, dir: "auto", class: "fot-out" }));
			f.appendChild(note(T("Text help")));
			$("out-text").hidden = true;
			$("btn-apply").textContent = T("Extract");
		},
		apply: async function () {
			var pages = rangePages("pages");
			var texts = await pageTexts(pages);
			var markers = checked("markers");
			extracted = texts.map(function (t, i) {
				return (markers ? "----- " + T("Page") + " " + (pages[i] + 1) + " -----\n" : "") + t.trim();
			}).join("\n\n");
			$("out-text").value = extracted;
			$("out-text").hidden = false;
			$("btn-secondary").hidden = false;
			setStatus(T("Extracted text from %1 pages.", pages.length), "ok");
			U.download(U.safeName(doc.title).replace(/\.pdf$/i, "") + ".txt", "﻿" + extracted, "text/plain;charset=utf-8");
		}
	};

	// ---- make pages editable ----
	TOOLS.editable = {
		title: "Edit Pages",
		build: function (f) {
			f.appendChild(rangePicker("pages", "current"));
			f.appendChild(note(T("Editable help")));
		},
		apply: async function () {
			var r = result(await run("makeEditable", { pages: rangePages("pages") }));
			setStatus(T("Converted %1 pages.", r.count), "ok");
		}
	};

	// ---- annotations ----
	var annots = [];

	function annotsCsv() {
		var head = [T("Page"), T("Kind"), T("Author"), "Date", T("Content")];
		var rows = annots.map(function (a) {
			return [a.page + 1, a.type, a.author, a.date ? new Date(a.date).toISOString() : "", a.text];
		});
		return "﻿" + [head].concat(rows).map(function (r) {
			return r.map(function (c) { return "\"" + String(c === undefined ? "" : c).replace(/"/g, "\"\"") + "\""; }).join(",");
		}).join("\r\n");
	}

	TOOLS.annots = {
		title: "Annotations",
		secondary: { text: "Export to .csv", onclick: function () {
			if (annots.length) U.download(U.safeName(doc.title).replace(/\.pdf$/i, "") + "-annotations.csv", annotsCsv(), "text/csv;charset=utf-8");
		} },
		build: function (f) {
			f.appendChild(rangePicker("pages", "all"));
			f.appendChild(el("div", { id: "annot-results", class: "fot-results" }));
			f.appendChild(row("", check("delete", T("Delete all listed"), false), T("Links are kept.")));
			$("btn-apply").textContent = T("Scan");
		},
		apply: async function () {
			var pages = rangePages("pages");
			if (checked("delete") && annots.length) {
				var d = result(await run("cleanUp", { pages: pages, tags: [], annots: true }));
				annots = [];
				$("annot-results").innerHTML = "";
				$("delete").checked = false;
				$("btn-apply").textContent = T("Scan");
				return setStatus(T("Deleted %1 annotations.", d.count), "ok");
			}
			var r = result(await run("listAnnots", { pages: pages }));
			annots = r.items || [];
			var box = $("annot-results");
			box.innerHTML = "";
			var table = el("table", { class: "fot-table" }, [
				el("thead", {}, [el("tr", {}, [T("Page"), T("Kind"), T("Author"), T("Content")].map(function (h) { return el("th", { text: h }); }))]),
				el("tbody", {}, annots.map(function (a) {
					return el("tr", {}, [
						el("td", { text: String(a.page + 1) }),
						el("td", { text: a.type.replace(/Annot(ation)?$/i, "") }),
						el("td", { text: a.author || "" }),
						el("td", { dir: "auto", text: (a.text || "").slice(0, 200) })
					]);
				}))
			]);
			box.appendChild(el("div", { class: "fot-list" }, [table]));
			$("btn-secondary").hidden = !annots.length;
			$("delete").onchange = function () { $("btn-apply").textContent = this.checked ? T("Remove") : T("Scan"); };
			setStatus(T("Found %1 annotations.", annots.length), annots.length ? "ok" : "warn");
		}
	};

	// ---- clean up ----
	TOOLS.clean = {
		title: "Clean Up",
		build: function (f) {
			f.appendChild(row(T("Remove:"), el("div", { class: "fot-checks" }, [
				check("c-wm", T("Watermarks added with FortyOffice"), true),
				check("c-hf", T("Headers, footers and page numbers added with FortyOffice"), true),
				check("c-ocr", T("OCR text layers added with FortyOffice"), false),
				check("c-annots", T("All annotations and comments (links are kept)"), false)
			])));
			f.appendChild(rangePicker("pages", "all"));
			f.appendChild(note(T("Clean note")));
		},
		apply: async function () {
			var tags = [];
			if (checked("c-wm")) tags.push(C.TAG_WATERMARK);
			if (checked("c-hf")) tags.push(C.TAG_HEADER);
			if (checked("c-ocr")) tags.push(C.TAG_OCR);
			if (!tags.length && !checked("c-annots")) return fail(T("Choose what to remove."));
			var r = result(await run("cleanUp", { pages: rangePages("pages"), tags: tags, annots: checked("c-annots") }));
			setStatus(T("Removed %1 items.", r.count), "ok");
		}
	};

	// ---------- wiring ----------
	async function guard(fn) {
		if (busy) return;
		try {
			setBusy(true);
			await fn();
		} catch (e) {
			setStatus(T("Error: %1", (e && e.message) || e), "error");
		} finally {
			if (busy) setBusy(false);
		}
		if (current && current.after) current.after();
	}

	async function build() {
		current = TOOLS[TOOL] || TOOLS.rotate;
		document.documentElement.lang = window.FOT.isArabic() ? "ar" : "en";
		document.documentElement.dir = window.FOT.isArabic() ? "rtl" : "ltr";
		$("btn-apply").textContent = T("Apply");
		$("btn-close").textContent = T("Close");
		var info = window.Asc.plugin.info || {};
		doc.title = info.documentTitle || info.title || doc.title;
		await refreshInfo();
		var form = $("form");
		form.innerHTML = "";
		current.build(form);
		if (current.secondary) {
			var b = $("btn-secondary");
			b.textContent = T(current.secondary.text);
			b.hidden = current.secondary.text !== "Find";
			b.onclick = function () { current.secondary.onclick(); };
		}
		var first = form.querySelector("input:not([type=hidden]):not([hidden]), select, textarea");
		first && first.focus();
	}

	$("btn-apply").addEventListener("click", function () {
		guard(async function () {
			await current.apply();
			await refreshInfo();
		});
	});
	$("btn-close").addEventListener("click", function () {
		window.Asc.plugin.sendToPlugin("fot:close", {});
	});
	document.addEventListener("keydown", function (e) {
		if (e.key === "Escape") window.Asc.plugin.sendToPlugin("fot:close", {});
	});

	function applyTheme(theme) {
		if (!theme) return;
		var root = document.documentElement.style;
		Object.keys(theme).forEach(function (k) {
			if (typeof theme[k] === "string" && k !== "name" && k !== "type")
				root.setProperty("--" + k, theme[k]);
		});
		document.body.classList.toggle("theme-dark", theme.type === "dark");
	}

	window.Asc.plugin.init = function () { build(); };
	window.Asc.plugin.onThemeChanged = function (theme) {
		window.Asc.plugin.onThemeChangedBase && window.Asc.plugin.onThemeChangedBase(theme);
		applyTheme(theme);
	};
	window.Asc.plugin.onTranslate = function () {};
	window.Asc.plugin.button = function () { window.Asc.plugin.sendToPlugin("fot:close", {}); };

	// for local previews without the editor
	window.FOT.__tools = TOOLS;
	window.FOT.__build = build;
})(window, document);
