import { test, expect } from "@playwright/test"
import { readFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import Papa from "papaparse"

test.beforeEach(async ({page}) => {
  await page.route(/^https:/, route => route.abort())
  page.on("pageerror", error => { throw error })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async text => { window.copies = [...(window.copies || []), text] } }
    })
  })
})

async function lookup(page, text) {
  await page.locator("#query").fill(text)
  await page.locator("#submit-btn").click()
  await expect(page.locator(".hs-match-row")).toHaveCount(text.split("\n").length)
}

async function downloadRows(page) {
  const file = page.waitForEvent("download")
  await page.getByRole("button", {name:"Download CSV"}).click()
  const csv = await readFile(await (await file).path(), "utf8")
  return Papa.parse(csv, {header:true, skipEmptyLines:true}).data
}

for (const [path, system] of [["/", "HS"], ["/hts.html", "HTS"], ["/schedule-b.html", "Schedule B"]]) {
  test(`${system} checks material and compound product names before suggesting a code`, async ({page}) => {
    await page.goto(path)
    const cases = [
      ["linen shirt", ["620590","620690","610590","610690"]],
      ["Men’s woven linen shirts", ["620590"]],
      ["Women's linen shirt", ["620690","610690"]],
      ["Wooden coffee table", ["940360"]],
      ["Wooden table", ["940360"]],
      ["coffee table", ["940360","940320","940370","940382","940383","940389"]],
      ["coffee machines", ["851671","841981"]],
      ["laptop case", ["420211","420212","420219","420291","420292","420299"]],
      ["Laptop battery", ["850760","850750","850780"]],
      ["laptop bag", ["420211","420212","420219","420291","420292","420299"]],
    ]
    await lookup(page, [...cases.map(([name]) => name), "shirt", "shoes", "unknown coffee xzqw", "laptop case strap"].join("\n"))
    await expect(page.locator("#results-meta")).toContainText("0 of 14 matched · 12 to review · 2 unmatched")
    await expect(page.locator("td.hs-row-copy button")).toHaveCount(0)
    await expect(page.getByRole("button", {name:"Copy codes (0)"})).toBeDisabled()
    for (const row of await downloadRows(page)) {
      expect(row["HS code"]).toBe("")
      expect(row[system + " code"]).toBe("")
    }
    for (const [index, [, codes]] of cases.entries()) {
      await page.getByRole("button", {name:"Choose HS code for row " + (index + 1), exact:true}).click()
      await expect(page.getByRole("menuitem").locator("code")).toHaveText(codes)
      await page.keyboard.press("Escape")
    }
  })

  test(`${system} keeps refinement, selection, clipboard and CSV in sync`, async ({page}) => {
    await page.goto(path)
    await lookup(page, "Cotton T-shirt")
    const local = system !== "HS"
    const chooseLine = page.getByRole("button", {name:"Choose " + system + " code for row 1"})
    if (local) {
      await chooseLine.click()
      await page.getByRole("menuitem", {name:/6109100004/}).click()
    }
    await page.locator(".hs-single-details summary").click()
    await page.locator('[data-refine="knitted"]').click()
    const original = local ? "6109100004" : "610910"
    await expect(page.getByRole("button", {name:"Copy " + original + " from row 1"})).toBeVisible()
    await page.locator('[data-refine="woven"]').click()
    await expect(page.locator(".hs-cand .hs-code")).toHaveText(["620520"])
    await expect(page.locator("td.hs-row-status")).toHaveText("Incomplete")
    await expect(page.locator("#results-meta")).toHaveText((local ? "HS" : "") + "0 of 1 matched · 1 to review")
    await expect(page.locator(".hs-match-row")).not.toContainText("610910")
    await expect(page.locator("td.hs-row-copy button, [data-copy], #destination")).toHaveCount(0)
    const [pending] = await downloadRows(page)
    expect(pending["HS code"]).toBe("")
    expect(pending[system + " code"]).toBe("")
    expect(pending[local ? "HS status" : "Status"]).toBe("Incomplete")
    await page.getByRole("button", {name:"Use HS code 620520"}).click()
    await expect(page.locator("td.hs-row-code")).toHaveText("620520")
    if (local) {
      await chooseLine.click()
      await page.getByRole("menuitem").first().click()
      await expect(page.locator("#destination tr")).toHaveCount(1)
    }
    const chosen = local ? await page.locator("td.hs-row-tariff code").innerText() : "620520"
    expect(chosen).toMatch(local ? /^620520\d{4}$/ : /^620520$/)
    await expect(page.locator("#destination")).toContainText(chosen)
    await page.getByRole("button", {name:"Copy " + chosen + " from row 1"}).click()
    await expect.poll(() => page.evaluate(() => window.copies)).toEqual([chosen])
    const [ready] = await downloadRows(page)
    expect(ready["HS code"]).toBe("620520")
    expect(ready[system + " code"]).toBe(chosen)
    await page.locator('[data-refine="clear"]').click()
    await expect(page.locator(".hs-cand")).toHaveCount(2)
    await expect(page.locator(".hs-cand.is-primary .hs-code")).toHaveText("620520")
    if (!local) {
      await page.locator('[data-cand="610910"]').click()
      await expect(page.locator("td.hs-row-code")).toHaveText("610910")
      await expect(page.locator(".hs-cand [data-copy]")).toHaveAttribute("data-copy", "610910")
    }
  })

  test(`${system} clearing or editing a batch retires its results and actions`, async ({page}) => {
    await page.goto(path)
    await lookup(page, "Laptop\nLaptop")
    await expect(page.getByRole("button", {name:"Copy codes (2)"})).toBeEnabled()
    await page.getByRole("button", {name:"Clear all"}).click()
    await expect(page.locator("#query")).toBeFocused()
    await expect(page.locator("#query-count")).toHaveText("0 / 50")
    await expect(page.locator("#results, .batch-actions")).toHaveCount(0)
    await expect(page.locator("#live-status")).toHaveText("Input cleared.")
    await lookup(page, "010121")
    await expect(page.locator("td.hs-row-code")).toHaveText("010121")
    await page.locator("#query").fill("010122")
    await expect(page.locator("#results")).toHaveCount(0)
  })
}

