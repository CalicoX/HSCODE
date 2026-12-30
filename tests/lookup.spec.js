import { test, expect } from "@playwright/test"

test.beforeEach(async ({page}) => {
  await page.route("https://static.17track.net/**", route => route.abort())
  page.on("pageerror", error => { throw error })
})

async function search(page, query) {
  await page.fill("#query", query)
  await expect(page.locator("#submit-btn")).toBeEnabled()
  await page.press("#query", "Control+Enter")
  await expect(page.locator("#submit-btn")).toBeEnabled()
  await expect(page.locator("#results")).toBeVisible()
}

test("search, refine, reveal details, copy and reset on the next query", async ({page}) => {
  await page.goto("/")
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", {
    value: { writeText: async text => { window.copiedCode = text } }
  }))
  await page.click("#submit-btn")
  await expect(page.locator("#query-error")).toBeVisible()
  await page.click('[data-example="Cotton T-shirt"]')
  await expect(page.locator("#query")).toHaveValue("Cotton T-shirt")
  await page.click("#submit-btn")
  await page.click(".hs-single-details summary")
  await expect(page.locator(".hs-cand")).toHaveCount(2)
  await page.click('[data-refine="knitted"]')
  await expect(page.locator(".hs-cand")).toHaveCount(1)
  await page.click('[data-toggle="610910"]')
  await expect(page.locator(".hs-detail")).toBeVisible()
  await page.click('[data-copy="610910"]')
  await expect(page.locator("#toast")).toContainText("copied")
  expect(await page.evaluate(() => window.copiedCode)).toBe("610910")
  await page.locator("[data-local-toggle]").first().click()
  await expect(page.locator(".hs-local-detail")).toBeVisible()
  await search(page, "ceramic mug")
  await expect(page.locator(".hs-refine-feedback")).toHaveCount(0)
  await search(page, "zzzznotaproduct")
  await expect(page.locator("td.hs-row-status")).toHaveText("Unmatched")
  await page.click(".hs-single-details summary")
  await expect(page.locator(".hs-empty")).toBeVisible()
  await page.click("#edit-search")
  await expect(page.locator("#query")).toBeFocused()
})

test("classification cards use a tinted background without a frame and suggestions need confirmation", async ({page}) => {
  await page.goto("/")
  await search(page,"020220")
  await page.click(".hs-single-details summary")
  const card = page.locator(".hs-cand.is-primary")
  await expect(card).toHaveCSS("background-color","rgb(238, 242, 251)")
  await expect(card).toHaveCSS("border-top-width","0px")
  await expect(card).toHaveCSS("box-shadow","none")
  await expect(card.locator(".hs-path")).toHaveCSS("border-top-width","0px")
  await expect(card.locator(".hs-path-row")).toHaveCount(3)

  await search(page,"wool")
  await page.click(".hs-single-details summary")
  await expect(page.locator(".hs-cand [data-copy], .hs-cand.is-primary, #destination")).toHaveCount(0)
  await page.getByRole("button",{name:"Use HS code 510121"}).click()
  await expect(page.locator("td.hs-row-status")).toHaveText("Matched")
  await expect(page.locator("td.hs-row-description")).toContainText("Degreased")
  await expect(page.locator("#results-meta")).toHaveText("1 of 1 matched")
  await expect(page.locator(".hs-cand [data-copy='510121']")).toBeVisible()
})

test("change lookup, keep the draft and show HTS lines", async ({page}) => {
  await page.goto("/")
  await page.fill("#query", "010121")
  await page.click(".classification-trigger")
  await page.getByRole("menuitem", {name:/Import/}).click()
  await expect(page).toHaveURL(/hts\.html/)
  await expect(page.locator("#query")).toHaveValue("010121")
  await page.click("#submit-btn")
  await page.click(".hs-single-details summary")
  await expect(page.locator(".hs-tariff tr")).toHaveCount(2)
  await expect(page.locator(".hs-tariff")).toContainText("0101210010")
  await page.click(".classification-trigger")
  await page.getByRole("menuitem", {name:/Export/}).click()
  await expect(page.locator(".classification-trigger")).toContainText("Export")
  await expect(page.locator("#query")).toHaveValue("010121")
  await page.click("#submit-btn")
  await expect(page).toHaveURL(/schedule-b\.html/)
  await expect(page.locator("td.hs-row-tariff")).toHaveText("0101210000")
  await expect(page.locator("#results-meta > span")).toHaveText([/HS\s*1 of 1 matched/, /Schedule B\s*1 ready/])
  await expect(page.locator("#results")).not.toContainText("0101210010")
  await expect(page.locator("#results-meta")).not.toContainText("HTSUS")
  await search(page, "cotton T-shirt")
  await expect(page.locator("#results .hs-local")).toHaveCount(0)
  await page.click(".hs-single-details summary")
  await expect(page.locator(".hs-tariff")).toHaveAccessibleName("Schedule B lines")
  await expect(page.locator("#results")).not.toContainText("General duty")
  await page.click(".classification-trigger")
  await page.getByRole("menuitem", {name:/International/}).click()
  await expect(page.locator(".classification-trigger")).toContainText("U.S. classification")
})

test("chapter drill-down, reset, keyboard and resize", async ({page}) => {
  await page.goto("/")
  await page.click("#chapter-controls button")
  await expect(page.locator(".chapter-card")).toHaveCount(22)
  await page.click('[data-chapter="1-5"]')
  await page.click('[data-chapter-num="01"]')
  await page.click('[data-heading-num="0101"]')
  await page.click('[data-tree-code="010121"]')
  await expect(page.locator(".cp-answer")).toContainText("010121")
  await page.setViewportSize({width: 390, height: 844})
  await expect(page.locator(".cp-answer")).toBeVisible()
  await page.click("[data-chapter-reset]")
  await expect(page.locator("[data-chapter-num]").first()).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.locator(".tree-menu")).toHaveCount(0)
  await page.keyboard.press("Escape")
  await expect(page.locator(".chapter-panel")).toHaveCount(0)
  await search(page,"0101")
  await page.click(".hs-single-details summary")
  await page.click("[data-tree-open]")
  await page.click('[data-pick="010121"]')
  await expect(page.locator("td.hs-row-code")).toHaveText("010121")
})

for (const path of ["/", "/hts.html", "/schedule-b.html", "/tools.html"]) {
  test(path + " responsive layout, FAQ and navigation", async ({page}) => {
    await page.goto(path)
    await page.waitForSelector('[data-slot="accordion"]')
    for (const width of [320, 375, 390, 640, 768, 900, 1024, 1280, 1440]) {
      await page.setViewportSize({width, height: 880})
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth),
        { message: "width " + width }).toBe(width)
      if (path !== "/tools.html") {
        await expect(page.locator(".banner-ad img")).toBeVisible()
        await expect(page.locator(".hero-ad")).toBeVisible({ visible: width >= 1024 })
      }
    }
    const triggers = page.locator('[data-slot="accordion-trigger"]')
    await triggers.first().click()
    await expect(page.locator(".faq .ans").first()).toBeVisible()
    await triggers.nth(1).click()
    await expect(page.locator('.faq [aria-expanded="true"]')).toHaveCount(1)
    if (path === "/tools.html") {
      await expect(page.locator(".tl-grid [data-slot=card]")).toHaveCount(9)
      const clearance = page.locator('.tl-grid [href$="/tools/customs-clearance-tracker"]')
      await expect(clearance.locator(".tl-name")).toHaveText("Customs Clearance Guide")
      await expect(clearance.locator(".tl-desc")).toContainText("document checklist")
    } else {
      await page.click("#chapters a")
      await expect(page).toHaveURL(/#how-to-use$/)
      await expect(page.locator("#how-to-use .hs-step")).toHaveCount(3)
      await expect(page.locator("#solutions a[data-slot=card]")).toHaveCount(3)
      await expect(page.getByRole("link", {name:"Tracking API",exact:true})).toHaveAttribute("href","https://www.17track.net/en/api")
      await page.click("#guide-lookup")
      await expect(page.locator("#query")).toBeFocused()
    }
  })
}

