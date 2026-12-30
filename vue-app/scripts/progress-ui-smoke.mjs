import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from 'playwright-core'

const baseUrl = process.env.APP_URL || 'http://127.0.0.1:5173'
const outDir = path.resolve('artifacts')
await mkdir(outDir, { recursive: true })

const browser = await chromium.launch({
  executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } })
const errors = []
const failedRequests = []
page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`)
})
page.on('requestfailed', (request) => failedRequests.push(`${request.url()} :: ${request.failure()?.errorText}`))

await page.goto(`${baseUrl}/account/login`, { waitUntil: 'networkidle' })
await page.getByRole('button', { name: '登 录' }).click()
await page.waitForURL('**/app/main/mapview')

const started = Date.now()
const samples = []
let midShot = false
let summary

while (Date.now() - started < 75_000) {
  summary = await page.evaluate(() => {
    const card = document.querySelector('.engine3d-progress')
    const percent = card?.querySelector('.engine3d-progress__percent')?.textContent?.trim() ?? null
    const stage = card?.querySelector('.engine3d-progress__copy span')?.textContent?.trim() ?? null
    return {
      loading: Boolean(card),
      percent,
      stage,
      doneChips: card?.querySelectorAll('.model-chip.is-done').length ?? 0,
      control: document.querySelector('.engine-control__status')?.textContent?.trim() ?? null,
    }
  })
  const previous = samples[samples.length - 1]
  if (
    !previous ||
    previous.percent !== summary.percent ||
    previous.stage !== summary.stage ||
    previous.control !== summary.control ||
    previous.loading !== summary.loading
  ) {
    samples.push({ ms: Date.now() - started, ...summary })
  }
  const numeric = Number.parseInt(summary.percent ?? '', 10)
  if (!midShot && summary.loading && numeric >= 16 && numeric < 100) {
    await page.screenshot({ path: path.join(outDir, 'engine3d-progress.png'), fullPage: true })
    midShot = true
  }
  if (!summary.loading && summary.control?.includes('三维场景就绪')) break
  await page.waitForTimeout(60)
}

console.log('PROGRESS_TIMELINE:', JSON.stringify(samples, null, 2))
console.log('FINAL:', summary)
console.log('progress card after ready:', await page.locator('.engine3d-progress').count())
console.log('failed requests:', failedRequests.length, failedRequests.slice(0, 5))
console.log('errors:', errors.length, errors.slice(0, 10))
await page.screenshot({ path: path.join(outDir, 'engine3d-ready-after-progress.png'), fullPage: true })
await browser.close()
