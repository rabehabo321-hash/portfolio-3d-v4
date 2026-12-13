/* Two additions only: a colour-theme toggle and an EN/AR toggle.
   Nothing else on the page is touched. */
(function () {
  "use strict";
  var root = document.documentElement;

  /* ---------- theme ---------- */
  var themeBtn = document.getElementById("theme-toggle");
  function applyTheme(mode) {
    if (mode === "light") root.classList.add("light");
    else root.classList.remove("light");
    if (themeBtn) {
      var ar = root.getAttribute("lang") === "ar";
      var onLight = mode === "light";
      themeBtn.querySelector("i").className = onLight ? "bx bx-sun" : "bx bx-moon";
      themeBtn.querySelector("span").textContent = onLight
        ? (ar ? "فاتح" : "Light")
        : (ar ? "غامق" : "Dark");
    }
    try { localStorage.setItem("rm6-theme", mode); } catch (e) {}
  }
  var savedTheme = null;
  try { savedTheme = localStorage.getItem("rm6-theme"); } catch (e) {}
  applyTheme(savedTheme === "light" ? "light" : "dark");
  if (themeBtn) themeBtn.addEventListener("click", function () {
    applyTheme(root.classList.contains("light") ? "dark" : "light");
  });

  /* ---------- language ---------- */
  var AR = {
    "Home": "الرئيسية",
    "About": "عني",
    "Services": "الخدمات",
    "Skills": "المهارات",
    "Portfolio": "الأعمال",
    "Contact": "تواصل",
    "Hello, It's Me": "مرحبًا، أنا",
    "Rabea Mahmoud": "ربيع محمود",
    "And I'm a": "وأنا",
    "I'm a Web Developer with extensive experience in creating modern website designs, Frontend Development, and user-friendly interfaces.":
      "مطوّر مواقع بخبرة واسعة في تصميم مواقع حديثة، وتطوير الواجهات الأمامية، وواجهات سهلة الاستخدام.",
    "More About Me": "المزيد عني",
    "Full Stack Developer!": "مطوّر فول ستاك!",
    "I am a skilled web designer and developer with over 3 years of experience in creating captivating website designs and implementing them through code. I stay up-to-date with current design trends and principles to build responsive, user-friendly websites.":
      "أنا مصمم ومطوّر مواقع بخبرة تتجاوز ثلاث سنوات في تصميم مواقع جذابة وتنفيذها بالكود. أتابع اتجاهات التصميم ومبادئه الحالية لبناء مواقع متجاوبة وسهلة الاستخدام.",
    "My": "ما",
    "UI/UX Design": "تصميم الواجهات والتجربة",
    "Creating intuitive and seamless browsing experiences with modern UI/UX design standards.":
      "أصنع تجارب تصفح سهلة وبديهية وفق معايير تصميم الواجهات الحديثة.",
    "Learn more": "اعرف المزيد",
    "Web Development": "تطوير الويب",
    "Building fast, responsive, and robust websites using modern web technologies.":
      "أبني مواقع سريعة ومتجاوبة ومتينة باستخدام تقنيات الويب الحديثة.",
    "Frontend Design": "تصميم الواجهات",
    "Developing clean frontend interfaces with high performance and responsive layouts.":
      "أطوّر واجهات أمامية نظيفة بأداء عالٍ وتخطيطات متجاوبة.",
    "Technical Skills": "المهارات التقنية",
    "Professional Skills": "المهارات المهنية",
    "Creativity": "الإبداع",
    "Communication": "التواصل",
    "Problem Solving": "حل المشكلات",
    "Teamwork": "العمل الجماعي",
    "Latest": "أحدث",
    "Projects": "الأعمال",
    "Illustrative preview": "معاينة توضيحية",
    "A modern user interface designed for seamless interaction and visual engagement.":
      "واجهة حديثة مصممة لتفاعل سلس وجذب بصري.",
    "Responsive web application built using JavaScript and Frontend frameworks.":
      "تطبيق ويب متجاوب مبني بـ JavaScript وأطر الواجهات.",
    "Mobile App UI": "واجهة تطبيق جوال",
    "Clean and interactive mobile app screens crafted for optimized user journey.":
      "شاشات تطبيق جوال نظيفة وتفاعلية مصممة لرحلة استخدام أفضل.",
    "Let's work Together": "لنعمل معًا",
    "If you have any project or collaboration idea in mind, feel free to reach out to me.":
      "إن كان لديك مشروع أو فكرة تعاون، تواصل معي بلا تردد.",
    "Chat on WhatsApp": "تواصل على واتساب",
    "URL needed": "الرابط مطلوب",
    "More About Me": "المزيد عني"
  };

  var langBtn = document.getElementById("lang-toggle");
  var originals = new Map();
  var nodes = [];
  (function collect(node) {
    for (var i = 0; i < node.childNodes.length; i++) {
      var c = node.childNodes[i];
      if (c.nodeType === 3) {
        var t = c.nodeValue.trim();
        if (t && AR[t] && !originals.has(c)) { originals.set(c, c.nodeValue); nodes.push(c); }
      } else if (c.nodeType === 1 && !/^(SCRIPT|STYLE)$/.test(c.tagName)) {
        collect(c);
      }
    }
  })(document.body);

  function applyLang(lang) {
    nodes.forEach(function (n) {
      var orig = originals.get(n);
      if (lang === "ar") {
        var key = orig.trim();
        var lead = orig.match(/^\s*/)[0], tail = orig.match(/\s*$/)[0];
        n.nodeValue = lead + AR[key] + tail;
      } else {
        n.nodeValue = orig;
      }
    });
    root.lang = lang === "ar" ? "ar" : "en";
    root.dir = lang === "ar" ? "rtl" : "ltr";
    if (langBtn) langBtn.querySelector("span").textContent = lang === "ar" ? "EN" : "AR";
    if (themeBtn) applyTheme(root.classList.contains("light") ? "light" : "dark");
    try { localStorage.setItem("rm6-lang", lang); } catch (e) {}
  }
  var savedLang = null;
  try { savedLang = localStorage.getItem("rm6-lang"); } catch (e) {}
  applyLang(savedLang === "ar" ? "ar" : "en");
  if (langBtn) langBtn.addEventListener("click", function () {
    applyLang(root.dir === "rtl" ? "en" : "ar");
  });
})();
