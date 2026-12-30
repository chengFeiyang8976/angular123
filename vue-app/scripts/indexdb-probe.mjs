import { chromium } from 'playwright-core'

const browser = await chromium.launch({
  executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const context = await browser.newContext({ viewport: { width: 1600, height: 900 } })
const page = await context.newPage()
page.on('pageerror', (error) => console.log('[pageerror]', error.message))

async function inspectIndexedDb() {
  return page.evaluate(async () => {
    const request = (req) =>
      new Promise((resolve, reject) => {
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => reject(req.error)
      })

    const shape = (value, depth = 0) => {
      if (value === null) return 'null'
      if (value === undefined) return 'undefined'
      if (typeof value === 'string') return `string(${value.length}) ${value.slice(0, 70)}`
      if (typeof value === 'number' || typeof value === 'boolean') return value
      if (value instanceof ArrayBuffer) return `ArrayBuffer(${value.byteLength})`
      if (ArrayBuffer.isView(value)) return `${value.constructor.name}(${value.byteLength})`
      if (typeof Blob !== 'undefined' && value instanceof Blob) return `Blob(${value.size})`
      if (depth >= 3) return Array.isArray(value) ? `Array(${value.length})` : `Object(${Object.keys(value).length})`
      if (Array.isArray(value)) {
        return {
          kind: 'Array',
          length: value.length,
          first: value.length ? shape(value[0], depth + 1) : null,
        }
      }
      if (typeof value === 'object') {
        const keys = Object.keys(value)
        return {
          kind: 'Object',
          keys: keys.slice(0, 20),
          fields: Object.fromEntries(keys.slice(0, 12).map((key) => [key, shape(value[key], depth + 1)])),
        }
      }
      return typeof value
    }

    const describe = (value) => {
      if (value === null) return { kind: 'null' }
      if (value === undefined) return { kind: 'undefined' }
      if (typeof value === 'string') return { kind: 'string', length: value.length, preview: value.slice(0, 120) }
      if (value instanceof ArrayBuffer) return { kind: 'ArrayBuffer', bytes: value.byteLength }
      if (ArrayBuffer.isView(value)) return { kind: value.constructor.name, bytes: value.byteLength }
      if (typeof Blob !== 'undefined' && value instanceof Blob) return { kind: 'Blob', bytes: value.size, mime: value.type }
      if (typeof value === 'object') {
        const keys = Object.keys(value)
        const fields = {}
        for (const key of keys.slice(0, 20)) {
          const item = value[key]
          if (item instanceof ArrayBuffer || ArrayBuffer.isView(item)) {
            fields[key] = `${item.constructor.name}(${item.byteLength})`
          } else if (typeof Blob !== 'undefined' && item instanceof Blob) {
            fields[key] = `Blob(${item.size})`
          } else if (typeof item === 'string') {
            fields[key] = `string(${item.length}) ${item.slice(0, 50)}`
          } else if (typeof item === 'number' || typeof item === 'boolean' || item === null) {
            fields[key] = item
          } else if (Array.isArray(item)) {
            fields[key] = shape(item)
          } else {
            fields[key] = typeof item
          }
        }
        return { kind: 'object', keys: keys.slice(0, 25), fields }
      }
      return { kind: typeof value }
    }

    const databases = await indexedDB.databases()
    const result = []
    for (const info of databases) {
      if (!info.name) continue
      const db = await new Promise((resolve, reject) => {
        const req = indexedDB.open(info.name)
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => reject(req.error)
      })
      const stores = []
      for (const storeName of Array.from(db.objectStoreNames)) {
        const store = db.transaction(storeName, 'readonly').objectStore(storeName)
        const count = await request(store.count())
        const samples = []
        if (count > 0) {
          await new Promise((resolve, reject) => {
            const cursorReq = store.openCursor()
            let read = 0
            cursorReq.onsuccess = () => {
              const cursor = cursorReq.result
              if (!cursor || read >= 20) {
                resolve()
                return
              }
              samples.push({
                key: typeof cursor.key === 'string' ? cursor.key.slice(0, 200) : cursor.key,
                value: describe(cursor.value),
              })
              read += 1
              cursor.continue()
            }
            cursorReq.onerror = () => reject(cursorReq.error)
          })
        }
        stores.push({ name: storeName, count, samples })
      }
      result.push({ name: info.name, version: info.version, stores })
      db.close()
    }
    return result
  })
}

await page.goto('http://127.0.0.1:5173/account/login', { waitUntil: 'networkidle' })
console.log('BEFORE_ENGINE:', JSON.stringify(await inspectIndexedDb(), null, 2))
await page.getByRole('button', { name: '登 录' }).click()
await page.waitForURL('**/app/main/mapview')

await page.waitForFunction(() => document.body.innerText.includes('三维场景就绪'), undefined, { timeout: 75_000 })
await page.waitForTimeout(30_000)
console.log('AFTER_ENGINE:', JSON.stringify(await inspectIndexedDb(), null, 2))
console.log('STORAGE_ESTIMATE:', await page.evaluate(async () => await navigator.storage.estimate()))

const storage = await context.storageState()
console.log('storage origins:', storage.origins.map((origin) => ({ origin: origin.origin, idbNames: origin.indexedDB?.map((db) => db.name) })))
await browser.close()