test("a delayed verification cannot copy a cleared batch", async ({page}) => {
  await page.goto("/")
  await lookup(page, "Laptop\nLaptop")
  await page.evaluate(() => {
    const fetch = window.fetch
    window.fetch = (url, options) => {
      if (url !== "/api/batch-copy") return fetch(url, options)
      return new Promise(resolve => {
        window.finishVerification = () => resolve(Response.json({allowed:true}))
      })
    }
  })
  await page.getByRole("button", {name:"Copy codes (2)"}).click()
  await page.getByRole("button", {name:"Clear all"}).click()
  await page.evaluate(() => window.finishVerification())
  await lookup(page, "010121")
  expect(await page.evaluate(() => window.copies)).toBeUndefined()
  await expect(page.locator("#toast")).toBeEmpty()
})

test("broad product names stay pending and never populate an export or a copy until selected", async ({page}) => {
  await page.goto("/")
  await lookup(page, "computer\nwool\nLaptop\nwood wool\nwool sweater\ncomputer bag")
  const rows = page.locator(".hs-match-row")
  await expect(rows.locator(".hs-row-code")).toHaveText(["Choose code","Choose code","847130","440500","611011","Choose code"])
  await expect(rows.locator(".hs-row-status")).toHaveText(["Incomplete","Incomplete","Matched","Matched","Matched","Incomplete"])
  await expect(page.locator("#results-meta")).toContainText("3 of 6 matched · 3 to review")
  const file = page.waitForEvent("download")
  await page.getByText("Download CSV").click()
  const csv = Papa.parse(await readFile(await (await file).path(), "utf8")).data
  expect(csv.map(row=>row[2])).toEqual(["HS code","","","847130","440500","611011",""])
  expect(csv.slice(1).map(row=>row.at(-1))).toEqual(await rows.locator(".hs-row-status").allTextContents())
  await page.getByRole("button",{name:"Choose HS code for row 1"}).click()
  await expect(page.getByRole("menuitem")).toHaveCount(4)
  await expect(page.getByRole("menuitem",{name:/901720/})).toHaveCount(0)
  await page.getByRole("menuitem",{name:/847141.*one housing/}).click()
  await page.getByRole("button",{name:"Choose HS code for row 2"}).click()
  await expect(page.getByRole("menuitem",{name:/440500/})).toHaveCount(0)
  await expect(page.getByRole("menuitem",{name:/510121.*Degreased/})).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.locator("#results-meta")).toContainText("4 of 6 matched · 2 to review")
  await page.getByRole("button",{name:"Copy codes (4)"}).click()
  await expect.poll(() => page.evaluate(() => window.copies)).toEqual(["847141\n847130\n440500\n611011"])
})

