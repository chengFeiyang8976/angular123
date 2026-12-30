import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from 'playwright-core'

const baseUrl = process.env.APP_URL || 'http://127.0.0.1:5173'
const edgePath = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const outDir = path.resolve('artifacts')
await mkdir(outDir, { recursive: true })

const browser = await chromium.launch({ executablePath: edgePath, headless: true })
const context = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 })
const page = await context.newPage()
const errors = []
page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`)
})

await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' })
console.log('root ->', page.url())
console.log('login title:', await page.title())
await page.screenshot({ path: path.join(outDir, 'login.png'), fullPage: true })

await page.getByRole('button', { name: '登 录' }).click()
await page.waitForURL('**/app/main/mapview')
await page.waitForTimeout(700)
console.log('after login ->', page.url())
console.log('app title:', await page.title())
await page.screenshot({ path: path.join(outDir, 'mapview.png'), fullPage: true })

await page.goto(`${baseUrl}/app/main/loc/locationMarkers`, { waitUntil: 'networkidle' })
await page.waitForTimeout(500)
console.log('markers title:', await page.title())
await page.screenshot({ path: path.join(outDir, 'markers.png'), fullPage: true })

await page.getByRole('button', { name: '新增标签' }).click()
await page.waitForTimeout(300)
await page.screenshot({ path: path.join(outDir, 'markers-dialog.png'), fullPage: true })
await page.getByPlaceholder('请输入姓名').fill('自动化测试')
await page.getByPlaceholder('1-12 位十六进制').fill('abc123')
await page.getByRole('button', { name: /保\s*存/ }).last().click()
await page.getByText('自动化测试', { exact: true }).waitFor()
console.log('marker created:', await page.getByText('自动化测试', { exact: true }).count())
await page.screenshot({ path: path.join(outDir, 'markers-created.png'), fullPage: true })

await page.goto(`${baseUrl}/app/main/dataview`, { waitUntil: 'networkidle' })
await page.waitForTimeout(300)
console.log('legacy dataview redirect ->', page.url())

await page.goto(`${baseUrl}/app/main/loc/lMaps`, { waitUntil: 'networkidle' })
await page.waitForTimeout(300)
await page.screenshot({ path: path.join(outDir, 'maps-scaffold.png'), fullPage: true })

console.log('errors:', errors.length ? errors : 'none')
await browser.close()
if (errors.length) process.exitCode = 1