test("header actions keep equal gutters and separate click targets at navigation breakpoints", async ({page}) => {
  for (const path of ["/", "/hts.html", "/schedule-b.html", "/tools.html"]) {
    await page.goto(path)
    await page.evaluate(() => document.fonts.ready)
    for (const width of [320,329,330,359,360,1279,1280,1289,1290,1319,1320,1440]) {
      await page.setViewportSize({width, height:800})
      const {left, right, gap, hit} = await page.evaluate(async () => {
        // Measure after the new viewport's media queries have been painted.
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        const rect = selector => document.querySelector(selector).getBoundingClientRect()
        const nav = rect(".nav-drop summary")
        const promo = rect(".head-actions .bfcm")
        return {
          left: rect(".site-head .brand").left,
          right: innerWidth - rect(".head-actions").right,
          gap: promo.left - nav.right,
          hit: document.elementFromPoint(nav.right - 2, nav.y + nav.height / 2)?.closest(".nav-drop summary") != null,
        }
      })
      expect(left, path + " at " + width).toBeCloseTo(right, 0)
      if (width >= 1280) {
        expect(gap, path + " at " + width).toBeGreaterThanOrEqual(8)
        expect(hit, path + " at " + width).toBe(true)
      }
    }
  }
})

test("opening a scrolled classification trigger never selects the item under the pointer", async ({page}) => {
  await page.setViewportSize({width:959, height:634})
  const trigger = page.locator(".classification-trigger")
  const menu = page.getByRole("menu")
  const draft = "010121\n610910"
  for (const [path, top] of [["/",150], ["/hts.html",100], ["/hts.html",162], ["/hts.html",205], ["/schedule-b.html",150]]) {
    await page.goto(path)
    await page.fill("#query", draft)
    await page.evaluate(() => document.fonts.ready)
    await scrollToOffset(trigger, top)
    const url = page.url()
    const bounds = await trigger.boundingBox()
    await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
    await page.mouse.down()
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await page.mouse.up()
    await expect(menu).toBeInViewport({ratio:1})
    await expect(menu).toHaveAttribute("data-side", "top")
    await expect(page).toHaveURL(url)
    await expect(page.locator("#query")).toHaveValue(draft)
    await trigger.click()
    await expect(menu).toHaveCount(0)
  }
  for (const key of ["Enter", "Space", "ArrowDown"]) {
    await trigger.press(key)
    await expect(menu).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(menu).toHaveCount(0)
    await expect(trigger).toBeFocused()
  }
})

test("the classification menu opens above the controls inside the editor", async ({page}) => {
  for (const path of ["/", "/hts.html", "/schedule-b.html"]) {
    await page.goto(path)
    for (const width of [320, 390, 420, 768, 1280]) {
      await page.setViewportSize({width, height: 820})
      const trigger = page.locator(".classification-trigger")
      await trigger.click()
      const menu = page.getByRole("menu")
      await expect(menu).toHaveAttribute("data-side", "top")
      await expect(menu).toBeInViewport({ ratio: 1 })
      const [popup, toggle, submit, field, input] = await Promise.all(
        [menu, trigger, page.locator("#submit-btn"), page.locator(".hs-input-wrap"), page.locator("#query")].map(node => node.boundingBox()))
      expect(popup.width).toBe(216)
      expect(popup.x).toBeCloseTo(toggle.x)
      expect(Math.abs(toggle.y - popup.y - popup.height - 6)).toBeLessThan(1)
      for (const option of await menu.getByRole("menuitem").all()) {
        const {height} = await option.boundingBox()
        expect(height).toBeGreaterThanOrEqual(44)
        expect(height).toBeLessThanOrEqual(51)
      }
      expect(toggle.x).toBeGreaterThan(field.x)
      expect(toggle.x + toggle.width).toBeLessThan(submit.x)
      expect(submit.x + submit.width).toBeLessThan(field.x + field.width)
      expect(input.y + input.height).toBeLessThanOrEqual(submit.y + 1)
      await page.keyboard.press("Escape")
      await expect(menu).toHaveCount(0)
    }
  }
})

test("examples stay at the top of the editor and fill the input without submitting", async ({page}) => {
  for (const path of ["/", "/hts.html", "/schedule-b.html"]) {
    await page.goto(path)
    const field = page.locator("#query")
    const examples = page.locator(".hs-input-wrap").getByRole("group", { name: "Try an example:" })
    const choices = examples.getByRole("button")
    await expect(choices).toHaveCount(3)
    for (const width of [320, 390, 668, 1440]) {
      await page.setViewportSize({width, height: 840})
      await field.fill("A long product description with details of fabric and construction. ".repeat(12))
      const [entry, row, actions] = await Promise.all(
        [field, examples, page.locator(".hs-action")].map(el => el.boundingBox()))
      expect(row.y + row.height).toBeLessThanOrEqual(entry.y)
      expect(entry.y + entry.height).toBeLessThanOrEqual(actions.y)
      for (const choice of await choices.all()) {
        await choice.click()
        await expect(field).toHaveValue(await choice.innerText())
        await expect(field).toBeFocused()
      }
    }
    await expect(page.locator("#results")).toHaveCount(0)
  }
})

test("Clear all resets the draft, row numbers and validation, then returns focus to the input", async ({page}) => {
  for (const [path, width] of [["/", 320], ["/hts.html", 959], ["/schedule-b.html", 1280]]) {
    await page.setViewportSize({width, height: 840})
    await page.goto(path)
    const input = page.locator("#query")
    const clear = page.getByRole("button", {name: "Clear all", exact: true})
    await expect(input).toHaveValue("")
    await expect(clear).toHaveCount(0)
    await page.locator("[data-example]").first().click()
    await expect(clear).toBeVisible()
    await input.fill(Array(51).fill("010121").join("\n"))
    await expect(page.locator("#query-error")).toBeVisible()
    await expect(page.locator("#query-count")).toHaveText("51 / 50")
    const button = await clear.boundingBox()
    const counter = await page.locator("#query-count").boundingBox()
    expect(button.x + button.width).toBeLessThan(counter.x)
    expect(button.y + button.height / 2).toBeCloseTo(counter.y + counter.height / 2, 0)
    await clear.click()
    await expect(input).toHaveValue("")
    await expect(input).toBeFocused()
    await expect(input).toHaveJSProperty("scrollTop", 0)
    await expect(page.locator("#query-count")).toHaveText("0 / 50")
    await expect(page.locator(".hs-line-number")).toHaveText(["1"])
    await expect(page.locator("#query-error")).toBeHidden()
    await expect(clear).toHaveCount(0)
    await input.fill("610910")
    await clear.press("Enter")
    await expect(input).toHaveValue("")
    await expect(input).toBeFocused()
    await expect(page.locator("#results")).toHaveCount(0)
  }
})

test("focused fields show one border without an outer ring, including validation errors", async ({page}) => {
  for (const path of ["/", "/hts.html", "/schedule-b.html"]) {
    await page.goto(path)
    const input = page.getByRole("textbox")
    const editor = page.locator(".hs-input-wrap")
    await input.focus()
    await expect(editor).toHaveCSS("border-color", "rgb(0, 58, 155)")
    await expect(editor).toHaveCSS("border-width", "1px")
    await expect(editor).toHaveCSS("box-shadow", "none")
    await expect(input).toHaveCSS("box-shadow", "none")
    await expect(input).toHaveCSS("outline-style", "none")
    await input.press("Meta+Enter")
    await expect(input).toBeFocused()
    await expect(editor).toHaveCSS("border-color", "rgb(217, 45, 32)")
    await expect(editor).toHaveCSS("box-shadow", "none")
    await input.fill("010121")
    await expect(editor).toHaveCSS("border-color", "rgb(0, 58, 155)")
  }
})

async function waitForEditorLayout(page) {
  // Even reduced-motion transitions can span a frame at the mobile breakpoint.
  await page.locator(".hs-hero").evaluate(hero => Promise.all(
    hero.getAnimations({subtree: true}).filter(a => a instanceof CSSTransition).map(a => a.finished)
  ))
}