test("the PDF sample matches both HS codes on every page while incomplete national codes stay out of copies", async ({page}) => {
  for (const [path, pending] of [["/",0],["/hts.html",2],["/schedule-b.html",1]]) {
    await page.goto(path)
    await lookup(page,"610910\n010121")
    await expect(page.locator("#results-meta")).toContainText("2 of 2 matched")
    await expect(page.locator("td.hs-row-status")).toHaveText(["Matched","Matched"])
    await expect(page.locator('[data-local-status="PENDING"]')).toHaveCount(pending)
    if (pending) await expect(page.locator("#results-meta")).toContainText(pending+" to select")
    const copy = page.getByRole("button",{name:"Copy codes ("+(2-pending)+")"})
    if (pending === 2) await expect(copy).toBeDisabled()
    else await expect(copy).toBeEnabled()
    await expect(page.locator(".results-completion progress")).toHaveAttribute("value","2")
    await expect(page.getByRole("button",{name:"Classify another file"})).toBeVisible()
  }
})

test("a missing local line keeps the HS hit and switching the HS choice resets the old ten-digit selection", async ({page}) => {
  await page.setViewportSize({width:320,height:750})
  await page.goto("/hts.html")
  await lookup(page,"910111\ncomputers\ncomputer\n000000")
  const summary = page.locator("#results-meta")
  await expect(summary).toContainText("1 of 4 matched · 2 to review · 1 unmatched")
  await expect(summary).toContainText("1 not listed")
  await expect(page.locator("td.hs-row-tariff").first()).toHaveText("Not listed")
  const choose = page.getByRole("button",{name:"Choose HS code for row 2"})
  await choose.click()
  await page.getByRole("menuitem",{name:/847141/}).click()
  await page.getByRole("button",{name:"Choose HTS code for row 2"}).click()
  await page.getByRole("menuitem").first().click()
  await expect(summary).toContainText("1 ready · 1 not listed")
  await choose.click()
  await page.getByRole("menuitem",{name:/847150/}).click()
  await expect(summary).toContainText("1 to select · 1 not listed")
  await expect(page.getByRole("button",{name:"Copy codes (0)"})).toBeDisabled()
  await expect(page.locator("td.hs-row-code").nth(2)).toHaveText("Choose code")
  const file = page.waitForEvent("download")
  await page.getByText("Download CSV").click()
  const csv = Papa.parse(await readFile(await (await file).path(), "utf8")).data
  expect(csv.map(row=>row[3])).toEqual(["HTS code","","","",""])
  expect(csv.map(row=>row.slice(-2))).toEqual([["HS status","HTS status"],["Matched","Not listed"],["Matched","Selection required"],["Incomplete",""],["Unmatched",""]])
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320)
})

test("pasted results support file replacement and preserve rows if a file fails", async ({page}) => {
  await page.goto("/")
  const input = page.locator("#query")
  await input.focus()
  await input.evaluate(field => {
    field.setRangeText("010121\n610910")
    field.dispatchEvent(new InputEvent("input",{bubbles:true, inputType:"insertFromPaste"}))
  })
  await expect(input).toHaveValue("010121\n610910")
  await page.click("#submit-btn")
  await expect(page.locator(".results-completion")).toContainText("Pasted list")
  async function replace(text) {
    const file = page.waitForEvent("filechooser")
    await page.getByRole("button",{name:"Classify another file"}).click()
    await (await file).setFiles({name:"list.txt",mimeType:"text/plain",buffer:Buffer.from(text)})
  }
  await replace("610910\n".repeat(51))
  await expect(page.locator("#toast")).toContainText("51 items")
  await expect(page.locator("td.hs-row-code")).toHaveText(["010121","610910"])
  await replace("847130")
  await expect(page.locator(".results-completion")).toContainText("Uploaded file")
  await expect(page.locator("td.hs-row-code")).toHaveText("847130")
  await expect(page.getByRole("progressbar")).toHaveAttribute("max","1")
})

