// Counts visits to lustilka.cz. A visit is one opening of the site from somewhere else: a link, a
// search, a typed address, the home-screen icon. It sends one word, "navsteva-" and where the
// visitor came from. No identifier, no page address, nothing kept in the browser, so the same
// person counts again when they come back. Loaded by every page of the site; clicks between our
// own pages and reloads are not visits.
(function () {
  if (location.hostname !== "lustilka.cz" || navigator.webdriver) return;

  var APPS = [[/Instagram/, "instagram"], [/TikTok|musical_ly|Bytedance/i, "tiktok"], [/FBAN|FBAV|FB_IAB/, "facebook"]];
  var SITES = [
    [/(^|\.)instagram\.com$/, "instagram"],
    [/(^|\.)tiktok\.com$|musically|zhiliaoapp/, "tiktok"],
    [/(^|\.)(facebook\.com|fb\.com|messenger\.com)$|^com\.facebook\./, "facebook"],
    [/^(www\.)?google\.[a-z.]+$|^com\.google\.android\.googlequicksearchbox$/, "google"],
    [/^search\.seznam\.cz$/, "seznam-hledani"],
  ];
  var find = function (list, text) {
    for (var i = 0; i < list.length; i++) if (list[i][0].test(text)) return list[i][1];
  };

  /** Where the visitor came from, or null when this is not a visit. */
  function source() {
    var from = "";
    try {
      from = new URL(document.referrer).hostname.toLowerCase();
    } catch (e) {
      // no referrer
    }
    if (/(^|\.)lustilka\.cz$/.test(from)) return null;
    if (/^\/(vyzva|hrat\/slovo)(\.html)?$/.test(location.pathname)) return "kamarad";
    if (navigator.standalone || matchMedia("(display-mode: standalone)").matches) return "ikona";
    // an app's own browser often hides where the link was
    return find(APPS, navigator.userAgent) || find(SITES, from) || from.replace(/^www\./, "").replace(/[^a-z0-9.-]/g, "").slice(0, 60) || "neznamo";
  }

  function count() {
    var opened = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
    if (opened && opened.type !== "navigate") return;
    var from = source();
    if (!from) return;
    var query = "p=navsteva-" + from + "&e=true&rnd=" + Math.random().toString(36).slice(2);
    fetch("https://lustilka.goatcounter.com/count?" + query, { mode: "no-cors", credentials: "omit", referrerPolicy: "no-referrer", keepalive: true }).catch(function () {});
  }

  try {
    // a page the browser only loads ahead counts once it is shown
    if (document.prerendering) document.addEventListener("prerenderingchange", count, { once: true });
    else count();
  } catch (e) {
    // a missed visit is not worth an error on the page
  }
})();