test("one editor surface aligns with the heading and rounded controls without an outer card", async ({page}) => {
  for (const path of ["/", "/hts.html", "/schedule-b.html"]) {
    await page.goto(path)
    const editor = page.locator(".hs-input-wrap")
    const breadcrumb = page.getByRole("navigation", {name:"Breadcrumb"})
    const heading = page.locator("#page-title")
    await expect(breadcrumb.getByRole("link", {name:"Home"})).toHaveAttribute("href", "https://www.17track.net/en")
    await expect(breadcrumb.getByRole("link", {name:"Tools"})).toHaveAttribute("href", "tools.html")
    await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText(await heading.textContent())
    for (const width of [320, 390, 668, 767, 768, 959, 1023, 1024, 1440]) {
      await page.setViewportSize({width, height: 840})
      await page.locator("#query").focus()
      await waitForEditorLayout(page)
      const [form, field, direction, submit] = await Promise.all(
        [page.locator(".hs-tool"), editor, page.locator(".classification-trigger"), page.locator("#submit-btn")]
          .map(el => el.boundingBox()))
      const buttonRadius = 6
      const radius = buttonRadius + 6 + 1
      await expect(editor).toHaveCSS("border-radius", radius + "px")
      await expect(page.locator('#lookup-root [data-slot="card"]')).toHaveCount(0)
      await expect(page.locator("#search-form")).toHaveCSS("background-color", "rgba(0, 0, 0, 0)")
      expect(field).toEqual(form)
      const first = await breadcrumb.getByRole("link").first().boundingBox()
      const current = await breadcrumb.locator('[aria-current="page"]').boundingBox()
      const title = await heading.boundingBox()
      expect(first.y).toBeCloseTo(current.y)
      expect(current.y + current.height).toBeLessThan(title.y)
      if (width < 1024) {
        await expect(heading).toHaveCSS("text-align", "center")
        expect((first.x + current.x + current.width) / 2).toBeCloseTo(width / 2, 1)
        for (const box of [field, title, await page.locator(".banner-ad").boundingBox()]) {
          expect(box.x + box.width / 2).toBeCloseTo(width / 2)
        }
      } else {
        expect(first.x).toBeCloseTo(title.x)
        expect(field.x).toBeCloseTo(title.x)
      }
      expect(field.x + radius).toBeCloseTo(direction.x + buttonRadius)
      expect(field.x + field.width - radius).toBeCloseTo(submit.x + submit.width - buttonRadius)
      for (const button of [direction, submit]) {
        expect(field.y + field.height - radius).toBeCloseTo(button.y + button.height - buttonRadius)
      }
      const examples = await page.locator(".hs-examples").boundingBox()
      const firstNumber = await page.locator(".hs-line-number").first().boundingBox()
      expect(examples.x).toBeCloseTo(firstNumber.x)
    }
  }
})

test("editor gutters, control heights and ghost hover are consistent", async ({page}) => {
  await page.emulateMedia({reducedMotion: "no-preference"})
  await page.setViewportSize({width: 668, height: 631})
  await page.goto("/")
  const trigger = page.locator(".classification-trigger")
  const transparent = "rgba(0, 0, 0, 0)"
  for (const control of await page.locator(".hs-action button").all()) {
    await expect(control).toHaveAttribute("data-size", "default")
    await expect(control).toHaveCSS("border-radius", "6px")
  }
  await expect(page.locator(".hs-examples button").first()).toHaveCSS("border-radius", "6px")
  await expect(trigger).toHaveAttribute("data-variant", "ghost")
  await expect(trigger).toHaveCSS("background-color", transparent)
  await expect(trigger).toHaveCSS("border-top-width", "0px")
  await trigger.hover()
  await expect(trigger).not.toHaveCSS("background-color", transparent)
  await trigger.click()
  await page.mouse.move(0, 0)
  await expect(page.getByRole("menu")).toBeVisible()
  await expect(trigger).toHaveCSS("background-color", transparent)
  await page.keyboard.press("Escape")
  await expect(trigger).toBeFocused()
  // Rotation changes the SVG's bounding box until the closing transition settles.
  await expect(trigger.locator("svg").last()).toHaveCSS("transform", "none")
  await expect(trigger).toHaveCSS("background-color", transparent)
  await trigger.evaluate(el => el.scrollIntoView({block:"center", behavior:"instant"}))
  expect(await page.locator(".hs-hero").evaluate(el => el.scrollTop)).toBe(0)

  for (const width of [320, 350, 390, 420, 480, 668, 768, 1024, 1440]) {
    await page.setViewportSize({width, height: 840})
    const [examples, field, left, upload, right] = await Promise.all(
      [".hs-examples", ".hs-input-wrap", ".classification-trigger", ".upload-trigger", "#submit-btn"].map(sel => page.locator(sel).boundingBox()))
    expect([left.height, upload.height, right.height]).toEqual([40, 40, 40])
    expect([left.y, right.y]).toEqual([upload.y, upload.y])
    // The example row has 12px above it, the toolbar has 6px around it, plus the 1px border.
    expect(examples.y - field.y).toBeCloseTo(13)
    expect(left.x - field.x).toBeCloseTo(7)
    expect(field.x + field.width - right.x - right.width).toBeCloseTo(7)
    expect(field.y + field.height - right.y - right.height).toBeCloseTo(7)
    expect(left.x + left.width + 8).toBeLessThanOrEqual(right.x)
    const [direction, chevron, icon] = await Promise.all([
      trigger.locator("svg").first().boundingBox(),
      trigger.locator("svg").last().boundingBox(),
      page.locator("#submit-btn svg").boundingBox(),
    ])
    for (const [button, glyph] of [[left, direction], [right, icon]]) {
      expect(glyph.y - button.y).toBeCloseTo(12)
      expect(button.y + button.height - glyph.y - glyph.height).toBeCloseTo(12)
    }
    expect(direction.x - left.x).toBeCloseTo(12)
    expect(left.x + left.width - chevron.x - chevron.width).toBeCloseTo(12)
    if (width < 420) {
      expect(right.width).toEqual(upload.width)
      expect(icon.x + icon.width / 2).toBeCloseTo(right.x + right.width / 2)
    } else {
      const label = await page.locator("#submit-btn span").boundingBox()
      expect(icon.x - right.x).toBeCloseTo(12)
      expect(label.x - icon.x - icon.width).toBeCloseTo(6)
      expect(right.x + right.width - label.x - label.width).toBeCloseTo(12)
    }
    await expect(trigger.locator("svg").first()).toBeVisible()
    await expect(trigger).toHaveCSS("gap", "6px")
    const gutter = await page.locator(".hs-line-number").first().boundingBox()
    expect(gutter.x).toBeCloseTo(direction.x)
  }
})

test("Enter creates a new line and mixed searches resolve one status per input", async ({page}) => {
  await page.goto("/")
  const input = page.locator("#query")
  await input.fill("610910")
  await input.press("Enter")
  await input.pressSequentially("010121")
  await expect(input).toHaveValue("610910\n010121")
  await expect(page.locator("#results")).toHaveCount(0)
  await expect(page.locator("#query-count")).toHaveText("2 / 50")
  await search(page, " 610910 \r\n\n010121\r\nCotton T-shirt\n0102\n000000\n6109101\nzzzznotaproduct\n0102\n")
  const rows = page.locator(".hs-match-row")
  await expect(rows).toHaveCount(8)
  await expect(page.locator("td.hs-row-status")).toHaveText([
    "Matched", "Matched", "Matched", "Incomplete", "Unmatched", "Unmatched", "Unmatched", "Incomplete"
  ])
  await expect(page.locator("td.hs-row-code")).toHaveText([
    "610910", "010121", "610910", "Choose code", "—", "—", "—", "Choose code",
  ])
  await expect(page.locator("#results-meta")).toContainText("3 of 8 matched")
  await rows.nth(2).getByRole("button", {name:/Choose HS code/}).click()
  await page.getByRole("menuitem", {name:/620520/}).click()
  await expect(rows.nth(2).locator(".hs-row-description")).toContainText("shirts")
  await rows.nth(3).getByRole("button", {name:/Choose HS code/}).click()
  await expect(page.getByRole("menuitem")).toHaveCount(5)
  await page.getByRole("menuitem", {name:/010221/}).click()
  await expect(rows.nth(3).locator(".hs-row-status")).toHaveText("Matched")
  await expect(rows.nth(7).locator(".hs-row-status")).toHaveText("Incomplete")
  await expect(page.locator("#results-meta")).toContainText("4 of 8 matched")
  await expect(rows.first().locator(".hs-row-code")).toHaveText("610910")
  await page.click("#edit-search")
  await expect(input).toBeFocused()
  await expect(input).toHaveValue(/010121\r?\nCotton T-shirt/)
})

