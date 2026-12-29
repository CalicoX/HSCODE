// Common hierarchy plus the national lines for the current page only.
export function createLookup(DATA, catalog, lines, exporting = false) {
  const { CHAPTERS } = DATA
  const annotations = new Map(DATA.HS_ENTRIES.map(item => [item.code, item]))
  const HS = Object.create(null)
  const HS_ENTRIES = []
  const COUNTRIES = { US: { id: "US", name: "United States", system: exporting ? "Schedule B" : "HTSUS", digits: 10 } }
  const DESTINATIONS = ["US"]
  const source = exporting ? "Census Schedule B · " + lines.release.split("/").pop()
    : "USITC · " + lines.release.replace("HTSRev", " HTS Rev. ")
  for (const code of Object.keys(catalog).sort()) {
    if (code.length !== 6 || (code.startsWith("98") && !lines[code])) continue
    const chapter = code.slice(0, 2)
    const heading = code.slice(0, 4)
    const sub = catalog[code]
    const title = catalog[heading]
    const entry = annotations.get(code) || {
      code, chapter: { num: chapter, title: catalog[chapter] },
      heading: { num: heading, title }, sub: { title: sub },
      short: title === sub ? sub : title + " · " + sub,
      terms: [], rank: 0, tags: chapter === '61' ? { knitted: true } : chapter === '62' ? { woven: true } : {}, verify: []
    }
    const optionLabel = DATA.OPTION_LABELS[code]
    HS[code] = optionLabel ? { ...entry, optionLabel } : entry
    HS_ENTRIES.push(HS[code])
  }
  const groups = new Map(CHAPTERS.map(group => [group.range, HS_ENTRIES.filter(entry => {
    const n = Number(entry.chapter.num)
    return group.from <= n && n <= group.to
  })]))
  function localRows(code) {
    const rows = (lines[code] || []).map(([suffix, desc, value, col2, unit]) => ({
      code: code + suffix, desc, duty: exporting ? "" : value, col2, unit: exporting ? value : unit,
      detail: [desc, (exporting ? "Schedule B " : "HTS ") + code + suffix, source].join(" · ")
    }))
    return { rows, source, real: !!rows.length, note: rows.length ? "" : "No ten-digit line in this edition." }
  }

  function normalize(text) {
    return text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }

  /* --------------------------------------------------------------- matching */
  const productChoices = new Map(DATA.PRODUCT_CHOICES.flatMap(group => group.names.map(name => [name, group])))
  const aliasesByName = new Map()
  for (const entry of HS_ENTRIES) {
    for (const term of entry.terms) {
      const name = normalize(term)
      if (!aliasesByName.has(name)) aliasesByName.set(name, new Set())
      aliasesByName.get(name).add(entry)
    }
  }
  const reviewHint = "Review the suggested HS codes or enter a more specific description."

  function shirtChoices(name) {
    const garment = name.match(/(?:^| )(shirt blouse|blouse|dress shirt|button down|button up|t shirt|tshirt|shirt)$/)
    if (!garment) return
    const modifiers = name.slice(0, garment.index).replace(/\b(men|women|boy|girl) s\b/g, "$1")
    let wearer = name.endsWith("blouse") ? "women" : null
    let fabric, construction
    for (const term of modifiers.split(" ")) {
      if (!term || term === "100") continue
      if (!wearer && /^(men|boy)s?$/.test(term)) wearer = "men"
      else if (!wearer && /^(women|girl)s?$/.test(term)) wearer = "women"
      else if (!construction && /^(knit|knitted|crocheted|woven)$/.test(term)) construction = term === "woven" ? "woven" : "knitted"
      else if (!fabric && /^(linen|flax|cotton|polyester|silk|wool)$/.test(term)) fabric = term
      else return // Unknown qualifier or a blend needs more information.
    }
    if (garment[1] === "t shirt" || garment[1] === "tshirt") {
      if (construction === "woven") return
      return { codes: fabric ? [fabric === "cotton" ? "610910" : "610990"] : ["610910", "610990"],
        prompt: "Confirm the knit construction and main fiber." }
    }
    const codes = DATA.SHIRTS.flatMap(({ wearer: target, construction: type, ...fibers }) => {
      if ((wearer && wearer !== target) || (construction && type !== construction)) return []
      return fabric ? [fibers[fabric] || fibers.other] : Object.values(fibers)
    })
    return { codes, prompt: "Confirm the main fiber, construction and who the shirt is made for." }
  }

  // Match whole names only. A modifier such as “coffee” or “laptop” alone
  // gives no reliable information about the classification of a compound.
  function namedProduct(q) {
    const singular = q.endsWith("s") ? q.slice(0, -1) : q
    const group = productChoices.get(q) || productChoices.get(singular) || shirtChoices(singular)
    if (group) {
      const codes = group.code ? [group.code, ...(group.alternatives || [])] : group.codes
      const candidates = codes.map(code => HS[code]).filter(Boolean)
      if (candidates.length) return { candidates, entry: HS[group.code], prompt: group.prompt }
      return
    }
    const entries = aliasesByName.get(q) || aliasesByName.get(singular)
    if (!entries) return
    const candidates = [...entries].sort((a, b) => a.rank - b.rank)
    return candidates.length === 1 ? { candidates, entry: candidates[0] } : { candidates, prompt: reviewHint }
  }

  // Use spelling suggestions for words only. A mistyped numeric code stays unmatched.
  const aliases = new Set([...aliasesByName.keys(), ...productChoices.keys()].flatMap(term => term.split(" ")).filter(word => word.length >= 4))
  function near(a, b) {
    if (Math.abs(a.length - b.length) > 1) return false
    if (a.length > b.length) return near(b, a)
    let i = 0
    while (i < a.length && a[i] === b[i]) i++
    if (a.length !== b.length) return a.slice(i) === b.slice(i + 1)
    return a.slice(i + 1) === b.slice(i + 1) ||
      (a[i] === b[i+1] && b[i] === a[i+1] && a.slice(i+2) === b.slice(i+2))
  }
  function correct(word) {
    if (aliases.has(word) || !/^[a-z]{5,24}$/.test(word)) return word
    const similar = [...aliases].filter(alias => near(word, alias))
    return similar.length === 1 ? similar[0] : word
  }
  const ignored = new Set(["the","and","for","with","other","product","goods","chapter","code","item","items"])
  const words = value => normalize(value).split(" ").filter(w => w.length > 2 && !ignored.has(w)).map(w => w.endsWith("ss") ? w : w.replace(/s$/, ""))
  let index
  function catalogMatches(query) {
    const tokens = [...new Set(words(query))]
    if (!tokens.length || tokens.length > 40) return []
    if (!index) {
      index = new Map()
      for (const entry of HS_ENTRIES) {
        const text = [entry.short, entry.heading.title, entry.sub.title, ...(lines[entry.code] || []).map(line => line[1])].join(" ")
        for (const word of new Set(words(text))) {
          if (!index.has(word)) index.set(word, new Set())
          index.get(word).add(entry)
        }
      }
    }
    const sets = tokens.map(token => index.get(token))
    if (sets.some(set => !set)) return []
    sets.sort((a,b) => a.size - b.size)
    const candidates = [...sets[0]].filter(e => sets.every(set => set.has(e)))
    const phrase = " " + tokens.join(" ") + " "
    const hasPhrase = text => (" " + text.join(" ") + " ").includes(phrase)
    const ranked = candidates.flatMap(entry => {
      const leaf = words(catalog[entry.code].split(":").at(-1))
      const title = words([entry.short, entry.heading.title, entry.sub.title].join(" "))
      const contains = text => tokens.every(word => text.includes(word))
      // Avoid combining separate items in a heading (e.g. “desks, screens,
      // ... chairs” for “desk chair”) or isolated words in national notes.
      const titleMatch = hasPhrase(title) || (contains(title) && tokens.some(word => leaf.includes(word)))
      if (!titleMatch && (tokens.length < 2 || !(lines[entry.code] || []).some(line => hasPhrase(words(line[1]))))) return []
      const score = contains(leaf) ? 3 : titleMatch ? 2 : 1
      return [{ entry, score }]
    })
    return ranked.sort((a,b) => b.score - a.score || a.entry.short.length - b.entry.short.length)
      .slice(0, 6).map(item => item.entry)
  }

  function detectFamily(candidates) {
    const has = tag => candidates.some(entry => entry.tags[tag])
    if (has("knitted") && has("woven")) return "apparel"
    if (has("porcelain") && has("ceramic")) return "tableware"
    return null
  }

  var REFINE = {
    apparel: {
      question: 'How is the garment made?',
      options: [
        { id: 'knitted', label: 'Knitted or crocheted' },
        { id: 'woven', label: 'Woven' },
        { id: 'unsure', label: 'Not sure' }
      ],
      feedback: {
        knitted: 'Knitted or crocheted construction points to chapter 61, so the woven options drop out.',
        woven: 'Woven construction points to chapter 62. The wearer then decides between the men’s and women’s headings.',
        unsure: 'Check whether the fabric is knitted or woven to narrow down the options.'
      }
    },
    tableware: {
      question: 'What is the body made of?',
      options: [
        { id: 'porcelain', label: 'Porcelain or china' },
        { id: 'ceramic', label: 'Stoneware or other ceramic' },
        { id: 'unsure', label: 'Not sure' }
      ],
      feedback: {
        porcelain: 'Porcelain or china has its own subheading, 691110.',
        ceramic: 'Stoneware and other ceramics stay in 691200, while porcelain moves to 691110.',
        unsure: 'Porcelain is a type of ceramic, so both subheadings remain listed.'
      }
    }
  };

  /* ------------------------------------------------------------- evaluation */
  function treeFor(digits) {
    var chapterNum = digits.slice(0, 2);
    const headings = headingsOf(chapterNum).filter(h => h.code.startsWith(digits))
    return {
      digits, level: digits.length === 2 ? "chapter" : "heading",
      chapterNum, chapterTitle: chapterTitle(chapterNum),
      heads: headings.map(head => ({
        code: head.code, title: head.name, subs: codesOf(head.code)
      }))
    }
  }

  function compute(raw) {
    var cleaned = raw.replace(/[\s.\-–—]/g, '');
    var isDigits = /^[0-9]+$/.test(cleaned) && cleaned.length >= 2;

    if (isDigits) {
      if (cleaned.length === 2 || cleaned.length === 4) {
        return { kind: 'tree', tree: treeFor(cleaned) };
      }
      if (cleaned.length === 6) {
        if (HS[cleaned]) return { kind: 'code', code: cleaned, entry: HS[cleaned] };
        return { kind: 'none', query: raw, reason: 'code', digits: cleaned };
      }
      if (cleaned.length < 6) {
        var matches = Object.keys(HS).filter(function (key) { return key.indexOf(cleaned) === 0; }).slice(0, 3);
        if (matches.length) {
          var candidates = matches.map(function (key) { return HS[key]; });
          return { kind: 'prefix', digits: cleaned, candidates: candidates, family: detectFamily(candidates) };
        }
        return { kind: 'none', query: raw, reason: 'code', digits: cleaned };
      }
      // A valid six-digit prefix alone does not validate a longer tariff number.
      var base = cleaned.slice(0, 6);
      if (HS[base] && (cleaned.length === 8 || cleaned.length === 10)) {
        var lines = localRows(base, 'US').rows;
        if (lines.some(function (line) { return line.code.startsWith(cleaned); })) {
          return { kind: 'localcode', digits: cleaned, code: base, entry: HS[base] };
        }
      }
      return { kind: 'none', query: raw, reason: 'code', digits: cleaned };
    }

    const q = normalize(raw)
    if (!q || q.length > 500 || !/[a-z]/.test(q)) return { kind: "none", query: raw, reason: "text" }
    let match = namedProduct(q)
    if (!match) {
      let candidates = catalogMatches(q)
      if (!candidates.length) {
        const suggestion = q.split(" ").map(correct).join(" ")
        if (suggestion !== q) {
          match = namedProduct(suggestion)
          if (!match) candidates = catalogMatches(suggestion)
        }
      }
      if (!match) {
        const exact = candidates.length === 1 && normalize(candidates[0].short) === q
        if (candidates.length) match = exact ? { candidates, entry: candidates[0] } : { candidates, prompt: reviewHint }
      }
    }
    if (match) return { kind: "product", query: raw, ...match, family: detectFamily(match.candidates) }

    var chapters = queryTokens(raw).length <= 10 ? chapterSuggestions(raw) : [];
    if (chapters.length) return { kind: 'chapters', query: raw, chapters: chapters };
    return { kind: 'none', query: raw, reason: 'text' };
  }

  function visibleCandidates(result, refine) {
    if (!result.candidates) return [];
    if (refine && result.family && refine !== 'unsure') {
      var filtered = result.candidates.filter(function (c) { return c.tags && c.tags[refine]; });
      if (filtered.length) return filtered;
    }
    return result.candidates;
  }

  function queryTokens(query) {
    return query.toLowerCase().split(/[^a-z0-9]+/).filter(function (word) {
      return word.length > 2 && ['the', 'and', 'for', 'with', 'other', 'product', 'goods', 'chapter', 'code', 'item', 'items'].indexOf(word) === -1;
    });
  }

  function wordScore(text, tokens) {
    var words = text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
    return tokens.filter(function (token) {
      return words.some(function (word) { return word.indexOf(token) === 0; });
    }).length;
  }

  function chapterOf(num) {
    var value = parseInt(num, 10);
    return CHAPTERS.filter(function (chapter) { return value >= chapter.from && value <= chapter.to; })[0] || null;
  }

  function chapterSuggestions(query) {
    var tokens = queryTokens(query);
    if (!tokens.length) return [];
    var groups = {};

    function bucket(chapter) {
      if (!groups[chapter.range]) {
        groups[chapter.range] = {
          range: chapter.range, from: chapter.from, to: chapter.to,
          label: chapter.label, count: 0, score: 0
        };
      }
      return groups[chapter.range];
    }

    Object.keys(HS).forEach(function (key) {
      var entry = HS[key];
      var score = wordScore(entry.chapter.title + ' ' + entry.heading.title + ' ' + entry.short, tokens);
      if (score !== tokens.length) return;
      var chapter = chapterOf(entry.chapter.num);
      if (!chapter) return;
      var group = bucket(chapter);
      group.count += 1;
      group.score += score;
    });

    CHAPTERS.forEach(function (chapter) {
      var score = wordScore(chapter.label, tokens);
      if (score !== tokens.length) return;
      bucket(chapter).score += score * 2;
    });

    return Object.keys(groups).map(function (key) {
      var group = groups[key];
      group.count = chapterEntries(group).length;
      return group;
    })
      .sort(function (a, b) { return b.score - a.score || a.from - b.from; })
      .slice(0, 4);
  }

  function chapterEntries(chapter) {
    return groups.get(chapter.range) || []
  }

  function chapterNums(chapter) {
    var seen = {};
    chapterEntries(chapter).forEach(function (entry) { seen[entry.chapter.num] = true; });
    return Object.keys(seen).sort();
  }

  function chapterTitle(num) {
    var hit = HS_ENTRIES.filter(function (entry) { return entry.chapter.num === num; })[0];
    return hit ? hit.chapter.title : 'Chapter ' + num;
  }

  function headingsOf(num) {
    var seen = {};
    var out = [];
    HS_ENTRIES.forEach(function (entry) {
      if (entry.chapter.num !== num || seen[entry.heading.num]) return;
      seen[entry.heading.num] = true;
      out.push({ code: entry.heading.num, name: entry.heading.title });
    });
    return out.sort(function (a, b) { return a.code.localeCompare(b.code); });
  }

  function codesOf(num) {
    return HS_ENTRIES.filter(function (entry) { return entry.heading.num === num; })
      .sort(function (a, b) { return a.code.localeCompare(b.code); })
      .map(function (entry) { return { code: entry.code, name: entry.short }; });
  }


  return {
    source, compute, visibleCandidates, localRows, chapterEntries, chapterNums, chapterTitle,
    headingsOf, codesOf, HS, CHAPTERS, REFINE, COUNTRIES, DESTINATIONS,
  }
}