test("failed catalog requests leave the form usable and retry preserves the list", async ({page}) => {
  for (const path of ["/", "/hts.html", "/schedule-b.html"]) {
    await page.route("**/data/hs.js", route => route.abort(), { times:1 })
    await page.goto(path)
    await expect(page.locator("#query")).toBeVisible()
    await page.locator("#query").fill("010121\n610910")
    await expect(page.locator("#submit-btn")).toBeDisabled()
    await page.getByRole("button", { name:"Retry" }).click()
    await expect(page.locator("#submit-btn")).toBeEnabled()
    await expect(page.locator("#query")).toHaveValue("010121\n610910")
    await page.locator("#submit-btn").click()
    await expect(page.locator(".hs-match-row")).toHaveCount(2)
  }
})

test("direction links, leading zeros and ten-digit results are specific to each system", async ({page}) => {
  await page.goto("/")
  await lookup(page, "010121")
  await page.locator(".hs-single-details summary").click()
  await page.locator("[data-move=export]").click()
  await expect(page).toHaveURL(/schedule-b.html$/)
  await expect(page.locator("#query")).toHaveValue("010121")
  await lookup(page, "0101210000\n0101210010\n610910")
  await expect(page.locator("td.hs-row-status")).toHaveText(["Matched","Unmatched","Matched"])
  await expect(page.locator("#results-meta")).toContainText("1 ready · 1 to select")
  await page.getByRole("button",{name:"Choose Schedule B code for row 3"}).click()
  await page.getByRole("menuitem",{name:/6109100004/}).click()
  await expect(page.locator("#results-meta")).toContainText("2 of 3 matched")
  await expect(page.locator("#results-meta")).toContainText("2 ready")
  await page.getByRole("button",{name:"Copy codes (2)"}).click()
  await expect.poll(() => page.evaluate(() => window.copies)).toEqual(["0101210000\n6109100004"])
  const file = page.waitForEvent("download")
  await page.getByText("Download CSV").click()
  const download = await file
  const csv = Papa.parse(await readFile(await download.path(), "utf8")).data
  expect(csv.map(row => row[3])).toEqual(["Schedule B code","0101210000","","6109100004"])
  expect(csv.map(row => row.slice(-2))).toEqual([["HS status","Schedule B status"],["Matched","Ready"],["Unmatched",""],["Matched","Ready"]])
  await page.goto("/hts.html")
  await lookup(page, "0101210000\n0101210010\n010121")
  await expect(page.locator("td.hs-row-status")).toHaveText(["Unmatched","Matched","Matched"])
  await expect(page.locator("td.hs-row-tariff").last()).toHaveAttribute("data-local-status","PENDING")
  await page.getByRole("button",{name:"Copy 0101210010 from row 2"}).click()
  await expect.poll(() => page.evaluate(() => window.copies)).toEqual(["0101210010"])
  await page.goto("/?direction=export")
  await expect(page).toHaveURL(/schedule-b.html$/)
})

test("batch validation persists through refresh, cancellation and other queries", async ({page}) => {
  await page.goto("/")
  await lookup(page, "010121\n010121\n000000")
  const copy = page.getByRole("button",{name:"Copy codes (2)"})
  await copy.click()
  await expect.poll(() => page.evaluate(() => window.copies)).toEqual(["010121\n010121"])
  await copy.click()
  const modal = page.getByRole("dialog")
  const image = modal.locator("img")
  await expect(modal).toBeVisible()
  await image.evaluate(img => img.decode())
  const first = await image.getAttribute("src")
  await modal.getByRole("button",{name:"New image"}).click()
  await expect(image).not.toHaveAttribute("src", first)
  await modal.getByText("Cancel").click()
  await expect(modal).toHaveCount(0)
  await lookup(page,"610910\n010121")
  await copy.click()
  await expect(modal).toBeVisible()
  await page.keyboard.press("Escape")
  expect(await page.evaluate(() => window.copies)).toHaveLength(1)
})

