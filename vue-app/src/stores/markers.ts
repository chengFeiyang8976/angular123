import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

export interface MarkerRow {
  id: number
  code: string
  identifyID: string
  name: string
  sex: '男' | '女'
  organization: string
  workType: string
  personType: string
  phoneNum: string
  idNumber: string
  otherInfo: string
}

export type MarkerDraft = Omit<MarkerRow, 'id' | 'code'>

const seedRows: MarkerRow[] = [
  {
    id: 1,
    code: '0001',
    identifyID: '000000000417',
    name: '张伟',
    sex: '男',
    organization: '院本部 / 办公室',
    workType: '工作人员',
    personType: '员工',
    phoneNum: '13800000001',
    idNumber: '310101198601010011',
    otherInfo: '二楼东区',
  },
  {
    id: 2,
    code: '0002',
    identifyID: '000000000418',
    name: '李娜',
    sex: '女',
    organization: '院本部 / 政治部',
    workType: '工作人员',
    personType: '员工',
    phoneNum: '13800000002',
    idNumber: '310101199002020022',
    otherInfo: '',
  },
  {
    id: 3,
    code: '0003',
    identifyID: '000000000419',
    name: '王强',
    sex: '男',
    organization: '院本部 / 法警队',
    workType: '安保人员',
    personType: '员工',
    phoneNum: '13800000003',
    idNumber: '310101198805050033',
    otherInfo: '大厅值守',
  },
  {
    id: 4,
    code: '0004',
    identifyID: '000000000420',
    name: '赵敏',
    sex: '女',
    organization: '张江法庭 / 综合办',
    workType: '外包人员',
    personType: '承包商',
    phoneNum: '13800000004',
    idNumber: '310101199108080044',
    otherInfo: '访客中心',
  },
  {
    id: 5,
    code: '0005',
    identifyID: '000000000421',
    name: '陈晨',
    sex: '男',
    organization: '院本部 / 审管办',
    workType: '工作人员',
    personType: '员工',
    phoneNum: '13800000005',
    idNumber: '310101199303030055',
    otherInfo: '',
  },
  {
    id: 6,
    code: '0006',
    identifyID: '000000000422',
    name: '周琳',
    sex: '女',
    organization: '张江法庭 / 立案庭',
    workType: '工作人员',
    personType: '员工',
    phoneNum: '13800000006',
    idNumber: '310101199404040066',
    otherInfo: '',
  },
]

export const useMarkersStore = defineStore('markers', () => {
  const rows = ref<MarkerRow[]>(seedRows.map((row) => ({ ...row })))
  const total = computed(() => rows.value.length)

  function nextCode(): string {
    const max = rows.value.reduce((current, row) => {
      const value = Number.parseInt(row.code, 10)
      return Number.isNaN(value) ? current : Math.max(current, value)
    }, 0)
    return String(max + 1).padStart(4, '0')
  }

  function normalizeIdentifyID(value: string): string {
    const normalized = value.trim().toUpperCase().replace(/[^0-9A-F]/g, '')
    return normalized.padStart(12, '0').slice(-12)
  }

  function create(draft: MarkerDraft): MarkerRow {
    const row: MarkerRow = {
      ...draft,
      id: Math.max(0, ...rows.value.map((item) => item.id)) + 1,
      code: nextCode(),
      identifyID: normalizeIdentifyID(draft.identifyID),
    }
    rows.value.unshift(row)
    return row
  }

  function update(id: number, draft: MarkerDraft): void {
    const index = rows.value.findIndex((row) => row.id === id)
    if (index < 0) return
    rows.value[index] = {
      ...rows.value[index]!,
      ...draft,
      identifyID: normalizeIdentifyID(draft.identifyID),
    }
  }

  function remove(id: number): void {
    rows.value = rows.value.filter((row) => row.id !== id)
  }

  return { rows, total, create, update, remove, normalizeIdentifyID }
})
