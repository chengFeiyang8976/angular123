import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from 'playwright-core'

const baseUrl = process.env.APP_URL || 'http://127.0.0.1:5173'
const edgePath = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const outDir = path.resolve('artifacts')
await mkdir(outDir, { recursive: true })

const browser = await chromium.launch({
  executablePath: edgePath,
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const context = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 })
const page = await context.newPage()
const errors = []
const failedRequests = []
const responses = []

page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
page.on('console', (msg) => {
  const text = msg.text()
  if (msg.type() === 'error') errors.push(`console.error: ${text}`)
  if (msg.type() === 'warning') console.log('console.warn:', text)
})
page.on('requestfailed', (request) => {
  failedRequests.push(`${request.method()} ${request.url()} :: ${request.failure()?.errorText}`)
})
page.on('response', (response) => {
  if (response.status() >= 400) responses.push(`${response.status()} ${response.url()}`)
})

await page.goto(`${baseUrl}/account/login`, { waitUntil: 'networkidle' })
await page.getByRole('button', { name: '登 录' }).click()
await page.waitForURL('**/app/main/mapview')

console.log('engine auto-loading; waiting for status...')
await page.waitForFunction(() => {
  const text = document.body.innerText
  return text.includes('三维场景就绪') || text.includes('三维加载失败')
}, undefined, { timeout: 75_000 })
await page.waitForTimeout(4000)

const engineStatus = await page.locator('.engine-control__status').innerText()
const sceneOptions = await page.locator('.engine-scene-select option').allTextContents().catch(() => [])
console.log('engine status:', engineStatus)
console.log('scene options:', sceneOptions)
await page.screenshot({ path: path.join(outDir, 'engine3d.png'), fullPage: true })

if (sceneOptions.some((label) => label.includes('二层'))) {
  await page.locator('.engine-scene-select').selectOption({ label: sceneOptions.find((label) => label.includes('二层')) })
  await page.waitForTimeout(2500)
  await page.screenshot({ path: path.join(outDir, 'engine3d-floor2.png'), fullPage: true })
  console.log('switched scene:', await page.locator('.engine-scene-select').inputValue())
}

console.log('failed requests:', failedRequests.length)
console.log(failedRequests.slice(0, 25).join('\n'))
console.log('HTTP >=400:', responses.length)
console.log(responses.slice(0, 25).join('\n'))
console.log('errors:', errors.length)
console.log(errors.slice(0, 25).join('\n'))

await browser.close()