test("CSV, XLSX, dropped text and sample list append without truncation", async ({page}) => {
  await page.goto("/")
  const open = page.getByRole("button",{name:"Import a list"})
  const input = page.locator("#query")
  const upload = page.locator('input[type=file]')
  await open.click()
  const dialog = page.waitForEvent("filechooser")
  await page.getByRole("menuitem",{name:/Choose file/}).click()
  await (await dialog).setFiles({ name:"list.csv", mimeType:"text/csv", buffer:Buffer.from('Product\n"shirt, cotton"\n010121') })
  await expect(input).toHaveValue("shirt, cotton\n010121")
  await upload.setInputFiles(fileURLToPath(new URL("fixtures/products.xlsx",import.meta.url)))
  await expect(input).toHaveValue("shirt, cotton\n010121\n010121\n610910")
  await page.locator(".hs-input-wrap").evaluate(el => {
    const dataTransfer = new DataTransfer()
    dataTransfer.items.add(new File(["610910\n"],"list.txt"))
    el.dispatchEvent(new DragEvent("drop",{dataTransfer, bubbles:true, cancelable:true}))
  })
  await expect(page.locator("#query-count")).toHaveText("5 / 50")
  await open.click()
  await page.getByText("Try a sample list").click()
  await expect(page.locator("#query-count")).toHaveText("8 / 50")
  await upload.setInputFiles({name:"too-long.txt",mimeType:"text/plain",buffer:Buffer.from("010121\n".repeat(51))})
  await expect(page.locator("#query-error")).toContainText("51")
  await expect(page.locator("#query-count")).toHaveText("8 / 50")
  await upload.setInputFiles({name:"another.txt",mimeType:"text/plain",buffer:Buffer.from("010121\n".repeat(43))})
  await expect(page.locator("#query-error")).toContainText("exceed 50")
  await expect(page.locator("#query-count")).toHaveText("8 / 50")
})

test("large batches show progress, handle common typos and keep exact numeric validation", async ({page}) => {
  await page.goto("/")
  const values = ["cotton tshrit","6109101","coffee", ...Array(47).fill("010121")]
  await page.fill("#query", values.join("\n"))
  await page.click("#submit-btn")
  await expect(page.getByRole("progressbar")).toHaveAttribute("max","50")
  await expect(page.locator(".hs-match-row")).toHaveCount(50)
  await expect(page.locator("#search-form progress")).toHaveCount(0)
  await expect(page.getByRole("progressbar")).toHaveAttribute("value","50")
  await expect(page.locator(".results-completion")).toContainText("Done")
  await expect(page.locator("td.hs-row-code").first()).toHaveText("610910")
  await expect(page.locator("td.hs-row-status").nth(1)).toHaveText("Unmatched")
})

test("Classify another file replaces the old rows after a valid upload",async ({page}) => {
  await page.goto("/schedule-b.html")
  await page.locator('input[type=file]').setInputFiles({name:"list.txt",mimeType:"text/plain",buffer:Buffer.from("610910\n010121")})
  await expect(page.locator("#query-count")).toHaveText("2 / 50")
  await page.locator("#submit-btn").click()
  const dialog = page.waitForEvent("filechooser")
  await page.getByRole("button",{name:"Classify another file"}).click()
  await (await dialog).setFiles({name:"new.csv",mimeType:"text/csv",buffer:Buffer.from("Product\n010121")})
  await expect(page.locator("#query")).toHaveValue("010121")
  await expect(page.locator("td.hs-row-tariff")).toHaveText("0101210000")
  await expect(page.getByRole("button",{name:"Classify another file"})).toBeVisible()
})
