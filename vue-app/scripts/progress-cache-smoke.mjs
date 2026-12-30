import { chromium } from 'playwright-core'

const baseUrl = process.env.APP_URL || 'http://127.0.0.1:5173'

const browser = await chromium.launch({
  executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const context = await browser.newContext({ viewport: { width: 1600, height: 900 } })
const page = await context.newPage()
const errors = []
page.on('pageerror', (error) => errors.push(error.message))

const summarizeCache = () =>
  page.evaluate(async () => {
    const request = (req) => new Promise((resolve, reject) => { req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error) })
    const result = {}
    for (const info of await indexedDB.databases()) {
      if (!info.name) continue
      const db = await new Promise((resolve, reject) => { const req = indexedDB.open(info.name); req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error) })
      for (const storeName of Array.from(db.objectStoreNames)) {
        const store = db.transaction(storeName, 'readonly').objectStore(storeName)
        for (const value of await request(store.getAll())) {
          if (value && typeof value.id === 'string' && Array.isArray(value.data)) result[value.id] = value.data.length
        }
      }
      db.close()
    }
    return result
  })

async function readProgress() {
  return page.evaluate(() => {
    const card = document.querySelector('.engine3d-progress')
    return {
      loading: Boolean(card),
      percent: card?.querySelector('.engine3d-progress__percent')?.textContent?.trim() ?? null,
      stage: card?.querySelector('.engine3d-progress__copy span')?.textContent?.trim() ?? null,
      done: card?.querySelectorAll('.model-chip.is-done').length ?? 0,
      control: document.querySelector('.engine-control__status')?.textContent?.trim() ?? null,
    }
  })
}

await page.goto(`${baseUrl}/account/login`, { waitUntil: 'networkidle' })
console.log('cache before first load:', await summarizeCache())
await page.getByRole('button', { name: '登 录' }).click()
await page.waitForURL('**/app/main/mapview')
await page.waitForFunction(() => document.body.innerText.includes('三维场景就绪'), undefined, { timeout: 75_000 })
await page.waitForTimeout(20_000)
console.log('cache after first load:', await summarizeCache())

await page.reload({ waitUntil: 'domcontentloaded' })
console.log('cache after reload:', await summarizeCache())
const started = Date.now()
const timeline = []
while (Date.now() - started < 75_000) {
  const current = await readProgress()
  const previous = timeline[timeline.length - 1]
  if (!previous || previous.percent !== current.percent || previous.stage !== current.stage) {
    timeline.push({ ms: Date.now() - started, ...current })
  }
  if (!current.loading && current.control?.includes('三维场景就绪')) break
  await page.waitForTimeout(120)
}
console.log('CACHED_RELOAD_TIMELINE:', JSON.stringify(timeline, null, 2))
await page.screenshot({ path: 'artifacts/engine3d-cached-ready.png', fullPage: true })
console.log('errors:', errors)
const usedFallback = timeline.some((entry) => (entry.stage ?? '').includes('部分模型仍在后台加载'))
console.log('fallback used for cached load:', usedFallback)
if (usedFallback) process.exitCode = 1
await browser.close()