test("reject 51 without truncating, then allow two consecutive batches of 50", async ({page}) => {
  await page.goto("/")
  const input = page.locator("#query")
  const makeBatch = (code, length) => Array(length).fill(code).join("\n")
  const over = makeBatch("010121", 51)
  await input.fill(over)
  await expect(page.locator("#query-count")).toHaveText("51 / 50")
  await expect(page.locator("#query-error")).toContainText("51 items")
  await expect(page.locator("#submit-btn")).toBeDisabled()
  await input.press("Control+Enter")
  await expect(input).toHaveValue(over)
  await expect(page.locator("#results")).toHaveCount(0)
  for (const code of ["010121", "610910"]) {
    await search(page, makeBatch(code,50) + "\n  \n")
    await expect(page.locator("#query-error")).toBeHidden()
    await expect(page.locator("#query-count")).toHaveText("50 / 50")
    await expect(page.locator("#results-meta")).toContainText("50 of 50 matched")
    await expect(page.locator("td.hs-row-code")).toHaveText(Array(50).fill(code))
    await page.click("#edit-search")
  }
})

test("mobile multiline draft survives switching pages and HTS choices are independent", async ({page}) => {
  await page.setViewportSize({width:320,height:740})
  await page.goto("/")
  const input = page.locator("#query")
  await input.fill("010121")
  await input.press("Enter")
  await input.pressSequentially("0101210020")
  await input.press("Enter")
  await page.click('[data-example="610910"]')
  const text = "010121\n0101210020\n610910"
  await expect(input).toHaveValue(text)
  await page.click(".classification-trigger")
  await page.getByRole("menuitem", {name:/Import/}).click()
  await expect(input).toHaveValue(text)
  await expect(page.locator("#query-count")).toHaveText("3 / 50")
  await page.click("#submit-btn")
  await expect(page.locator("td.hs-row-tariff")).toHaveText(["Choose code", "0101210020", "Choose code"])
  await page.getByRole("button", {name:/Choose HTS code for row 1/}).click()
  await page.getByRole("menuitem", {name:/0101210010/}).click()
  await expect(page.locator("td.hs-row-tariff")).toHaveText(["0101210010", "0101210020", "Choose code"])
  await expect(page.locator(".hs-matches")).not.toContainText("XX")
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})

test("desktop heading and editor stay anchored when a validation message appears", async ({page}) => {
  for (const path of ["/", "/hts.html", "/schedule-b.html"]) {
    await page.goto(path)
    const positions = () => page.locator(".hs-hero").evaluate(hero => {
      const top = selector => hero.querySelector(selector).getBoundingClientRect().top - hero.getBoundingClientRect().top
      return { title: top("h1"), ad: top(".hero-ad"), editor: top(".hs-input-wrap") }
    })
    for (const width of [1024, 1248, 1440]) {
      await page.setViewportSize({width, height: 840})
      await page.fill("#query", "610910")
      await waitForEditorLayout(page)
      const initial = await positions()
      expect(initial.title - initial.ad).toBeCloseTo(64)
      await page.fill("#query", Array(51).fill("610910").join("\n"))
      await expect(page.locator("#query-error")).toBeVisible()
      expect(await positions()).toEqual(initial)
    }
  }
})

test("only the text scrolls when a batch fills the editor", async ({page}) => {
  for (const path of ["/", "/hts.html", "/schedule-b.html"]) {
    await page.goto(path)
    const input = page.locator("#query")
    const layout = () => page.locator(".hs-input-wrap").evaluate(editor => {
      const box = editor.getBoundingClientRect()
      const offset = selector => editor.querySelector(selector).getBoundingClientRect().y - box.y
      return {
        height: box.height, examples: offset(".hs-examples"), counter: offset("#query-count"),
        text: offset("#query"), actions: offset(".hs-action"),
      }
    })
    for (const width of [320, 390, 767, 768, 1440]) {
      await page.setViewportSize({width, height: 840})
      await input.fill("")
      await waitForEditorLayout(page)
      const height = width < 768 ? 96 : 128
      await expect(input).toHaveCSS("line-height", "32px")
      await expect(input).toHaveCSS("height", height + "px")
      await expect(input).toHaveCSS("resize", "none")
      await expect(input).toHaveCSS("overflow-y", "auto")
      const empty = await layout()
      await input.fill(Array(50).fill("010121").join("\n"))
      await expect(page.locator("#query-count")).toHaveText("50 / 50")
      expect(await layout()).toEqual(empty)
      const scroll = await input.evaluate(el => {
        el.scrollTop = el.scrollHeight
        return { top: el.scrollTop, height: el.clientHeight, total: el.scrollHeight }
      })
      expect(scroll.height).toBe(height)
      expect(scroll.top).toBeGreaterThan(0)
      expect(scroll.top + scroll.height).toBe(scroll.total)
      expect(await layout()).toEqual(empty)
    }
  }
})

test("only the hovered logical row shows a delete control, including after scrolling", async ({page}) => {
  await page.goto("/")
  const input = page.locator("#query")
  await input.fill(["010121", "Cotton T-shirt", "610910", "Coffee", "Laptop", "Apples"].join("\n"))
  await input.evaluate(el => { el.scrollTop = 0 })
  const visible = () => page.locator(".hs-remove-line").evaluateAll(buttons =>
    buttons.flatMap((button, i) => getComputedStyle(button).opacity === "1" ? [i + 1] : []))
  await page.locator("#page-title").hover()
  await expect.poll(visible).toEqual([])
  await input.hover({position:{x:80,y:48}})
  await expect.poll(visible).toEqual([2])
  await input.hover({position:{x:12,y:80}})
  await expect.poll(visible).toEqual([3])
  await input.evaluate(el => { el.scrollTop = 64 })
  await expect.poll(visible).toEqual([5])
  await page.locator(".classification-trigger").hover()
  await expect.poll(visible).toEqual([])
  await input.fill("Cotton T-shirt, knitted ".repeat(10) + "\n010121")
  await input.evaluate(el => { el.scrollTop = 0 })
  await input.hover({position:{x:80,y:48}})
  await expect.poll(visible).toEqual([1])
  await input.fill("Cotton T-shirt ".repeat(100) + "\n610910")
  await input.evaluate(el => { el.scrollTop = 72 })
  const first = page.getByRole("button", {name:"Delete line 1",exact:true})
  await expect.poll(visible).toEqual([1])
  await expect(first).toBeInViewport({ratio:1})
  expect((await first.boundingBox()).y).toBeCloseTo((await input.boundingBox()).y)
})

