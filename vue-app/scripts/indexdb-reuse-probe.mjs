import { chromium } from 'playwright-core'

const browser = await chromium.launch({
  executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const context = await browser.newContext({ viewport: { width: 1600, height: 900 } })
const page = await context.newPage()
const resources = []
page.on('response', (response) => {
  const url = response.url()
  if (url.includes('/legacy3d/')) resources.push(url.slice(url.indexOf('/legacy3d/')))
})

async function loadEngine() {
  await page.waitForFunction(() => document.body.innerText.includes('三维场景就绪'), undefined, { timeout: 75_000 })
  await page.waitForTimeout(15_000)
}

await page.goto('http://127.0.0.1:5173/account/login', { waitUntil: 'networkidle' })
await page.getByRole('button', { name: '登 录' }).click()
await page.waitForURL('**/app/main/mapview')
await loadEngine()
const first = [...resources]
console.log('FIRST_LOAD_RESOURCES:', JSON.stringify(first, null, 2))

resources.length = 0
await page.reload({ waitUntil: 'networkidle' })
console.log('after reload:', page.url())
await loadEngine()
const second = [...resources]
console.log('SECOND_LOAD_RESOURCES:', JSON.stringify(second, null, 2))
console.log('FIRST_ZIPS:', first.filter((url) => url.endsWith('.zip')))
console.log('SECOND_ZIPS:', second.filter((url) => url.endsWith('.zip')))

await browser.close()
