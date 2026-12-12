/*
 * FortyOffice Pro Tools, background part. Starts with every spreadsheet and:
 *  - adds the "Pro Tools" tab to the editor toolbar and a submenu to the cell context menu,
 *  - opens the tools panel (panel.html) on the right when a button is pressed,
 *  - installs the extra worksheet functions (TAFQEET, HIJRI, ...) from functions.js.
 */
(function (window) {
	var T = function (k, v) { return window.FO_I18N.t(k, v); };
	var panel = null;
	var pending = null;        // {tab, action} to send once the panel is ready
	var panelReady = false;

	function toolbarIcon(name) {
		return "resources/%theme-type%(light|dark)/big/" + name + "%scale%(default).png";
	}
	function menuIcon(name) {
		return "resources/%theme-type%(light|dark)/" + name + "%scale%(default).png";
	}

	function openPanel(tab, action) {
		var msg = { tab: tab || "clean", action: action || null };
		if (panel) {
			panel.activate();
			if (panelReady) panel.command("onOpenTab", msg); else pending = msg;
			return;
		}
		pending = msg;
		panelReady = false;
		var variation = {
			url: "panel.html",
			description: T("appName"),
			isVisual: true,
			buttons: [],
			isModal: false,
			isCanDocked: true,
			type: "panelRight",
			EditorsSupport: ["cell"],
			icons: "resources/%theme-type%(light|dark)/icon%scale%(default).png",
			size: [360, 640]
		};
		panel = new window.Asc.PluginWindow();
		panel.attachEvent("onPanelReady", function () {
			panelReady = true;
			if (pending) { panel.command("onOpenTab", pending); pending = null; }
		});
		panel.show(variation);
	}

	window.Asc.plugin.button = function (id, windowId) {
		if (panel && windowId === panel.id) {
			panel.close();
			panel = null;
			panelReady = false;
		}
	};

	function registerFunctions() {
		// callCommand sends the code as text, so the library source is spliced into it
		var code = "function () { Api.AddCustomFunctionLibrary(\"FortyOffice\", " + window.FO_FUNCTIONS_LIBRARY.toString() + "); }";
		window.Asc.scope = {};
		window.Asc.plugin.callCommand(code, false, false, function () {});
	}

	function registerToolbar() {
		var tab = new Asc.ButtonToolbar(null);
		tab.text = T("appName");
		var buttons = [
			["clean", "tbClean", "clean"], ["analyze", "tbAnalyze", "analyze"], ["reports", "tbDashboard", "dashboard"],
			["reports", "tbPivot", "pivot", "pivot"], ["formulas", "tbFormulas", "formula"], ["claude", "tbClaude", "claude"]
		];
		buttons.forEach(function (b, i) {
			var button = new Asc.ButtonToolbar(tab);
			button.text = T(b[1]);
			button.icons = toolbarIcon(b[2]);
			if (i === 5) button.separator = true;
			button.attachOnClick(function () { openPanel(b[0], b[3] ? { focus: b[3] } : null); });
		});
		Asc.Buttons.registerToolbarMenu();
	}

	function registerContextMenu() {
		var root = new Asc.ButtonContextMenu(null);
		root.text = T("cmMenu");
		root.icons = menuIcon("menu");
		root.addCheckers("All");
		[["clean", "cmClean", { run: "quickClean" }], ["clean", "cmDupes", { focus: "dupes" }],
			["analyze", "cmStats", { run: "stats" }], ["claude", "cmClaude", { focus: "ask" }]].forEach(function (it) {
			var item = new Asc.ButtonContextMenu(root);
			item.text = T(it[1]);
			item.addCheckers("All");
			item.attachOnClick(function () { openPanel(it[0], it[2]); });
		});
		Asc.Buttons.registerContextMenu();
	}

	window.Asc.plugin.init = function () {
		window.FO_I18N.init(window.Asc.plugin.info.lang);
		registerFunctions();
		registerToolbar();
		registerContextMenu();
	};
})(window);