test.describe("touch editor", () => {
  test.use({hasTouch:true, viewport:{width:390, height:840}})
  test("a tap opens the scrolled menu and only an explicit choice switches lookup", async ({page}) => {
    await page.goto("/hts.html")
    await page.fill("#query", "010121\n610910")
    const trigger = page.locator(".classification-trigger")
    for (const top of [105,205]) {
      await scrollToOffset(trigger, top)
      await trigger.tap()
      await expect(page.getByRole("menu")).toBeInViewport({ratio:1})
      await expect(page).toHaveURL(/hts\.html/)
      if (top === 105) {
        await trigger.tap()
        await expect(page.getByRole("menu")).toHaveCount(0)
      }
    }
    await page.getByRole("menuitem", {name:/Export/}).tap()
    await expect(page).toHaveURL(/schedule-b\.html/)
    await expect(page.locator("#query")).toHaveValue("010121\n610910")
  })

  test("the caret row exposes the delete control without hover", async ({page}) => {
    await page.goto("/")
    const input = page.locator("#query")
    await input.fill("010121\n610910")
    await input.tap({position:{x:55,y:12}})
    const buttons = page.locator(".hs-remove-line")
    await expect(buttons.first()).toHaveCSS("opacity","1")
    await expect(buttons.last()).toHaveCSS("opacity","0")
    await buttons.first().tap()
    await expect(input).toHaveValue("610910")
  })

  test("buttons share the same height and corners", async ({page}) => {
    await page.goto("/")
    const buttons = page.locator(".hs-action button")
    await expect(buttons).toHaveCount(3)
    for (const button of await buttons.all()) {
      await expect(button).toHaveCSS("height", "40px")
      await expect(button).toHaveCSS("border-radius", "6px")
    }
    await expect(page.locator("#submit-btn")).toHaveCSS("width", "40px")
    await expect(page.locator(".hs-input-wrap")).toHaveCSS("border-radius", "13px")
  })
})

test("dropdown borders are concentric with the highlighted options", async ({page}) => {
  await page.goto("/")
  await search(page,"0102")
  for (const trigger of [
    page.getByRole("button", {name:"Import a list"}),
    page.locator(".classification-trigger"),
    page.getByRole("button", {name:"Choose HS code for row 1"}),
  ]) {
    await trigger.click()
    const menu = page.getByRole("menu")
    const item = menu.getByRole("menuitem").first()
    await item.hover()
    await expect(item).toHaveAttribute("data-highlighted","")
    const [inner, outer] = await Promise.all([item.boundingBox(), menu.boundingBox()])
    const corner = async el => el.evaluate(node => parseFloat(getComputedStyle(node).borderTopLeftRadius))
    const delta = await corner(menu) - await corner(item)
    expect(delta).toBeGreaterThan(0)
    expect(outer.x + delta).toBeCloseTo(inner.x)
    expect(outer.y + delta).toBeCloseTo(inner.y)
    await page.keyboard.press("Escape")
  }
})

test("medium upload button opens a compact menu aligned like the classification menu", async ({page}) => {
  await page.goto("/")
  for (const width of [1280, 959, 320]) {
    await page.setViewportSize({width, height:800})
    const upload = page.getByRole("button", { name:"Import a list" })
    const direction = page.locator(".classification-trigger")
    await expect(upload).toHaveAttribute("data-size","default")
    await expect(upload).toHaveCSS("height","40px")
    await expect(upload).toHaveCSS("width","40px")
    await expect(upload.locator("svg")).toBeVisible()
    await expect(upload).toHaveText("")
    // A viewport change can scroll the page between separate measurements.
    const positions = await page.locator(".hs-action button").evaluateAll(buttons =>
      buttons.map(button => {
        const {top, bottom} = button.getBoundingClientRect()
        return [top, bottom]
      }))
    expect(positions).toHaveLength(3)
    expect(positions[0]).toEqual(positions[1])
    expect(positions[2]).toEqual(positions[1])
    const menu = page.getByRole("menu")
    const items = page.getByRole("menuitem")
    const style = async () => menu.evaluate(el => {
      const list = getComputedStyle(el)
      const item = getComputedStyle(el.querySelector('[role="menuitem"]'))
      return [list.padding, list.borderRadius, item.borderRadius, item.gap, item.padding]
    })
    await direction.click()
    const reference = await style()
    expect(reference).toEqual(["4px", "11px", "6px", "8px", "7px 8px"])
    await page.keyboard.press("Escape")
    await upload.click()
    await expect(items).toHaveCount(3)
    await expect(menu).toHaveAttribute("data-side","top")
    expect(await style()).toEqual(reference)
    const popup = await menu.boundingBox()
    expect(popup.width).toBe(196)
    expect(popup.height).toBeGreaterThan(120)
    expect(popup.height).toBeLessThan(132)
    const note = items.first().locator("small")
    expect(await note.evaluate(el => el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight))).toBeCloseTo(1,1)
    await items.nth(1).hover()
    const offsets = await items.evaluateAll(nodes => nodes.map(item => {
      const text = document.createRange()
      text.selectNodeContents(item.querySelector("span")?.firstChild || item.lastChild)
      return [item.querySelector("svg").getBoundingClientRect().left, text.getBoundingClientRect().left]
    }))
    expect(offsets[1]).toEqual(offsets[0])
    expect(offsets[2]).toEqual(offsets[0])
    await page.keyboard.press("Escape")
  }
})

test("delete one numbered line without losing duplicates, blank lines or focus", async ({ page }) => {
  await page.goto("/")
  const input = page.locator("#query")
  const remove = n => page.getByRole("button", { name: "Delete line " + n, exact: true })
  await expect(remove(1)).toHaveCount(0)
  await input.fill("010121\n610910\n\n010121")
  await expect(page.locator(".hs-line-number")).toHaveText(["1","2","3","4"])
  await waitForEditorLayout(page)
  const colors = await page.locator(".hs-editor-row").evaluateAll(rows => rows.map(row => getComputedStyle(row).backgroundColor))
  expect(colors[0]).toBe("rgba(0, 0, 0, 0)")
  expect(colors[0]).not.toBe(colors[1])
  expect(colors[0]).toBe(colors[2])
  expect(colors[1]).toBe(colors[3])
  await input.hover({position:{x:80,y:48}})
  await remove(2).hover()
  const secondRow = page.locator(".hs-editor-row").nth(1)
  const stripe = await secondRow.boundingBox()
  expect(stripe.height).toBe(32)
  for (const item of [secondRow.locator(".hs-line-number"), remove(2)]) {
    const box = await item.boundingBox()
    expect(box.y + box.height / 2).toBeCloseTo(stripe.y + stripe.height / 2)
  }
  await expect(remove(2)).toHaveCSS("width", "24px")
  await expect(remove(2)).toHaveCSS("height", "24px")
  await expect(remove(2).locator("svg")).toHaveCSS("width", "12px")
  expect(await remove(2).evaluate(el => getComputedStyle(el, "::before").width)).toBe("18px")
  await remove(2).click({ position: { x: 2, y: 12 } })
  await expect(input).toHaveValue("010121\n\n010121")
  await expect(input).toBeFocused()
  await expect(page.locator("#query-count")).toHaveText("2 / 50")
  await expect(page.locator(".hs-line-number")).toHaveText(["1","2","3"])
  await remove(2).click()
  await expect(input).toHaveValue("010121\n010121")
  await page.locator("#page-title").hover()
  await input.press("Tab")
  await expect(remove(2)).toBeFocused()
  await expect(remove(2)).toHaveCSS("opacity", "1")
  await page.keyboard.press("Enter")
  await expect(input).toHaveValue("010121")
  await input.hover({position:{x:80,y:12}})
  await remove(1).click()
  await expect(input).toHaveValue("")
  await expect(remove(1)).toHaveCount(0)
  await expect(page.locator("#results")).toHaveCount(0)
})

test("wrapped lines, scroll and row actions stay aligned through a long paste", async ({ page }) => {
  for (const [path, width] of [["/",1440], ["/hts.html",390], ["/",320]]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto(path)
    const input = page.locator("#query")
    const layer = page.locator(".hs-editor-rows")
    const lines = Array.from({length:51},(_,i) => i % 3 ? "010121" : "Cotton T-shirt, knitted and printed ".repeat(6) + i)
    await input.fill(lines.join("\n"))
    await expect(page.locator("#query-error")).toBeVisible()
    const box = await page.locator(".hs-input-wrap").boundingBox()
    const stripe = await page.locator(".hs-editor-row").nth(1).boundingBox()
    expect(stripe.x).toBeCloseTo(box.x + 1)
    expect(stripe.x + stripe.width).toBeCloseTo(box.x + box.width - 1)
    await expect.poll(() => layer.evaluate(el => el.scrollHeight)).toBe(await input.evaluate(el => el.scrollHeight))
    const bottom = await input.evaluate(el => (el.scrollTop = el.scrollHeight, el.scrollTop))
    await expect.poll(() => layer.evaluate(el => el.scrollTop)).toBe(bottom)
    const last = page.getByRole("button", { name:"Delete line 51", exact:true })
    const [field, action] = await Promise.all([input.boundingBox(), last.boundingBox()])
    expect(action.y + action.height / 2).toBeCloseTo(field.y + field.height - 16)
    await input.hover({position:{x:80,y:field.height - 16}})
    await last.click()
    await expect(page.locator("#query-error")).toBeHidden()
    await expect(input).toHaveValue(lines.slice(0,50).join("\n"))
    await expect(page.locator("#query-count")).toHaveText("50 / 50")
    await expect.poll(() => layer.evaluate(el => el.scrollTop)).toBe(await input.evaluate(el => el.scrollTop))
  }
})

