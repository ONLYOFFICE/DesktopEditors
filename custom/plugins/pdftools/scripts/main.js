/* FortyOffice PDF Tools: background part. Adds the "PDF Tools" tab to the PDF editor toolbar
 * and opens the matching dialog (tool.html?tool=<id>) when a button is pressed. */
(function (window) {
	"use strict";

	var T = function () { return window.FOT.t.apply(null, arguments); };
	var TAB_ID = "fortyoffice-pdf-tools";
	var openWindow = null;

	function icon(name) {
		return "resources/%theme-type%(light|dark)/" + name + "%scale%(*).%extension%(svg)";
	}

	// [id, text, hint, icon, lockInViewMode, menu items]
	var BUTTONS = [
		["pages", "Pages", "Organize, rotate, delete, insert and reorder pages", "pages", true, [
			["rotate", "Rotate pages"], ["remove", "Delete pages"], ["insert", "Insert blank pages"],
			["arrange", "Reorder pages", true], ["reverse", "Reverse page order"], ["duplicate", "Duplicate pages"]
		]],
		["merge", "Merge", "Insert other PDF files or images into this document", "merge", true],
		["split", "Split", "Extract pages or split the document into several PDF files", "split", false],
		["watermark", "Watermark", "Add a text or image watermark to pages", "watermark", true, null, true],
		["header", "Header & Footer", "Page numbers, headers, footers and Bates numbering", "header", true],
		["redact", "Smart Redact", "Find and black out emails, phone numbers, IDs, card numbers and your own words", "redact", true, null, true],
		["highlight", "Highlight All", "Highlight every occurrence of a word or phrase", "highlight", true],
		["ocr", "OCR", "Recognize text in scanned pages (Arabic and English)", "ocr", true, null, true],
		["text", "Extract Text", "Export the text of the document to a .txt file", "text", false],
		["editable", "Edit Pages", "Turn page content into editable text and objects", "editable", true],
		["annots", "Annotations", "List, export or remove annotations and comments", "annots", false, null, true],
		["clean", "Clean Up", "Remove watermarks, headers and annotations", "clean", true]
	];

	// dialog sizes [w, h]
	var SIZES = {
		rotate: [420, 250], remove: [420, 260], insert: [440, 280], arrange: [460, 290], reverse: [420, 250],
		duplicate: [440, 300], merge: [520, 470], split: [500, 420], watermark: [520, 560], header: [600, 540],
		redact: [560, 620], highlight: [460, 330], ocr: [540, 520], text: [540, 470], editable: [420, 250],
		annots: [620, 520], clean: [500, 360]
	};

	function showTool(tool) {
		if (openWindow) {
			try { openWindow.close(); } catch (e) {}
			openWindow = null;
		}
		var title = "";
		BUTTONS.forEach(function (b) {
			if (b[0] === tool) title = b[1];
			(b[5] || []).forEach(function (m) { if (m[0] === tool) title = m[1]; });
		});
		var size = SIZES[tool] || [480, 400];
		var win = new window.Asc.PluginWindow();
		win.attachEvent("fot:close", function () {
			win.close();
			if (openWindow === win) openWindow = null;
		});
		win.show({
			url: "tool.html?tool=" + encodeURIComponent(tool),
			description: T("FortyOffice PDF Tools") + " · " + T(title),
			isVisual: true,
			isModal: true,
			EditorsSupport: ["pdf"],
			buttons: [],
			size: size
		});
		openWindow = win;
	}

	function register() {
		var items = BUTTONS.map(function (b) {
			var item = {
				id: "fot-" + b[0],
				type: "big-button",
				text: T(b[1]),
				hint: T(b[2]),
				icons: icon(b[3]),
				lockInViewMode: b[4],
				separator: !!b[6]
			};
			if (b[5]) {
				item.items = b[5].map(function (m) {
					return { id: "fot-" + m[0], text: T(m[1]), separator: !!m[2] };
				});
			}
			return item;
		});

		window.Asc.plugin.executeMethod("AddToolbarMenuItem", [{
			guid: window.Asc.plugin.guid,
			tabs: [{ id: TAB_ID, text: T("PDF Tools"), items: items }]
		}]);

		BUTTONS.forEach(function (b) {
			if (b[5]) {
				b[5].forEach(function (m) {
					window.Asc.plugin.attachToolbarMenuClickEvent("fot-" + m[0], function () { showTool(m[0]); });
				});
			} else {
				window.Asc.plugin.attachToolbarMenuClickEvent("fot-" + b[0], function () { showTool(b[0]); });
			}
		});
	}

	window.Asc.plugin.init = function () {
		register();
	};
	window.Asc.plugin.button = function (id, windowId) {
		if (windowId && openWindow && openWindow.id === windowId) {
			openWindow.close();
			openWindow = null;
		}
	};
	window.Asc.plugin.onTranslate = function () {};
})(window);
