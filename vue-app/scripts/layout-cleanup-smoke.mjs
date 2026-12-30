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
page.on('pageerror', (error) => errors.push(error.message))
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text())
})

await page.goto(`${baseUrl}/account/login`, { waitUntil: 'networkidle' })
await page.getByRole('button', { name: '登 录' }).click()
await page.waitForURL('**/app/main/mapview')
await page.waitForSelector('.engine-control')

const removed = await page.evaluate(() => ({
  railToggles: document.querySelectorAll('.rail-toggle').length,
  visitorDock: document.querySelectorAll('.visitor-dock').length,
  dropdowns: document.querySelectorAll('.shell-dropdown, header details').length,
  mapRails: document.querySelectorAll('.map-rail').length,
  mapTools: document.querySelectorAll('.map-tools, .map-tool').length,
  floorBar: document.querySelectorAll('.floor-bar').length,
  mapBottom: document.querySelectorAll('.map-bottom').length,
  pageTitle: document.querySelectorAll('.header-page-title').length,
  userName: document.querySelectorAll('.user-static, .user-avatar, .user-name').length,
  headerTitle: document.querySelector('.product-header__center h1')?.textContent?.trim(),
  headerClock: document.querySelectorAll('.header-clock').length,
  workbenchControls: document.querySelectorAll('.engine-control').length,
}))
console.log('CLEANUP_CHECK:', JSON.stringify(removed, null, 2))

await page.waitForFunction(() => document.body.innerText.includes('三维场景就绪'), undefined, { timeout: 75_000 })
await page.waitForTimeout(800)
await page.screenshot({ path: path.join(outDir, 'mapview-cleanup.png'), fullPage: true })
await page.screenshot({ path: path.join(outDir, 'engine3d-cleanup.png'), fullPage: true })
console.log('errors:', errors)
console.log('progress card after ready:', await page.locator('.engine3d-progress').count())
await browser.close()