async function scrollToOffset(locator, top) {
  await locator.evaluate((el, y) => {
    window.scrollBy({top: el.getBoundingClientRect().top - y, behavior: "instant"})
  }, top)
}

test("chapters have a centered heading above the guide link and three collapsed rows", async ({page}) => {
  await page.goto("/")
  const cards = page.locator(".chapter-card")
  for (const [width, columns] of [[1440,4],[1224,3],[960,2],[566,1],[390,1],[1280,4]]) {
    await page.setViewportSize({width,height:820})
    await expect(cards).toHaveCount(columns * 3)
    const [heading, link] = await page.locator("#chapters .zip-section-head > *").evaluateAll(
      nodes => nodes.map(node => node.getBoundingClientRect().toJSON()))
    expect(heading.x + heading.width / 2).toBeCloseTo(width / 2, 0)
    expect(link.x + link.width / 2).toBeCloseTo(width / 2, 0)
    expect(link.y - (heading.y + heading.height)).toBeCloseTo(10, 0)
    const rows = await cards.evaluateAll(nodes => new Set(nodes.map(card => card.offsetTop)).size)
    expect(rows).toBe(3)
  }
})

test("only the expanded chapter control sticks to the bottom and releases at the list end", async ({page}) => {
  for (const [path, width, height] of [["/",1280,586], ["/hts.html",390,720]]) {
    await page.setViewportSize({width, height})
    await page.goto(path)
    const toggle = page.locator("#chapter-controls button")
    const control = page.locator("#chapter-controls")
    const grid = page.locator("#chapter-grid")
    await expect(toggle).toHaveAttribute("aria-expanded", "false")
    await expect(control).toHaveCSS("position", "static")
    await scrollToOffset(toggle, height - 96)
    await toggle.click()
    await expect(page.locator(".chapter-card")).toHaveCount(22)
    await expect(control).toHaveCSS("position", "sticky")
    for (const y of [height / 2, height / 3]) {
      await scrollToOffset(grid, y)
      await expect.poll(async () => {
        const box = await toggle.boundingBox()
        return Math.round(height - box.y - box.height)
      }).toBe(12)
      await expect(toggle).toBeInViewport({ratio:1})
    }
    await scrollToOffset(page.locator(".chapter-card").last(), 120)
    const last = await page.locator(".chapter-card").last().boundingBox()
    const button = await toggle.boundingBox()
    expect(button.y).toBeGreaterThan(last.y + last.height)
    expect(button.y + button.height).toBeLessThan(height - 60)
    await scrollToOffset(grid, height / 3)
    await toggle.click()
    await expect(toggle).toHaveAttribute("aria-expanded", "false")
    await expect(control).toHaveCSS("position", "static")
    await expect(page.locator("#chap-title")).toBeInViewport({ratio:1})
    await expect(page.locator(".chapter-card")).toHaveCount(width === 390 ? 3 : 12)
  }
})

test("guide navigation follows the current section and stops before the FAQ", async ({page}) => {
  for (const [path,width] of [["/",1280],["/hts.html",768],["/",767],["/",565],["/hts.html",390],["/schedule-b.html",320]]) {
    await page.setViewportSize({width,height:640})
    await page.goto(path)
    const bar = page.locator(".hs-guide-bar")
    const nav = page.getByRole("navigation", {name:"Lookup resources"})
    await expect(nav).toHaveAttribute("data-variant", "pill")
    await expect(bar).toHaveCSS("position","sticky")
    const desktop = width >= 768
    if (desktop) {
      await expect(bar).toHaveCSS("border-radius","999px")
      expect(await bar.evaluate(el => getComputedStyle(el).backdropFilter || getComputedStyle(el).webkitBackdropFilter)).toContain("blur(")
    } else {
      await expect(bar).toHaveCSS("width",width + "px")
      await expect(bar).toHaveCSS("background-color","rgb(255, 255, 255)")
    }
    for (const id of ["how-to-use","solutions","partners","articles","free-tools"]) {
      const target = page.locator("#" + id)
      await scrollToOffset(target, 90)
      const link = nav.locator('[href="#' + id + '"]')
      await expect(link).toHaveAttribute("aria-current","location")
      await expect(link).toBeInViewport({ratio:0.99})
      await expect(link).toHaveCSS("border-radius","999px")
      await expect(link).toHaveCSS("background-color","rgb(0, 58, 155)")
      await expect(link).toHaveCSS("color","rgb(255, 255, 255)")
      await expect(link).toHaveCSS("background-image",desktop ? /radial-gradient/ : "none")
      await expect(link).toHaveCSS("box-shadow",desktop ? /inset/ : "none")
      if (!desktop) {
        await expect.poll(() => link.evaluate(tab => {
          const list = tab.parentElement
          const item = tab.getBoundingClientRect()
          const offset = item.left + item.width / 2 - window.innerWidth / 2
          const target = Math.min(list.scrollWidth - list.clientWidth, Math.max(0, list.scrollLeft + offset))
          return Math.abs(list.scrollLeft - target)
        })).toBeLessThan(1.5)
      }
      const head = await page.locator(".site-head").boundingBox()
      const box = await bar.boundingBox()
      expect(box.x + box.width / 2).toBeCloseTo(width / 2,0)
      expect(box.y).toBeCloseTo(head.y + head.height + (desktop ? 12 : 0),0)
    }
    await scrollToOffset(page.locator(".hs-support"),0)
    await expect(bar).not.toBeInViewport()
  }
})

test("resource headings and all three lookup steps stay centered", async ({page}) => {
  for (const [path, width] of [["/",1440], ["/",1280], ["/hts.html",950], ["/schedule-b.html",768], ["/",390], ["/schedule-b.html",320]]) {
    await page.setViewportSize({width,height:820})
    await page.goto(path)
    const headings = page.locator(".resource h2")
    await expect(headings).toHaveCount(5)
    await page.evaluate(() => document.fonts.ready)
    for (const heading of await headings.all()) {
      const box = await heading.boundingBox()
      expect(box.x + box.width / 2).toBeCloseTo(width / 2, 0)
      await expect(heading).toHaveCSS("text-align","center")
    }
    const stepCenters = await page.locator(".lookup-steps li").evaluateAll(steps => steps.map(step => {
      const marker = step.querySelector("span").getBoundingClientRect()
      const title = step.querySelector("h3").getBoundingClientRect()
      return [marker.x + marker.width/2, title.x + title.width/2]
    }))
    expect(stepCenters).toHaveLength(3)
    for (const [marker, title] of stepCenters) expect(marker).toBeCloseTo(title, 0)
    expect(stepCenters[1][0]).toBeCloseTo(width / 2, 0)
    const links = page.locator(":is(.lookup-steps, .resource-grid) + .resource-link")
    await expect(links).toHaveText(["Start a lookup", "View All Articles", "All Tools"])
    for (const link of await links.all()) {
      const [offset, gap] = await link.evaluate(element => {
        const block = element.previousElementSibling.getBoundingClientRect()
        const box = element.getBoundingClientRect()
        return [box.x + box.width/2 - (block.x + block.width/2), box.y - block.bottom]
      })
      expect(offset).toBeCloseTo(0, 0)
      expect(gap).toBeCloseTo(20, 0)
    }
    const gap = width >= 768 ? Math.min(128, Math.max(112,width * .09)) : 88
    const [first, ...spacing] = await page.locator(".hs-guide-tabs .resource").evaluateAll(sections =>
      sections.map(section => {
        const previous = section.previousElementSibling
        // Measure the visible card edge, excluding the scroll area's focus padding.
        const edge = previous.querySelector(".solution-card") || previous
        return section.querySelector("h2").getBoundingClientRect().top - edge.getBoundingClientRect().bottom
      }))
    expect(first).toBeCloseTo(width >= 768 ? 80 : 64, 0)
    for (const space of spacing) expect(space).toBeCloseTo(gap, 0)
    const faqGap = await page.locator(".hs-faq").evaluate(el =>
      el.getBoundingClientRect().top - document.getElementById("free-tools").getBoundingClientRect().bottom)
    expect(faqGap).toBeCloseTo(gap, 0)
    await expect(page.locator("#free-tools .resource-grid")).toHaveCSS("margin-top", width >= 768 ? "32px" : "24px")
  }
})

