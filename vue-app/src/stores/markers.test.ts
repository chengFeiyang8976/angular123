import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useMarkersStore, type MarkerDraft } from './markers'

const draft: MarkerDraft = {
  identifyID: 'a1b2c',
  name: '测试人员',
  sex: '男',
  organization: '院本部 / 测试组织',
  workType: '工作人员',
  personType: '员工',
  phoneNum: '13800009999',
  idNumber: '',
  otherInfo: '',
}

beforeEach(() => {
  setActivePinia(createPinia())
})

describe('markers store', () => {
  it('creates a row with padded uppercase identifyID and incrementing code', () => {
    const store = useMarkersStore()
    const row = store.create({ ...draft, identifyID: 'a1b2c' })
    expect(row.identifyID).toBe('0000000A1B2C')
    expect(row.code).toBe('0007')
    expect(store.total).toBe(7)
    expect(store.rows[0]?.name).toBe('测试人员')
  })

  it('updates and removes a row', () => {
    const store = useMarkersStore()
    const created = store.create(draft)
    store.update(created.id, { ...draft, name: '修改后的姓名', identifyID: 'ff' })
    expect(store.rows.find((row) => row.id === created.id)).toMatchObject({
      name: '修改后的姓名',
      identifyID: '0000000000FF',
    })
    store.remove(created.id)
    expect(store.rows.some((row) => row.id === created.id)).toBe(false)
  })
})
