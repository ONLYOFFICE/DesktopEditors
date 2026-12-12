/* FortyOffice PDF Tools: English and Arabic strings.
 * The UI follows the editor language (Asc.plugin.info.lang): Arabic for "ar*", English otherwise. */
(function (window) {
	"use strict";

	var AR = {
		"PDF Tools": "أدوات PDF",
		"FortyOffice PDF Tools": "أدوات PDF من FortyOffice",

		// toolbar
		"Pages": "الصفحات",
		"Organize, rotate, delete, insert and reorder pages": "تنظيم الصفحات: تدوير، حذف، إدراج، وإعادة ترتيب",
		"Rotate pages": "تدوير الصفحات",
		"Delete pages": "حذف الصفحات",
		"Insert blank pages": "إدراج صفحات فارغة",
		"Reorder pages": "إعادة ترتيب الصفحات",
		"Reverse page order": "عكس ترتيب الصفحات",
		"Duplicate pages": "تكرار الصفحات",
		"Merge": "دمج",
		"Insert other PDF files or images into this document": "إدراج ملفات PDF أو صور أخرى داخل هذا المستند",
		"Split": "تقسيم",
		"Extract pages or split the document into several PDF files": "استخراج صفحات أو تقسيم المستند إلى عدة ملفات PDF",
		"Watermark": "علامة مائية",
		"Add a text or image watermark to pages": "إضافة علامة مائية نصية أو صورة على الصفحات",
		"Header & Footer": "رأس وتذييل",
		"Page numbers, headers, footers and Bates numbering": "ترقيم الصفحات، الرأس والتذييل، وترقيم Bates",
		"Smart Redact": "تنقيح ذكي",
		"Find and black out emails, phone numbers, IDs, card numbers and your own words": "البحث عن الإيميلات وأرقام التليفونات والأرقام القومية وأرقام الكروت وكلماتك أنت وإخفاؤها نهائيًا",
		"Highlight All": "تظليل الكل",
		"Highlight every occurrence of a word or phrase": "تظليل كل مكان تظهر فيه كلمة أو عبارة",
		"OCR": "التعرف الضوئي OCR",
		"Recognize text in scanned pages (Arabic and English)": "التعرف على النص في الصفحات الممسوحة ضوئيًا (عربي وإنجليزي)",
		"Extract Text": "استخراج النص",
		"Export the text of the document to a .txt file": "تصدير نص المستند إلى ملف ‎.txt",
		"Edit Pages": "تحرير الصفحات",
		"Turn page content into editable text and objects": "تحويل محتوى الصفحات إلى نص وعناصر قابلة للتحرير",
		"Annotations": "التعليقات التوضيحية",
		"List, export or remove annotations and comments": "عرض أو تصدير أو حذف التعليقات والتعليقات التوضيحية",
		"Clean Up": "تنظيف",
		"Remove watermarks, headers and annotations": "إزالة العلامات المائية والرؤوس والتعليقات",

		// common
		"Apply": "تطبيق",
		"Cancel": "إلغاء",
		"Close": "إغلاق",
		"Pages:": "الصفحات:",
		"All pages": "كل الصفحات",
		"Current page": "الصفحة الحالية",
		"Custom range": "نطاق مخصص",
		"e.g. 1-3, 5, 8-": "مثال: 1-3، 5، 8-",
		"Page range help": "اكتب أرقام الصفحات مفصولة بفاصلة، و\"-\" للنطاق. \"8-\" تعني من 8 للآخر. \"odd\" فردي و\"even\" زوجي.",
		"The document has %1 pages.": "المستند فيه %1 صفحة.",
		"Working...": "جاري التنفيذ...",
		"Done.": "تم.",
		"Error: %1": "خطأ: %1",
		"Invalid page range.": "نطاق الصفحات غير صحيح.",
		"No pages selected.": "لم يتم اختيار أي صفحات.",
		"Font:": "الخط:",
		"Size:": "الحجم:",
		"Color:": "اللون:",
		"Opacity:": "الشفافية:",
		"Bold": "عريض",
		"Position:": "الموضع:",
		"Text": "نص",
		"Image": "صورة",
		"Choose file...": "اختيار ملف...",
		"Drop files here or click to choose": "اسحب الملفات هنا أو اضغط للاختيار",

		// rotate
		"Rotate by:": "التدوير بمقدار:",
		"90° clockwise": "90° مع عقارب الساعة",
		"90° counterclockwise": "90° عكس عقارب الساعة",
		"180°": "180°",
		"Rotated %1 pages.": "تم تدوير %1 صفحة.",

		// delete
		"Deleted %1 pages.": "تم حذف %1 صفحة.",
		"You cannot delete every page of the document.": "لا يمكن حذف كل صفحات المستند.",
		"Delete warning": "الصفحات المحددة ستُحذف من المستند. تقدر ترجعها بـ تراجع (Ctrl+Z).",

		// insert
		"Number of pages:": "عدد الصفحات:",
		"Insert after page:": "الإدراج بعد الصفحة:",
		"(0 = at the beginning)": "(0 = في البداية)",
		"Page size:": "مقاس الصفحة:",
		"Same as neighbouring page": "نفس مقاس الصفحة المجاورة",
		"A4 portrait": "A4 طولي",
		"A4 landscape": "A4 عرضي",
		"Letter portrait": "Letter طولي",
		"Letter landscape": "Letter عرضي",
		"A3 portrait": "A3 طولي",
		"A5 portrait": "A5 طولي",
		"Inserted %1 pages.": "تم إدراج %1 صفحة.",

		// arrange
		"New page order:": "الترتيب الجديد للصفحات:",
		"Reorder help": "اكتب كل الصفحات بالترتيب الجديد، مثال: 3, 1, 2, 4-10. الصفحات اللي مش مكتوبة هتتحذف، والصفحة المكررة هتتنسخ.",
		"Reorder hint reverse": "سيتم عكس ترتيب الصفحات المحددة (مثلاً 1-10 تصبح 10-1).",
		"Copies of each page:": "عدد النسخ لكل صفحة:",
		"Put copies:": "مكان النسخ:",
		"Right after each page": "بعد كل صفحة مباشرة",
		"At the end of the document": "في آخر المستند",
		"Reordered: the document now has %1 pages.": "تم إعادة الترتيب: المستند الآن فيه %1 صفحة.",

		// merge
		"Files to insert (PDF, PNG, JPG):": "الملفات المراد إدراجها (PDF، PNG، JPG):",
		"Insert at:": "مكان الإدراج:",
		"End of document": "آخر المستند",
		"Beginning of document": "أول المستند",
		"After page:": "بعد الصفحة:",
		"Image pages:": "صفحات الصور:",
		"Fit each image on an A4 page": "وضع كل صورة على صفحة A4",
		"Page the size of the image": "صفحة بمقاس الصورة",
		"Move up": "لأعلى",
		"Move down": "لأسفل",
		"Remove": "إزالة",
		"Add at least one file.": "أضف ملف واحد على الأقل.",
		"Inserted %1 files (%2 pages).": "تم إدراج %1 ملف (%2 صفحة).",
		"Could not read %1.": "تعذرت قراءة %1.",
		"Unsupported file: %1": "ملف غير مدعوم: %1",
		"Password-protected or damaged PDF: %1": "ملف PDF محمي بكلمة سر أو تالف: %1",

		// split
		"Mode:": "الطريقة:",
		"Extract pages into one PDF": "استخراج صفحات في ملف PDF واحد",
		"One PDF per range (separate ranges with ;)": "ملف PDF لكل نطاق (افصل النطاقات بـ ;)",
		"Split every N pages": "تقسيم كل N صفحة",
		"Every page as a separate PDF": "كل صفحة في ملف PDF منفصل",
		"Ranges:": "النطاقات:",
		"e.g. 1-3; 4-10; 11-": "مثال: 1-3؛ 4-10؛ 11-",
		"Pages per file:": "عدد الصفحات في كل ملف:",
		"File name:": "اسم الملف:",
		"Remove extracted pages from this document": "حذف الصفحات المستخرجة من هذا المستند",
		"Created %1 files. Choose where to save them.": "تم إنشاء %1 ملف. اختار مكان الحفظ.",
		"Several files are saved together in one .zip archive.": "لو أكثر من ملف، هيتحفظوا مع بعض في ملف ‎.zip واحد.",
		"Save again": "حفظ مرة أخرى",

		// watermark
		"Type:": "النوع:",
		"Watermark text:": "نص العلامة المائية:",
		"CONFIDENTIAL": "سري",
		"Rotation:": "الدوران:",
		"Diagonal (-45°)": "قطري (-45°)",
		"Horizontal": "أفقي",
		"Diagonal (45°)": "قطري (45°)",
		"Vertical": "رأسي",
		"Center": "المنتصف",
		"Top": "أعلى",
		"Bottom": "أسفل",
		"Top left": "أعلى اليسار",
		"Top right": "أعلى اليمين",
		"Bottom left": "أسفل اليسار",
		"Bottom right": "أسفل اليمين",
		"Image file:": "ملف الصورة:",
		"Width (% of page):": "العرض (% من الصفحة):",
		"Added a watermark to %1 pages.": "تمت إضافة علامة مائية على %1 صفحة.",
		"Enter the watermark text.": "اكتب نص العلامة المائية.",
		"Choose an image.": "اختار صورة.",
		"Preview": "معاينة",

		// header & footer
		"Header left:": "الرأس يسار:",
		"Header center:": "الرأس منتصف:",
		"Header right:": "الرأس يمين:",
		"Footer left:": "التذييل يسار:",
		"Footer center:": "التذييل منتصف:",
		"Footer right:": "التذييل يمين:",
		"Tokens:": "الرموز:",
		"Tokens help": "{page} رقم الصفحة، {total} عدد الصفحات، {date} تاريخ اليوم، {bates} رقم Bates",
		"Start numbering at:": "بداية الترقيم من:",
		"Bates prefix:": "بادئة Bates:",
		"Bates digits:": "عدد خانات Bates:",
		"Margin (pt):": "الهامش (نقطة):",
		"Presets:": "قوالب جاهزة:",
		"Page X of Y (bottom center)": "صفحة X من Y (أسفل المنتصف)",
		"Page number (bottom right)": "رقم الصفحة (أسفل اليمين)",
		"Bates number (bottom right)": "رقم Bates (أسفل اليمين)",
		"Date (top right)": "التاريخ (أعلى اليمين)",
		"Page {page} of {total}": "صفحة {page} من {total}",
		"Fill at least one position.": "اكتب نص في مكان واحد على الأقل.",
		"Added headers/footers to %1 pages.": "تمت إضافة الرأس/التذييل على %1 صفحة.",

		// redact
		"Look for:": "ابحث عن:",
		"Email addresses": "عناوين البريد الإلكتروني",
		"Phone numbers": "أرقام التليفونات",
		"National ID numbers (14 digits)": "الأرقام القومية (14 رقم)",
		"Credit card numbers": "أرقام كروت الائتمان",
		"IBAN / bank accounts": "أرقام IBAN والحسابات البنكية",
		"Web links": "روابط المواقع",
		"Dates": "التواريخ",
		"Words or phrases (one per line):": "كلمات أو عبارات (واحدة في كل سطر):",
		"Regular expression (advanced):": "تعبير نمطي Regex (متقدم):",
		"Match case": "مطابقة حالة الأحرف",
		"Find": "بحث",
		"Found %1 different items (%2 in total). Untick what should stay visible.": "تم العثور على %1 عنصر مختلف (%2 مرة إجمالًا). شيل العلامة من اللي عايزه يفضل ظاهر.",
		"Nothing found.": "لم يتم العثور على شيء.",
		"Mark for redaction": "تحديد للتنقيح",
		"Mark and apply now": "تحديد وتطبيق فورًا",
		"Marked %1 areas. Review them, then use Redact > Apply redaction.": "تم تحديد %1 منطقة. راجعها وبعدين من تبويب التنقيح اختار تطبيق التنقيح.",
		"Redacted %1 areas permanently.": "تم تنقيح %1 منطقة نهائيًا.",
		"Redact warning": "تطبيق التنقيح بيمسح النص من الملف نهائيًا بعد الحفظ.",

		// highlight
		"Find text:": "النص المطلوب:",
		"Whole words only": "كلمات كاملة فقط",
		"Highlighted %1 places.": "تم تظليل %1 مكان.",
		"Enter text to find.": "اكتب النص المطلوب.",

		// ocr
		"Languages:": "اللغات:",
		"Arabic + English": "عربي + إنجليزي",
		"Arabic": "عربي",
		"English": "إنجليزي",
		"French": "فرنسي",
		"Output:": "النتيجة:",
		"Make the PDF searchable (invisible text layer)": "جعل الملف قابل للبحث والنسخ (طبقة نص مخفية)",
		"Replace pages with editable text": "استبدال الصفحات بنص قابل للتحرير",
		"Only show the text": "عرض النص فقط",
		"Quality:": "الدقة:",
		"Standard (faster)": "عادية (أسرع)",
		"High (slower)": "عالية (أبطأ)",
		"OCR note": "يحتاج اتصال بالإنترنت أول مرة لتحميل محرك التعرف (Tesseract) وبيانات اللغة.",
		"Loading OCR engine...": "جاري تحميل محرك التعرف...",
		"Recognizing page %1 (%2 of %3)...": "جاري التعرف على الصفحة %1 (%2 من %3)...",
		"Recognized %1 pages.": "تم التعرف على %1 صفحة.",
		"Could not load the OCR engine. Check the internet connection.": "تعذر تحميل محرك التعرف. تأكد من الاتصال بالإنترنت.",
		"Replace warning": "الصفحات هتتحول لنص قابل للتحرير وشكلها الأصلي هيتغير.",
		"Copy": "نسخ",
		"Save as .txt": "حفظ كملف ‎.txt",
		"Copied.": "تم النسخ.",

		// extract text
		"Extracted text from %1 pages.": "تم استخراج النص من %1 صفحة.",
		"Separate pages with a marker": "فصل الصفحات بعلامة",
		"Extract": "استخراج",
		"Text help": "لو الصفحات ممسوحة ضوئيًا ومفيهاش نص، استخدم OCR الأول.",

		// editable
		"Editable help": "كل نص وصورة في الصفحات المختارة هيتحول لعناصر تقدر تعدلها مباشرة (زي زرار تحرير النص).",
		"Converted %1 pages.": "تم تحويل %1 صفحة.",

		// annotations
		"Scan": "فحص",
		"Page": "الصفحة",
		"Kind": "النوع",
		"Author": "الكاتب",
		"Content": "المحتوى",
		"Found %1 annotations.": "تم العثور على %1 تعليق توضيحي.",
		"Export to .csv": "تصدير إلى ‎.csv",
		"Delete all listed": "حذف كل المعروض",
		"Deleted %1 annotations.": "تم حذف %1 تعليق توضيحي.",
		"Links are kept.": "الروابط لن تُحذف.",

		// clean up
		"Remove:": "إزالة:",
		"Watermarks added with FortyOffice": "العلامات المائية المضافة من FortyOffice",
		"Headers, footers and page numbers added with FortyOffice": "الرؤوس والتذييلات وأرقام الصفحات المضافة من FortyOffice",
		"OCR text layers added with FortyOffice": "طبقات نص OCR المضافة من FortyOffice",
		"All annotations and comments (links are kept)": "كل التعليقات والتعليقات التوضيحية (الروابط لن تُحذف)",
		"Clean note": "العلامات والرؤوس المضافة يمكن إزالتها طالما الملف لسه مفتوح من وقت إضافتها.",
		"Removed %1 items.": "تمت إزالة %1 عنصر.",
		"Choose what to remove.": "اختار المطلوب إزالته."
	};

	function lang() {
		var l = (window.Asc && window.Asc.plugin && window.Asc.plugin.info && window.Asc.plugin.info.lang) || "";
		if (!l) {
			try { l = new URLSearchParams(window.location.search).get("lang") || ""; } catch (e) {}
		}
		return String(l).toLowerCase();
	}

	function isArabic() {
		return lang().indexOf("ar") === 0;
	}

	function t(key) {
		var s = (isArabic() && AR[key]) ? AR[key] : key;
		for (var i = 1; i < arguments.length; i++)
			s = s.split("%" + i).join(String(arguments[i]));
		return s;
	}

	// English versions of the "long help" keys above
	var EN = {
		"Page range help": "Page numbers separated by commas, \"-\" for a range. \"8-\" means from 8 to the end; \"odd\" and \"even\" also work.",
		"Delete warning": "The selected pages will be removed from the document. Undo (Ctrl+Z / Cmd+Z) brings them back.",
		"Reorder help": "List all pages in their new order, e.g. 3, 1, 2, 4-10. Pages you leave out are removed; a page listed twice is copied.",
		"Reorder hint reverse": "The selected pages are put in reverse order (e.g. 1-10 becomes 10-1).",
		"Tokens help": "{page} page number, {total} page count, {date} today's date, {bates} Bates number",
		"Redact warning": "Applying redaction removes the text from the file for good once it is saved.",
		"OCR note": "The first run needs an internet connection to download the recognition engine (Tesseract) and language data.",
		"Replace warning": "The pages are turned into editable text, so their original look changes.",
		"Text help": "Scanned pages have no text layer: run OCR on them first.",
		"Editable help": "All text and images on the selected pages become objects you can edit directly (like the Edit Text button).",
		"Clean note": "Watermarks and headers can be removed while the file is still open from the session that added them."
	};

	window.FOT = window.FOT || {};
	window.FOT.t = function (key) {
		if (!isArabic() && EN[key]) {
			var args = Array.prototype.slice.call(arguments);
			args[0] = EN[key];
			key = EN[key];
			var s = key;
			for (var i = 1; i < args.length; i++)
				s = s.split("%" + i).join(String(args[i]));
			return s;
		}
		return t.apply(null, arguments);
	};
	window.FOT.isArabic = isArabic;
	window.FOT.lang = lang;
})(window);