test("shipping solutions show three linked cards and scroll within the mobile viewport", async ({page, browserName}) => {
  const products = [["Order Tracking","order-tracking"], ["Tracking API","api"], ["Returns","returns"]]
  for (const width of [1280,959,768,767,540,390,320]) {
    await page.setViewportSize({width,height:800})
    await page.goto("/#solutions")
    const grid = page.locator(".solution-grid")
    const cards = grid.getByRole("link")
    await expect(cards).toHaveCount(3)
    await page.evaluate(() => document.fonts.ready)
    const mobile = width < 768
    expect(await grid.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(mobile)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    const actions = await grid.locator(".solution-link").evaluateAll(links => links.map(el => el.getBoundingClientRect().top))
    expect(new Set(actions).size).toBe(1)
    await cards.first().focus()
    for (const [i,[name,path]] of products.entries()) {
      // macOS WebKit uses Option+Tab to include links in keyboard navigation.
      if (i) await page.keyboard.press(browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab")
      const card = cards.nth(i)
      await expect(card).toBeFocused()
      await expect(card).toBeInViewport({ratio:.99})
      await expect(card).toHaveAccessibleName(name)
      await expect(card).toHaveAttribute("href","https://www.17track.net/en/"+path)
      const art = card.locator("svg.solution-art")
      await expect(art).toHaveAttribute("aria-hidden","true")
      const picture = await art.boundingBox()
      const title = await card.getByRole("heading").boundingBox()
      expect(picture.y + picture.height).toBeLessThan(title.y)
      expect(picture.width / picture.height).toBeCloseTo(2)
      if (mobile) expect((await card.boundingBox()).width).toBeGreaterThanOrEqual(260)
    }
    if (mobile) {
      await grid.evaluate(el => el.scrollTo({left:0,behavior:"instant"}))
      await expect(cards.first()).toBeInViewport({ratio:.99})
    }
  }
})

test("solution illustrations animate in view and respect reduced motion", async ({page}) => {
  await page.emulateMedia({reducedMotion:"no-preference"})
  await page.setViewportSize({width:1280,height:850})
  await page.goto("/")
  const art = page.locator("svg.solution-art")
  const animations = () => art.evaluateAll(svgs => svgs.map(el => el.getAnimations({subtree:true}).map(a => a.animationName)))
  await expect(art).toHaveCount(3)
  expect(await animations()).toEqual([[],[],[]])
  await page.locator("#solutions").evaluate(el => el.scrollIntoView({behavior:"instant"}))
  await expect.poll(animations).toEqual([
    expect.arrayContaining(["delivery-draw","delivery-pulse"]),
    expect.arrayContaining(["carrier-flow"]),
    expect.arrayContaining(["exchange-choose","exchange-ripple"]),
  ])
  await page.emulateMedia({reducedMotion:"reduce"})
  await expect.poll(animations).toEqual([[],[],[]])
  await expect(page.locator(".order-update")).toHaveCSS("opacity","1")
  await expect(page.locator(".response-status")).toHaveCSS("opacity","1")
  await expect(page.locator(".return-actions")).toHaveCSS("opacity","1")
  await page.setViewportSize({width:390,height:800})
  await page.emulateMedia({reducedMotion:"no-preference"})
  await art.last().evaluate(el => el.scrollIntoView({behavior:"instant",inline:"center",block:"center"}))
  await expect.poll(animations).toEqual([[],[],expect.arrayContaining(["exchange-choose"])])
})

test("delivery bell swings around its top and settles inside the notification", async ({page}) => {
  await page.emulateMedia({reducedMotion:"no-preference"})
  await page.goto("/#solutions")
  const art = page.locator("#solutions .solution-art").first()
  await expect(art).toHaveClass(/is-playing/)
  const frames = await art.evaluate(async svg => {
    const body = svg.querySelector(".update-bell path:last-child")
    const animations = svg.getAnimations({subtree:true})
    const ring = animations.find(a => a.animationName === "delivery-bell" && a.effect.target === body)
    const {delay,duration} = ring.effect.getTiming()
    const frames = []
    for (const fraction of [0, .14, .38, .62, 1.1]) {
      for (const a of animations) {
        a.pause()
        a.currentTime = delay + fraction * duration
      }
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      const matrix = svg.getScreenCTM().inverse().multiply(body.getScreenCTM())
      const top = new DOMPoint(12,2).matrixTransform(matrix)
      const rim = new DOMPoint(12,17).matrixTransform(matrix)
      frames.push({x:top.x, y:top.y, swing:rim.x - top.x})
    }
    animations.forEach(a => a.finish())
    return frames
  })
  for (const frame of frames) {
    expect(frame.x).toBeCloseTo(frames[0].x, 2)
    expect(frame.y).toBeCloseTo(frames[0].y, 2)
  }
  expect(frames[1].swing * frames[2].swing).toBeLessThan(0)
  expect(Math.abs(frames[3].swing)).toBeLessThan(Math.abs(frames[1].swing))
  expect(frames[4].swing).toBeCloseTo(0, 2)
  await art.hover()
  await expect.poll(() => art.evaluate(el => el.getAnimations({subtree:true}).some(a => a.playState === "running"))).toBe(true)
})

test("cards keep flat hover states and compact partner spacing", async ({page}) => {
  await page.setViewportSize({width:1224, height:828})
  await page.goto("/")
  async function checkHover(card) {
    const border = await card.evaluate(el => getComputedStyle(el).borderColor)
    await card.hover()
    await expect(card).toHaveCSS("border-color",border)
    await expect(card).toHaveCSS("box-shadow","none")
  }
  for (const selector of [".chapter-card", ".solution-card",
    ".article-card", ".resource-tool"]) {
    await checkHover(page.locator(selector).first())
  }
  for (const group of await page.locator(".partner-list").all()) {
    const link = group.locator("a").first()
    await checkHover(link)
    await expect(link).toHaveCSS("color","rgb(0, 58, 155)")
  }
  await expect(page.locator(".partner-list a").first()).toHaveCSS("padding", "8px 10px")
  for (const selector of [".partner-list a", ".article-card", ".resource-tool"]) {
    await expect(page.locator(selector).first()).toHaveCSS("border-radius", "10px")
  }
  await expect(page.locator(".resource-tool").first()).toHaveCSS("padding", "12px 14px")
  await expect(page.locator(".article-card h3").first()).toHaveCSS("padding", "12px 14px 10px")
  const symbols = page.locator(".resource-tool .tool-symbol")
  await expect(symbols).toHaveCount(3)
  for (const symbol of await symbols.all()) {
    await expect(symbol).toHaveCSS("background-image",/linear-gradient.*linear-gradient/)
    await expect(symbol).toHaveCSS("background-clip","padding-box, border-box")
    await expect(symbol).toHaveCSS("border-width","1px")
    await expect(symbol).toHaveCSS("width","38px")
    await expect(symbol).toHaveCSS("height","38px")
    await expect(symbol).toHaveCSS("box-shadow","none")
    await expect(symbol.locator("svg")).toHaveCSS("color","rgb(255, 255, 255)")
  }
  await page.goto("/tools.html")
  await checkHover(page.locator(".tl-card").first())
})

test("brands and carriers sit side by side on desktop and stack on phones", async ({page}) => {
  await page.goto("/#partners")
  const groups = page.locator("#partners .partner-group")
  await expect(groups).toHaveCount(2)
  await page.evaluate(() => document.fonts.ready)
  for (const width of [1440,1224,1100,1024,959,940,768,767,390,360,359,335,334,320]) {
    await page.setViewportSize({width, height:860})
    const [brands, carriers] = await groups.evaluateAll(groups => groups.map(group => {
      const cards = [...group.querySelectorAll(".partner-list a")]
      const {x, y, right, bottom} = group.getBoundingClientRect()
      const heading = group.querySelector("h3")
      const title = heading.getBoundingClientRect()
      const link = group.querySelector(".partner-heading a").getBoundingClientRect()
      return {x,y,right,bottom,rows:new Set(cards.map(card => card.offsetTop)).size,
        linkRight:right - link.right, linkOffset:link.y + link.height/2 - (title.y + title.height/2),
        gap:link.x - title.right, lines:title.height / parseFloat(getComputedStyle(heading).lineHeight),
        overflow:cards.some(card => card.scrollWidth > card.clientWidth)}
    }))
    for (const group of [brands, carriers]) {
      expect(group.rows, String(width)).toBe(width >= 940 ? 2 : 3)
      expect(group.overflow, String(width)).toBe(false)
      expect(group.linkRight).toBeCloseTo(0,0)
      expect(group.linkOffset).toBeCloseTo(0,0)
      expect(group.gap).toBeGreaterThanOrEqual(11.9)
      expect(group.lines, String(width)).toBeCloseTo(1, 1)
    }
    if (width >= 768) {
      expect(brands.right).toBeLessThan(carriers.x)
      expect(brands.y).toBe(carriers.y)
      expect(brands.bottom).toBe(carriers.bottom)
    } else {
      expect(brands.bottom).toBeLessThan(carriers.y)
      expect(brands.x).toBe(carriers.x)
    }
  }
})

test("recommendations have distinct links, local artwork and refresh on each visit", async ({page}) => {
  for (const path of ["index","hts","schedule-b"]) {
    await page.goto("/" + path + ".html")
    const guides = page.locator("#guide-tabs")
    await expect(guides.locator(".partner-list a")).toHaveCount(12)
    await expect(guides.locator(".partner-heading a")).toHaveText(["All brands","All carriers"])
    await expect(guides.locator(".hs-guide-tabs")).toHaveCSS("background-color","rgb(255, 255, 255)")
    const choices = async () => {
      const result = []
      for (const selector of [".article-card", ".resource-tool"]) {
        const list = guides.locator(selector)
        await expect(list).toHaveCount(3)
        const hrefs = await list.evaluateAll(nodes => nodes.map(node=>node.getAttribute("href")).sort())
        expect(new Set(hrefs).size).toBe(3)
        expect(hrefs).not.toContain(path + ".html")
        result.push(hrefs)
      }
      return result
    }
    const first = await choices()
    for (const article of await guides.locator(".article-card").all()) {
      await expect(article).toHaveAttribute("target", "_blank")
      await expect(article).toHaveAttribute("href", /^https:\/\/www\.17track\.net\/en\/blog\//)
      await expect(article.locator("h3")).toHaveText(/hs[ -]?code/i)
      await expect(article.locator("span")).toHaveText("Read Article")
    }
    await guides.locator("img").evaluateAll(images => Promise.all(images.map(img => {img.loading="eager";return img.decode()})))
    await page.reload()
    const second = await choices()
    expect(second[0]).not.toEqual(first[0])
    expect(second[1]).not.toEqual(first[1])
    await guides.getByRole("link", {name:"All Tools",exact:true}).click()
    await expect(page).toHaveURL(/tools\.html$/)
    await expect(page.locator(".tl-card")).toHaveCount(9)
  }
})

test("the tracking card shares one route illustration and keeps its link aligned", async ({page}) => {
  for (const path of ["/", "/hts.html", "/schedule-b.html"]) {
    for (const width of [1248, 959, 768, 320]) {
      await page.setViewportSize({width, height:800})
      await page.goto(path)
      const card = page.getByRole("region", {name:"Already shipped?"})
      const art = card.locator("img")
      const link = card.getByRole("link", {name:"Track a package"})
      await expect(link).toHaveAttribute("href", "https://www.17track.net/en")
      await expect(art).toHaveAttribute("src", "assets/parcel-route.svg")
      await art.evaluate(img => img.decode())
      const [panel, image, title, button] = await Promise.all(
        [card, art, card.getByRole("heading"), link].map(item => item.boundingBox())
      )
      expect(button.x).toBeGreaterThan(panel.x)
      expect(button.x + button.width).toBeLessThan(panel.x + panel.width)
      expect(button.y + button.height).toBeLessThan(panel.y + panel.height)
      if (width === 959 || width === 768) {
        const copy = await card.locator(".hs-panel-copy").boundingBox()
        expect(title.x - copy.x).toBeCloseTo(36)
        expect((await card.locator("p").boundingBox()).x).toBeCloseTo(title.x)
        expect(image.x + image.width).toBeLessThan(title.x)
        expect(button.x).toBeCloseTo(title.x, 0)
      } else {
        expect(image.x).toBeCloseTo(panel.x + 1, 0)
        expect(image.width).toBeCloseTo(panel.width - 2, 0)
        expect(image.y + image.height).toBeLessThan(title.y)
        expect(button.x + button.width / 2).toBeCloseTo(panel.x + panel.width / 2, 0)
      }
    }
  }
})

test("tracking card matches the closed FAQ, stays fixed in size and sticks within the FAQ", async ({page}) => {
  const faq = page.locator(".hs-faq")
  const panel = page.locator(".hs-panel-inner")
  const trigger = faq.getByRole("button").first()
  const boxes = () => Promise.all([faq.boundingBox(), panel.boundingBox()])
  for (const path of ["/", "/hts.html", "/schedule-b.html"]) {
    for (const width of [960, 1224, 1440]) {
      await page.setViewportSize({width, height:610})
      await page.goto(path)
      await expect(trigger).toHaveAttribute("aria-expanded", "false")
      await expect(panel).toHaveCSS("position", "sticky")
      const [closed, initial] = await boxes()
      expect(initial.x).toBeGreaterThan(closed.x + closed.width)
      expect(initial.y).toBeCloseTo(closed.y, 0)
      expect(initial.height).toBeCloseTo(closed.height, 0)

      await trigger.click()
      await expect(trigger).toHaveAttribute("aria-expanded", "true")
      const [opened, afterClick] = await boxes()
      expect(opened.height).toBeGreaterThan(closed.height)
      expect(afterClick.height).toBe(initial.height)
      const inset = await panel.evaluate(el => parseFloat(getComputedStyle(el).top))
      const travel = opened.height - initial.height
      for (const part of [0.25, 0.75]) {
        await scrollToOffset(faq, inset - travel * part)
        const pinned = await panel.boundingBox()
        const header = await page.locator(".site-head").boundingBox()
        expect(pinned.y).toBeGreaterThan(header.y + header.height)
        expect(pinned.y).toBeCloseTo(inset, 0)
        expect(pinned.height).toBe(initial.height)
      }
      await scrollToOffset(faq, inset - travel - 32)
      const [end, released] = await boxes()
      expect(released.y).toBeLessThan(inset)
      expect(released.y + released.height).toBeCloseTo(end.y + end.height, 0)
      await trigger.click()
      await expect(trigger).toHaveAttribute("aria-expanded", "false")
      expect((await panel.boundingBox()).height).toBe(initial.height)
    }
    await page.setViewportSize({width:390, height:800})
    await page.goto(path)
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await expect(panel).toHaveCSS("position", "static")
    const mobile = await panel.boundingBox()
    await trigger.click()
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    const [above, below] = await Promise.all([faq.boundingBox(), panel.boundingBox()])
    expect(below.y).toBeGreaterThan(above.y + above.height)
    expect(below.height).toBeCloseTo(mobile.height, 0)
  }
})
