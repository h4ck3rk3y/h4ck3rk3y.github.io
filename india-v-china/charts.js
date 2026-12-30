// One screen: a map of every measure by year, and a panel for the chosen row.
// No libraries, no network. Yearly figures come from data.js.
(function () {
  "use strict";

  var S = window.SERIES, NS = "http://www.w3.org/2000/svg";
  var FROM = 1950, TO = 2030, NOW = 2027; // NOW is the end of 2026
  var FLIP = 1991; // the middle of the years in which China took over
  var $ = function (id) { return document.getElementById(id); };

  /* ---- helpers --------------------------------------------------------- */

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function svg(tag, attrs, parent, text) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function years(s) { return Object.keys(s).map(Number).sort(function (a, b) { return a - b; }); }
  function num(v, d) { return v.toLocaleString("en-GB", { maximumFractionDigits: d || 0 }); }
  function pos(y) { return (100 * (y - FROM)) / (TO - FROM); }
  function ordinal(v) {
    v = Math.round(v);
    var t = v % 100, u = v % 10;
    return v + (t > 10 && t < 14 ? "th" : u === 1 ? "st" : u === 2 ? "nd" : u === 3 ? "rd" : "th");
  }
  // Census-style series skip years. Fill the gaps in a straight line.
  function fill(s) {
    var ys = years(s), out = {};
    ys.forEach(function (y, i) {
      out[y] = s[y];
      for (var z = ys[i + 1], k = y + 1; z && k < z; k++) out[k] = s[y] + ((s[z] - s[y]) * (k - y)) / (z - y);
    });
    return out;
  }

  var F = {
    usd: function (v) { return "$" + num(v); },
    bn: function (v) { return "$" + num(v) + "bn"; },
    pct: function (v) { return num(v, 1) + "%"; },
    pct2: function (v) { return num(v, 2) + "%"; },
    kwh: function (v) { return num(v) + " kWh"; },
    mt: function (v) { return num(v, v < 20 ? 1 : 0) + "m tonnes"; },
    km: function (v) { return num(v * 1000) + " km"; },
    age: function (v) { return num(v, 1) + " years"; },
    gw: function (v) { return num(v, v < 10 ? 1 : 0) + " GW"; },
    n: function (v) { return v >= 1e6 ? num(v / 1e6, 1) + "m" : num(v); },
    mil: function (v) { return num(v) + "m"; },
    gold: function (v) { return num(v) + (v === 1 ? " gold" : " golds"); }
  };

  /* ---- the rows --------------------------------------------------------- */

  // key: a series in data.js. done: [year China did it, year India did it].
  // plan: India's official date for something it has not done yet.
  var ROWS = [
    { id: "income", topic: 1, name: "Income per person", title: "Income per person", sub: "GDP per person, current US dollars at market exchange rates", key: "income", f: F.usd, pace: 1,
      note: "In 1991 India nearly ran out of foreign currency and devalued the rupee by about 18%, so its income in dollars fell. China had been opening up since 1978 and kept climbing. With inflation taken out, the lines cross earlier, in 1979. Adjusted for local prices, the figures are $10,105 and $25,067 and the gap is 15 years." },
    { id: "exports", topic: 1, name: "Goods exports", title: "Goods exports", sub: "Billions of current US dollars", key: "exports", f: F.bn, pace: 1,
      note: "Neither country sold much to the world in 1980. China joined the World Trade Organization at the end of 2001, and its exports are now more than eight times India's." },
    { id: "it", topic: 1, name: "IT exports", title: "Software and IT exports", sub: "Billions of current US dollars", key: "it", f: F.bn,
      note: "India's clearest lead. It has sold more software and IT services than China in every year on record. The lead was nearly ten times in 2005 and is under three times now." },

    { id: "factories", topic: 2, name: "Factory output", title: "Factory output", sub: "Manufacturing value added, billions of current US dollars", key: "manuf", f: F.bn, pace: 1, least: 1,
      note: "China makes 27% of everything the world manufactures and India makes 3%. China was already past India's present output in 2004, when its series starts, so the true gap is longer." },
    { id: "steel", topic: 2, name: "Steel", title: "Crude steel", sub: "Million tonnes made each year", key: "steel", f: F.mt, tick: F.n, pace: 1,
      note: "India made more steel than China until 1952. China now makes in nine weeks what India makes in a year." },
    { id: "robots", topic: 2, name: "Factory robots", title: "Factory robots", sub: "Industrial robots installed each year", key: "robots", f: F.n, least: 1,
      note: "China put in more than half of all the robots installed in the world in 2025. Its yearly series starts in 2011, already at twice India's present number." },
    { id: "ev", topic: 2, name: "Electric cars", title: "Electric cars", sub: "Sold each year, including plug-in hybrids", key: "ev", f: F.n,
      note: "More than half of the new cars sold in China now have a plug. India's sales nearly doubled in 2025, from a small base." },
    { id: "fab", topic: 2, name: "90nm chip fab", title: "A commercial 90nm chip fab", done: [2006.4, 0], plan: 2028.5, planned: "mid-2028", did: "2006",
      note: "India started first and lost its lead to a fire. Its first big commercial fab, at Dholera, was promised at 28nm and will now open at 90nm.",
      events: [[1984, "IN", "State plant at Mohali starts making chips"], [1989, "IN", "Fire destroys the plant. It restarts in 1997"], [2006, "CN", "SMIC sells its first 90nm chips"], [2014, "CN", "28nm phone chips for Qualcomm"], [2021, "CN", "7nm shipping"], [2025, "CN", "Between 7nm and 5nm, in a Huawei phone"], [2026, "IN", "First large chip packaging plants open"], [2028, "IN", "Dholera due to open at 90nm", 1]] },

    { id: "ai", topic: 3, name: "Top 10 AI lab", title: "A lab in the AI top 10", done: [2025.1, 0], did: "February 2025", noyears: 1,
      note: "Five of the ten best labs are Chinese and none is Indian. India's best model, Sarvam 105B, is listed but has not been scored on this version of the index. In August, on an older version, it got about 12 and China's best got 60. AI moves too fast for a gap in years to mean much, so this row has no number.",
      bars: ["Best model from each lab, 30 December 2026. Artificial Analysis Intelligence Index", [["Anthropic", 65, ""], ["OpenAI", 61, ""], ["Google", 59, ""], ["Meta", 46, ""], ["Kimi", 44, "cn"], ["MiniMax", 43, "cn"], ["InclusionAI", 41, "cn"], ["DeepSeek", 40, "cn"], ["Alibaba", 39, "cn"], ["Subquadratic", 38, ""], ["Sarvam", null, "in"]]] },
    { id: "patents", topic: 3, name: "Patents", title: "Patent filings", sub: "Applications filed by residents each year", key: "patents", f: F.n, pace: 1, since: 2014,
      note: "This counts filings, not how good they are. India's have grown 18% a year for ten years." },
    { id: "papers", topic: 3, name: "Research papers", title: "Research papers", sub: "Scientific and technical journal articles each year", key: "papers", f: F.n,
      note: "India now publishes about as much as China did in 2008. China publishes four times as much." },
    { id: "research", topic: 3, name: "Research spending", title: "Research spending", sub: "Percent of GDP", key: "rd", f: F.pct2, tick: F.pct,
      note: "The one that went backwards. India spent a bigger share of its economy on research than China until 1998. China's share has since quadrupled, and India's is where it was in 2005." },
    { id: "online", topic: 3, name: "People online", title: "People online", sub: "Percent of the population using the internet", key: "net", f: F.pct,
      note: "The gap that closed fastest. In 2015 it was 15% in India and 50% in China. India's UPI now handles about 824 million payments a day." },

    { id: "power", topic: 4, name: "Electricity", title: "Electricity", sub: "Kilowatt hours generated per person each year", key: "power", f: F.kwh, tick: F.n, pace: 1,
      note: "Everything else runs on this. China generates five times as much for each person." },
    { id: "solar", topic: 4, name: "Solar power", title: "Solar power", sub: "Gigawatts installed", key: "solar", f: F.gw, tick: F.n, pace: 1,
      note: "The hopeful one. India's solar has grown 37% a year for ten years." },
    { id: "rail", topic: 4, name: "Railways", title: "Railways", sub: "Kilometres of route", key: "rail", f: F.km, tick: function (v) { return num(v * 1000); },
      note: "India inherited one of the biggest railways in the world and had more of it than China until 1995. It has added about 15,000 km since independence. China has added more than 140,000 km since 1952. India leads on wires: 99.6% of its broad gauge is electric, against about 75% in China in 2023." },
    { id: "highspeed", topic: 4, name: "High-speed rail", title: "High-speed rail", sub: "Kilometres in service. Dots are reported figures", key: "hsr", f: F.km, tick: function (v) { return num(v * 1000); }, dots: 1, done: [2008.6, 0], plan: 2027.6, planned: "August 2027", did: "2008",
      note: "Beijing to Tianjin opened in August 2008. India's first stretch, Surat to Bilimora, is due on 15 August 2027, and the full Mumbai to Ahmedabad line in 2029." },

    { id: "military", topic: 5, name: "Military spending", title: "Military spending", sub: "Billions of constant 2024 US dollars", key: "mil", f: F.bn,
      note: "India spent slightly more in 1989 and 1990. India is the world's second largest arms importer. China's imports fell 72% in five years and it is the fifth largest exporter." },
    { id: "nuclear", topic: 5, name: "Nuclear warheads", title: "Nuclear warheads", sub: "Estimated stockpile", key: "nuclear", f: F.n,
      note: "China first tested a bomb in 1964 and India in 1974, though India's stockpile is only counted from 1998. This is a choice as much as a race. China held at about 235 for thirty years, then more than doubled its stock after 2019. These are warheads, because good yearly counts of missiles are hard to find." },
    { id: "stealth", topic: 5, name: "Stealth fighter", title: "First flight of a stealth fighter", done: [2011.03, 0], plan: 2028.7, planned: "September 2028", did: "January 2011",
      note: "Estimates of China's J-20 fleet run from 300 to 500. India has none.",
      events: [[2011, "CN", "J-20 first flies"], [2028, "IN", "AMCA due to fly", 1]] },
    { id: "carrier", topic: 5, name: "Aircraft carrier", title: "Aircraft carrier", done: [2012.73, 1961.17], did: "2012", idid: "1961",
      note: "India had one half a century earlier, bought from Britain. China now has three to India's two. Submarines went the other way: China had a nuclear-powered one of its own in 1974 and India in 2016.",
      events: [[1961, "IN", "INS Vikrant commissioned"], [2012, "CN", "Liaoning commissioned"], [2025, "CN", "Fujian, China's third"]] },
    { id: "orbit", topic: 5, name: "Person in orbit", title: "Putting a person in orbit", done: [2003.79, 0], plan: 2028.5, planned: "2028", did: "October 2003",
      note: "China has done it many times since and has its own space station.",
      events: [[2003, "CN", "Shenzhou 5 carries Yang Liwei"], [2028, "IN", "First crewed Gaganyaan flight due", 1]] },
    { id: "mars", topic: 5, name: "Mars orbit", title: "Reaching Mars orbit", done: [2021.11, 2014.73], did: "February 2021", idid: "September 2014",
      note: "India got there first, on its first try. China arrived seven years later and landed a rover as well.",
      events: [[2014, "IN", "Mangalyaan enters orbit"], [2021, "CN", "Tianwen-1 enters orbit, then lands a rover"]] },

    { id: "life", topic: 6, name: "Life expectancy", title: "Life expectancy", sub: "Years at birth. 1960 is China's Great Leap famine", key: "life", f: F.age, tick: F.n, min: 30, max: 80,
      note: "China's lead was mostly won before its economy took off. The gap has nearly halved since 1980." },
    { id: "people", topic: 6, name: "Population", title: "Population", sub: "Millions of people", key: "pop", f: F.mil, tick: F.n,
      note: "India passed China in 2021 in World Bank figures. India's population is still growing and China's is shrinking." },
    { id: "olympics", topic: 7, name: "Olympic golds", title: "Olympic golds", sub: "Running total, Summer Games", key: "goldtotal", f: F.gold, tick: F.n,
      note: "India had eight golds, all in hockey, before the People's Republic won its first. China then won 15 at one Games in 1984. In Paris in 2024 China won 91 medals. India has won 41 in its history." },
    { id: "maths", topic: 7, name: "Maths olympiad", title: "Maths olympiad", sub: "Place at the International Mathematical Olympiad. First is at the top", key: "imo", f: ordinal, tick: F.n, rank: 1, ticks: [1, 10, 20, 30, 40, 50],
      note: "China has come first 26 times. India's best is fourth, in 2024, and it has made the top ten four years running." },
    { id: "chess", topic: 7, name: "Chess olympiad", title: "Gold at the Chess Olympiad", done: [2014.6, 2024.7], did: "2014", idid: "2024",
      note: "The one where India has caught up. This row is the open event.",
      events: [[2014, "CN", "Wins the open event for the first time"], [2024, "IN", "Wins both the open and the women's"], [2024, "IN", "Gukesh takes the world title from Ding Liren"], [2026, "IN", "Silver in the open, bronze in the women's"], [2026, "CN", "Gold in the women's"]] },
    { id: "basketball", topic: 7, name: "NBA draft pick", title: "A player drafted by the NBA", done: [1987.47, 2015.48], did: "1987", idid: "2015",
      note: "China's men are 31st in the world rankings and India's are 78th. China has won 16 Asian titles. India's best finish is fourth, in 1975, the year China won its first.",
      events: [[1975, "CN", "Wins the Asian title. India comes fourth"], [1987, "CN", "Song Tao drafted by Atlanta"], [2002, "CN", "Yao Ming is the first pick"], [2015, "IN", "Satnam Singh drafted by Dallas"], [2025, "CN", "Yang Hansen is the 16th pick"]] }
  ];

  // Work out each row's gap: the year China first reached India's latest figure.
  ROWS.forEach(function (r) {
    if (r.key) {
      r.I = S[r.key].IN; r.C = S[r.key].CN;
      r.fi = fill(r.I); r.fc = fill(r.C);
      r.iy = years(r.I).pop(); r.cy = years(r.C).pop();
      r.lead = function (y) { // above 1 means India leads
        var i = r.fi[y], c = r.fc[y];
        if (i == null || c == null || (!i && !c)) return null;
        return r.rank ? c / i : i / c; // 0 or Infinity when only one has any
      };
    }
    if (r.done) {
      if (r.done[1]) { r.from = r.done[0]; r.to = r.done[1]; r.gap = Math.floor(r.to) - Math.floor(r.from); }
      else { r.from = r.done[0]; r.to = null; r.gap = Math.floor(NOW - r.from); r.open = true; }
    } else if (r.lead(r.iy) < 1) {
      var v = r.I[r.iy];
      r.match = years(r.C).filter(function (y) { return r.rank ? r.C[y] <= v : r.C[y] >= v; })[0];
      r.from = r.match + 0.5; r.to = r.iy + 0.5; r.gap = r.iy - r.match;
    }
    // The year the lead changed hands for good, if both have held it.
    if (r.key) {
      var led = years(r.fi).filter(function (y) { return r.lead(y) != null; }), now = r.lead(led[led.length - 1]) > 1;
      for (var n = led.length - 1; n >= 0 && r.lead(led[n]) > 1 === now; n--) r.flip = led[n];
      if (n < 0) r.flip = null;
    }
    r.behind = r.gap > 0;
    r.lag = r.noyears ? "not yet" : r.behind ? r.gap + (r.open || r.least ? "+" : "") + " years" : r.done ? "India first" : "India leads";
    r.sort = r.noyears ? 0.5 : r.behind ? r.gap : r.done ? r.gap : -1;
  });

  /* ---- the map ---------------------------------------------------------- */

  var list = $("rows"), axis = $("axis"), cursor = $("cursor"), pill = $("pill"), panel = $("panel"), map = $("map");
  var small = matchMedia("(max-width: 62rem)"), current = null, year = null, chart = null, read = null;

  for (var d = 1950; d <= 2020; d += 10) {
    var t = el("span", d === 1990 ? "flip" : "", d === 1990 ? FLIP : d);
    t.style.left = pos((d === 1990 ? FLIP : d) + 0.5) + "%";
    axis.appendChild(t);
  }

  // One ribbon per row. Colour says who led and thickness says by how much, full at eight
  // times. It pinches where the lead changed hands, and is strong between the two dots.
  function ribbon(r) {
    var runs = [], end = r.to || NOW;
    for (var y = FROM; y < NOW; y++) {
      var k = r.lead(y), last = runs[runs.length - 1];
      if (k == null) continue;
      if (!last || last.up !== k > 1) runs.push(last = { up: k > 1, from: y, v: [] });
      last.v.push(Math.min(3, Math.abs(Math.log2(k))));
    }
    if (!runs.length || (runs.length === 1 && runs[0].v.length < 2)) return null;
    var box = svg("svg", { viewBox: "0 -1 " + (TO - FROM) + " 2", preserveAspectRatio: "none", class: "ribbon" });
    var paths = runs.map(function (run, n) {
      var stop = run.from + run.v.length;
      if (n === runs.length - 1 && r.to && r.to < stop) stop = r.to;
      return { d: outline(run.from - FROM, stop - FROM, soften(soften(run.v)), n > 0, n < runs.length - 1), class: run.up ? "in" : "cn" };
    });
    paths.forEach(function (p) { svg("path", p, box); });
    if (r.from && end > r.from) {
      var x = r.from - FROM, w = end - r.from;
      var strong = svg("svg", { x: x, y: -1, width: w, height: 2, viewBox: x + " -1 " + w + " 2", preserveAspectRatio: "none", class: "strong" }, box);
      paths.forEach(function (p) { svg("path", p, strong); });
    }
    return box;
  }

  // Averages neighbours, but only inside one side's run, so a change of lead never moves.
  function soften(v) {
    return v.map(function (x, i) { return ((i ? v[i - 1] : x) + 2 * x + (i < v.length - 1 ? v[i + 1] : x)) / 4; });
  }

  // The top edge from a to z, then the same edge back underneath. Outer ends are
  // rounded, and ends where the lead changed hands come to a point.
  function outline(a, z, v, pinchA, pinchZ) {
    var p = v.map(function (x, i) { return [a + i + 0.5, 0.14 + 0.86 * Math.pow(x / 3, 0.8)]; });
    var n = p.length - 1, cap = 0.7;
    p[0][0] = Math.min(a + (pinchA ? 0.5 : cap), z);
    if (n && z - p[n][0] < 0.1) p[n][0] = z;
    function half(side) {
      var s = pinchA ? "L" + at(p[0]) : "C" + at([a, p[0][1] * 0.6]) + " " + at([a + cap * 0.4, p[0][1]]) + " " + at(p[0]);
      for (var i = 0; i < n; i++) {
        var b = p[i], c = p[i + 1], o = p[i - 1] || b, q = p[i + 2] || c;
        s += "C" + at([b[0] + (c[0] - o[0]) / 6, b[1] + (c[1] - o[1]) / 6]) + " " + at([c[0] - (q[0] - b[0]) / 6, c[1] - (q[1] - b[1]) / 6]) + " " + at(c);
      }
      var e = p[n];
      if (pinchZ) s += "L" + z + ",0";
      else if (z > e[0]) s += "C" + at([e[0] + (z - e[0]) * 0.6, e[1]]) + " " + at([z, e[1] * 0.6]) + " " + z + ",0";
      else s += "L" + z + ",0";
      return s;
      function at(xy) { return xy[0].toFixed(2) + "," + (side * Math.min(1, xy[1])).toFixed(3); }
    }
    return "M" + a + ",0" + half(-1) + "M" + a + ",0" + half(1);
  }

  ROWS.forEach(function (r) {
    var li = el("li", "row"), b = el("button"), track = el("span", "track"), lag = el("span", "lag", r.lag);
    b.type = "button"; b.tabIndex = -1;
    var band = r.key && ribbon(r);
    if (band) track.appendChild(band);
    if (r.from) {
      var end = r.to || NOW, lo = Math.min(r.from, end), link = el("i", "link " + (r.to && r.to < r.from ? "in" : "cn"));
      link.style.cssText = "left:" + pos(lo) + "%;width:" + (pos(Math.max(r.from, end)) - pos(lo)) + "%";
      track.appendChild(link);
      if (r.plan) {
        var rest = el("i", "link rest cn");
        rest.style.cssText = "left:" + pos(NOW) + "%;width:" + (pos(r.plan) - pos(NOW)) + "%";
        track.appendChild(rest);
      }
      var c = el("i", "dot cn"); c.style.left = pos(r.from) + "%"; track.appendChild(c);
      if (r.to || r.plan) { var i = el("i", "dot in" + (r.to ? "" : " plan")); i.style.left = pos(r.to || r.plan) + "%"; track.appendChild(i); }
    }
    b.append(el("span", "what", r.name), track, lag);
    b.setAttribute("aria-label", r.title + ". " + (r.noyears ? "India has not done it yet" : r.behind ? "India is " + r.lag + " behind" : r.lag) + ".");
    b.addEventListener("click", function () { select(r, true); });
    li.appendChild(b);
    r.li = li; r.b = b; r.lagEl = lag; r.track = track;
  });

  function arrange() {
    var by = $("bygap").checked;
    var rows = ROWS.slice();
    if (by) rows.sort(function (a, b) { return b.sort - a.sort; });
    rows.forEach(function (r, i) {
      r.li.classList.toggle("first", !by && i > 0 && rows[i - 1].topic !== r.topic);
      list.appendChild(r.li);
    });
    list.shown = rows;
  }
  $("bygap").addEventListener("change", arrange);
  $("bytopic").addEventListener("change", arrange);

  // Who was ahead in a given year, as a label and a colour.
  function standing(r, y) {
    if (!r.key) {
      var cn = Math.floor(r.done[0]) <= y, ind = r.done[1] > 0 && Math.floor(r.done[1]) <= y;
      return cn && ind ? ["both", "none"] : cn ? ["China only", "cn"] : ind ? ["India only", "in"] : ["neither", "none"];
    }
    // After a series ends, its latest figure still stands.
    var k = r.lead(Math.min(y, r.iy, r.cy));
    if (k == null) return r.done && y < r.done[0] ? ["neither", "none"] : ["no data", "none"];
    if (k === 0) return ["China only", "cn"];
    if (k === Infinity) return ["India only", "in"];
    var times = Math.max(k, 1 / k), more = Math.round((times - 1) * 100);
    if (!more) return ["level", "none"];
    return [times < 1.1 ? "by " + more + "%" : num(times, times < 10 ? 1 : 0) + " times", k > 1 ? "in" : "cn"];
  }

  // Both upright lines sit in the middle of their year, so they meet on 1991.
  function stand(line, y) {
    var tr = ROWS[0].track.getBoundingClientRect(), m = map.getBoundingClientRect();
    line.style.left = Math.round(tr.left - m.left + (tr.width * (y + 0.5 - FROM)) / (TO - FROM)) + "px";
  }
  new ResizeObserver(function () { stand($("mark"), FLIP); }).observe(list);

  // Pick a year anywhere on the page and everything shows that year.
  function setYear(y) {
    if (y === year) return;
    year = y;
    document.body.classList.toggle("scrub", y != null);
    if (y != null) {
      stand(cursor, y);
      pill.textContent = y;
    }
    ROWS.forEach(function (r) {
      if (y == null) { r.lagEl.textContent = r.lag; r.lagEl.className = "lag"; return; }
      var s = standing(r, y);
      r.lagEl.textContent = s[0];
      r.lagEl.className = "lag at " + s[1];
    });
    if (read) read(y);
    if (chart) chart(y);
  }

  map.addEventListener("pointermove", function (e) {
    var tr = ROWS[0].track.getBoundingClientRect(), y = Math.floor(FROM + ((e.clientX - tr.left) / tr.width) * (TO - FROM));
    setYear(y >= FROM && y < NOW && e.clientX >= tr.left ? y : null);
  });
  map.addEventListener("pointerleave", function () { setYear(null); });

  list.addEventListener("keydown", function (e) {
    var rows = list.shown, i = rows.indexOf(current), k = e.key;
    if (k === "ArrowDown" || k === "ArrowUp") {
      e.preventDefault();
      var r = rows[Math.min(rows.length - 1, Math.max(0, i + (k === "ArrowDown" ? 1 : -1)))];
      select(r, !small.matches); r.b.focus();
    } else if (k === "ArrowLeft" || k === "ArrowRight") {
      e.preventDefault();
      setYear(year == null ? 2025 : Math.min(NOW - 1, Math.max(FROM, year + (k === "ArrowLeft" ? -1 : 1))));
    }
  });
  list.addEventListener("focusout", function () { setYear(null); });

  /* ---- the panel -------------------------------------------------------- */

  function verdict(r) {
    if (r.done) {
      if (r.open) return ["Not yet", "China got there " + (r.noyears ? "by " : "in ") + r.did + "." + (r.planned ? " India plans to in " + r.planned + "." : "")];
      return [r.behind ? r.gap + " years behind" : "India got there first", "India in " + r.idid + ", China in " + r.did + "."];
    }
    if (!r.behind) {
      var k = r.lead(r.iy);
      return ["India is ahead", k < 1.5 ? "By " + num((k - 1) * 100) + "%." : "By " + num(k, 1) + " times."];
    }
    if (r.rank) return [r.gap + " years behind", "China was already in the top " + r.I[r.iy] + " in " + r.match + "."];
    return [(r.least ? "At least " : "") + r.gap + " years behind", r.least
      ? "China was past India's " + r.f(r.I[r.iy]) + " by " + r.match + "."
      : "China passed India's " + r.f(r.I[r.iy]) + " in " + r.match + "."];
  }

  function select(r, open) {
    if (current) { current.li.classList.remove("on"); current.b.tabIndex = -1; current.b.removeAttribute("aria-current"); }
    current = r;
    r.li.classList.add("on"); r.b.tabIndex = 0; r.b.setAttribute("aria-current", "true");
    chart = read = null;
    var body = $("detail"), v = verdict(r), p = el("p", "verdict");
    p.append(el("b", "", v[0]), v[1] + (r.flip ? " " + (r.behind ? "China" : "India") + " took the lead for good in " + r.flip + "." : ""));
    body.replaceChildren(el("h2", "", r.title), p);
    if (r.key) figure(r, body);
    if (r.bars) bars(r, body);
    if (r.events) events(r, body);
    body.appendChild(el("p", "note", r.note));
    if (r.pace) {
      var since = r.since || 2015, i = r.I[r.iy], g = Math.pow(i / r.I[since], 1 / (r.iy - since)) - 1;
      var when = Math.round(r.iy + Math.log(r.C[r.cy] / i) / Math.log(1 + g));
      body.appendChild(el("p", "note", "At the pace of its last ten years, India gets to China's " + r.cy + " level in " + when + ". China will have moved on by then."));
    }
    panel.scrollTop = 0;
    if (open) {
      panel.classList.add("open");
      history.replaceState(null, "", "#" + r.id);
    }
    if (year != null) { if (read) read(year); if (chart) chart(year); }
  }
  function close() {
    if (!panel.classList.contains("open") || !small.matches) return;
    panel.classList.remove("open");
    current.b.focus({ preventScroll: true });
  }
  $("close").addEventListener("click", close);
  addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });

  function events(r, body) {
    var ol = el("ol", "events");
    r.events.forEach(function (e) {
      var li = el("li");
      li.append(el("b", "", e[0]), el("i", "dot " + (e[1] === "IN" ? "in" : "cn") + (e[3] ? " plan" : "")), el("span", "", (e[1] === "IN" ? "India. " : "China. ") + e[2]));
      ol.appendChild(li);
    });
    body.appendChild(ol);
  }

  function bars(r, body) {
    var dl = el("dl", "bars");
    body.appendChild(el("p", "sub", r.bars[0]));
    r.bars[1].forEach(function (b) {
      var dd = el("dd", b[2]), i = el("i");
      if (b[1] == null) dd.append(el("i", "dot"), el("span", "", "India, not scored"));
      else {
        i.style.width = (b[1] / 65) * 86 + "%";
        dd.append(i, el("b", "", b[1]));
      }
      dl.append(el("dt", "", b[0]), dd);
    });
    body.appendChild(dl);
  }

  function figure(r, body) {
    var fig = el("figure"), rd = el("div", "read"), plot = el("div", "plot");
    var cell = {};
    [["IN", "India", "in"], ["CN", "China", "cn"]].forEach(function (c) {
      var d = el("div"), h = el("span"), b = el("b"), nm = el("span", "", "");
      h.append(el("i", "dot " + c[2]), nm);
      d.append(h, b); rd.appendChild(d);
      cell[c[0]] = function (y, s, raw) {
        nm.textContent = c[1] + " " + y;
        b.textContent = s[y] == null ? "no figure" : (raw[y] == null ? "about " : "") + r.f(s[y]);
        b.className = s[y] == null ? "none" : "";
      };
    });
    fig.append(el("figcaption", "sub", r.sub), rd, plot);
    body.appendChild(fig);
    read = function (y) {
      cell.IN(y == null ? r.iy : Math.min(y, r.iy), r.fi, r.I);
      cell.CN(y == null ? r.cy : Math.min(y, r.cy), r.fc, r.C);
    };
    read(null);

    var iy = years(r.I), cy = years(r.C), x0 = Math.min(iy[0], cy[0]), x1 = Math.max(r.iy, r.cy), tick = r.tick || r.f;
    if (r.key === "goldtotal" || r.key === "solar") x0 = r.key === "solar" ? 2005 : x0;
    var top = r.max || 0, min = r.min || 0, ticks = r.ticks;
    iy.concat(cy).forEach(function (y) { top = Math.max(top, r.I[y] || 0, r.C[y] || 0); });
    if (!ticks) {
      var raw = (top - min) / 4, mag = Math.pow(10, Math.floor(Math.log10(raw)));
      var step = [1, 2, 2.5, 5, 10].map(function (m) { return m * mag; }).filter(function (s) { return s >= raw * 0.99; })[0];
      ticks = [];
      for (var v = min; v <= top; v += step) ticks.push(v);
    }
    var bottom = r.rank ? 54 : min, ceil = r.rank ? 0 : top * 1.02;

    function draw() {
      var W = plot.clientWidth, H = Math.round(Math.max(170, Math.min(270, innerHeight * 0.26)));
      if (!W) return;
      var L = 10 + 7 * Math.max.apply(null, ticks.map(function (v) { return tick(v).length; })), R = 50, T = 10, B = 24;
      var X = function (y) { return L + ((y - x0) / (x1 - x0)) * (W - L - R); };
      var Y = function (v) { return H - B - ((v - bottom) / (ceil - bottom)) * (H - T - B); };
      plot.replaceChildren();
      var g = svg("svg", { height: H, viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": r.title + ". India " + r.f(r.I[r.iy]) + " in " + r.iy + ", China " + r.f(r.C[r.cy]) + " in " + r.cy + "." }, plot);
      ticks.forEach(function (v) {
        svg("line", { class: "grid", x1: L, x2: W - R, y1: Y(v), y2: Y(v) }, g);
        svg("text", { x: L - 8, y: Y(v) + 4.5, "text-anchor": "end" }, g, tick(v));
      });
      var gap = x1 - x0 > 50 ? 20 : x1 - x0 > 24 ? 10 : 5;
      for (var y = Math.ceil(x0 / gap) * gap; y <= x1; y += gap) svg("text", { x: X(y), y: H - 5, "text-anchor": "middle" }, g, y);

      var ends = {};
      [["CN", r.C, cy, r.cy, "cn"], ["IN", r.I, iy, r.iy, "in"]].forEach(function (c) {
        var ys = c[2].filter(function (y) { return y >= x0; });
        var n = svg("g", { class: c[4] }, g);
        svg("path", { class: "ln", d: ys.map(function (y, i) { return (i ? "L" : "M") + X(y).toFixed(1) + "," + Y(c[1][y]).toFixed(1); }).join("") }, n);
        if (r.dots) ys.forEach(function (y) { svg("circle", { class: "pt", cx: X(y), cy: Y(c[1][y]), r: 3.5 }, n); });
        svg("circle", { class: "pt", cx: X(c[3]), cy: Y(c[1][c[3]]), r: 5.5 }, n);
        ends[c[0]] = Y(c[1][c[3]]);
      });
      var a = ends.CN, b = ends.IN;
      if (Math.abs(a - b) < 18) { var m = (a + b) / 2, up = a <= b ? -1 : 1; a = m + up * 9; b = m - up * 9; }
      svg("text", { class: "end", x: W - R + 10, y: Math.min(H - B, a + 5) }, g, "China");
      svg("text", { class: "end", x: W - R + 10, y: Math.min(H - B + 2, b + 5) }, g, "India");
      var cross = svg("line", { class: "cross", y1: T, y2: H - B, visibility: "hidden" }, g);

      chart = function (y) {
        var on = y != null && y >= x0 && y <= x1;
        cross.setAttribute("visibility", on ? "visible" : "hidden");
        if (on) { cross.setAttribute("x1", X(y)); cross.setAttribute("x2", X(y)); }
      };
      g.addEventListener("pointermove", function (e) {
        var q = g.getBoundingClientRect(), y = Math.round(x0 + ((e.clientX - q.left - L) / (W - L - R)) * (x1 - x0));
        setYear(Math.max(x0, Math.min(x1, y)));
      });
      g.addEventListener("pointerleave", function () { setYear(null); });
    }

    draw();
    var w = plot.clientWidth;
    new ResizeObserver(function () { if (plot.isConnected && plot.clientWidth !== w) { w = plot.clientWidth; draw(); } }).observe(plot);
  }

  /* ---- start ------------------------------------------------------------ */

  arrange();
  var want = location.hash.slice(1), hit = ROWS.filter(function (r) { return r.id === want; })[0];
  select(hit || ROWS[0], !!hit);

  var dlg = $("sources");
  $("more").addEventListener("click", function () { dlg.showModal(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
})();
