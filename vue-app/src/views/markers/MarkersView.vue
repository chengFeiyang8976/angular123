<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  Form as AForm,
  FormItem as AFormItem,
  Input as AInput,
  Modal as AModal,
  Select as ASelect,
  message,
} from 'ant-design-vue'
import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons-vue'
import DataPage from '@/components/DataPage.vue'
import { useMarkersStore, type MarkerDraft, type MarkerRow } from '@/stores/markers'
import { paginate, totalPages } from '@/utils/pagination'

const { t } = useI18n()
const markers = useMarkersStore()

const filters = reactive({
  keyword: '',
  organization: '',
  workType: '',
})

const organizationOptions = computed(() => [
  { label: '全部组织', value: '' },
  ...Array.from(new Set(markers.rows.map((row) => row.organization))).map((value) => ({ label: value, value })),
])
const workTypeOptions = computed(() => [
  { label: '全部人员类别', value: '' },
  ...Array.from(new Set(markers.rows.map((row) => row.workType))).map((value) => ({ label: value, value })),
])
const genderOptions = [
  { label: '男', value: '男' },
  { label: '女', value: '女' },
]
const personTypeOptions = ['员工', '承包商', '访客', '司机', '押运员'].map((value) => ({ label: value, value }))

const filteredRows = computed(() => {
  const keyword = filters.keyword.trim().toLowerCase()
  return markers.rows.filter((row) => {
    if (filters.organization && row.organization !== filters.organization) return false
    if (filters.workType && row.workType !== filters.workType) return false
    if (!keyword) return true
    return [row.name, row.identifyID, row.idNumber, row.phoneNum, row.code]
      .some((value) => value.toLowerCase().includes(keyword))
  })
})

const page = ref(1)
const pageSize = 5
const pageCount = computed(() => totalPages(filteredRows.value.length, pageSize))
const pagedRows = computed(() => paginate(filteredRows.value, page.value, pageSize))

watch(
  () => [filters.keyword, filters.organization, filters.workType],
  () => {
    page.value = 1
  },
)
watch(pageCount, (count) => {
  if (page.value > count) page.value = count
})

function resetFilters(): void {
  filters.keyword = ''
  filters.organization = ''
  filters.workType = ''
}

const emptyDraft: MarkerDraft = {
  identifyID: '',
  name: '',
  sex: '男',
  organization: '院本部 / 办公室',
  workType: '工作人员',
  personType: '员工',
  phoneNum: '',
  idNumber: '',
  otherInfo: '',
}

const editorOpen = ref(false)
const editingId = ref<number | null>(null)
const saving = ref(false)
const formError = ref('')
const draft = reactive<MarkerDraft>({ ...emptyDraft })

const editorTitle = computed(() => (editingId.value ? '编辑标签' : '新增标签'))

function openCreate(): void {
  editingId.value = null
  Object.assign(draft, emptyDraft)
  formError.value = ''
  editorOpen.value = true
}

function openEdit(row: MarkerRow): void {
  editingId.value = row.id
  Object.assign(draft, {
    identifyID: row.identifyID,
    name: row.name,
    sex: row.sex,
    organization: row.organization,
    workType: row.workType,
    personType: row.personType,
    phoneNum: row.phoneNum,
    idNumber: row.idNumber,
    otherInfo: row.otherInfo,
  })
  formError.value = ''
  editorOpen.value = true
}

function validateDraft(): string {
  if (!draft.name.trim()) return '请输入姓名'
  const identifyID = draft.identifyID.trim()
  if (!identifyID) return '请输入标签识别号（IdentifyID）'
  if (!/^[0-9a-fA-F]{1,12}$/.test(identifyID)) return 'IdentifyID 只允许 1–12 位十六进制字符'
  if (!draft.organization) return '请选择所属组织'
  if (draft.phoneNum.trim() && !/^[0-9+\-\s]{5,20}$/.test(draft.phoneNum.trim())) return '联系电话格式不正确'
  return ''
}

function save(): void {
  formError.value = validateDraft()
  if (formError.value) return
  saving.value = true
  try {
    if (editingId.value) {
      markers.update(editingId.value, { ...draft })
      message.success('标签已更新')
    } else {
      markers.create({ ...draft })
      message.success('标签已创建')
      page.value = 1
    }
    editorOpen.value = false
  } finally {
    saving.value = false
  }
}

const deletingRow = ref<MarkerRow | null>(null)
const deleteOpen = ref(false)

function askDelete(row: MarkerRow): void {
  deletingRow.value = row
  deleteOpen.value = true
}

function confirmDelete(): void {
  if (!deletingRow.value) return
  markers.remove(deletingRow.value.id)
  message.success('标签已删除')
  deletingRow.value = null
  deleteOpen.value = false
}
</script>

<template>
  <DataPage
    eyebrow="P2 · 标签与人员"
    :title="t('menu.markers')"
    subtitle="标签档案的 Vue 首批 CRUD 示例：已接入统一布局、权限路由、设计 token 与可替换的 mock store；真实后端查询/导入导出将在 API 边界就绪后替换。"
  >
    <template #actions>
      <button class="ui-button" type="button" @click="resetFilters">
        <ReloadOutlined aria-hidden="true" />
        {{ t('common.reset') }}
      </button>
      <button class="ui-button ui-button--primary" type="button" @click="openCreate">
        <PlusOutlined aria-hidden="true" />
        新增标签
      </button>
    </template>

    <template #toolbar>
      <div class="filter-bar">
        <label class="filter-field">
          <span>关键词</span>
          <a-input
            v-model:value="filters.keyword"
            allow-clear
            placeholder="姓名 / 编号 / 证件号"
            style="width: 220px"
          >
            <template #prefix><SearchOutlined aria-hidden="true" /></template>
          </a-input>
        </label>
        <label class="filter-field">
          <span>组织</span>
          <a-select
            v-model:value="filters.organization"
            :options="organizationOptions"
            style="width: 186px"
            aria-label="按组织筛选"
          />
        </label>
        <label class="filter-field">
          <span>人员类别</span>
          <a-select
            v-model:value="filters.workType"
            :options="workTypeOptions"
            style="width: 146px"
            aria-label="按人员类别筛选"
          />
        </label>
      </div>
      <span class="result-count">共 <b>{{ filteredRows.length }}</b> 条标签 · 第 {{ page }} / {{ pageCount }} 页</span>
    </template>

    <div v-if="pagedRows.length" class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th style="width: 92px">编号</th>
            <th style="width: 172px">标签识别号</th>
            <th style="width: 104px">姓名</th>
            <th style="width: 70px">性别</th>
            <th>组织</th>
            <th style="width: 112px">人员类别</th>
            <th style="width: 110px">身份类型</th>
            <th style="width: 140px">联系电话</th>
            <th style="width: 148px">{{ t('common.actions') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in pagedRows" :key="row.id">
            <td class="cell-mono">{{ row.code }}</td>
            <td class="cell-mono">{{ row.identifyID }}</td>
            <td><strong>{{ row.name }}</strong></td>
            <td>{{ row.sex }}</td>
            <td>{{ row.organization }}</td>
            <td><span class="status-chip">{{ row.workType }}</span></td>
            <td>{{ row.personType }}</td>
            <td>{{ row.phoneNum || '—' }}</td>
            <td>
              <div class="cell-actions">
                <button class="link-button" type="button" @click="openEdit(row)">
                  <EditOutlined aria-hidden="true" /> {{ t('common.edit') }}
                </button>
                <button class="link-button link-button--danger" type="button" @click="askDelete(row)">
                  <DeleteOutlined aria-hidden="true" /> {{ t('common.delete') }}
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-else class="empty-state">
      <strong>{{ t('common.noData') }}</strong>
      <span>没有匹配当前筛选条件的标签，尝试重置筛选条件。</span>
      <button class="ui-button" type="button" @click="resetFilters">重置筛选</button>
    </div>

    <footer class="pager">
      <span>每页 {{ pageSize }} 条 · 当前演示数据保存在 Pinia（页面刷新后重置）</span>
      <div class="pager__actions">
        <button
          class="ui-button"
          type="button"
          :disabled="page <= 1"
          aria-label="上一页"
          @click="page -= 1"
        >
          上一页
        </button>
        <span class="pager__number">{{ page }} / {{ pageCount }}</span>
        <button
          class="ui-button"
          type="button"
          :disabled="page >= pageCount"
          aria-label="下一页"
          @click="page += 1"
        >
          下一页
        </button>
      </div>
    </footer>
  </DataPage>

  <a-modal
    v-model:open="editorOpen"
    :title="editorTitle"
    :width="720"
    :confirm-loading="saving"
    :mask-closable="false"
    :ok-text="t('common.save')"
    :cancel-text="t('common.cancel')"
    @ok="save"
  >
    <p class="modal-hint">IdentifyID 将自动左补 0 到 12 位并转为大写；真实接口接入后由前端校验 + 后端唯一性检查共同保证。</p>
    <a-form layout="vertical" class="marker-form">
      <div class="form-grid">
        <a-form-item label="姓名" required>
          <a-input v-model:value="draft.name" :maxlength="32" placeholder="请输入姓名" />
        </a-form-item>
        <a-form-item label="IdentifyID" required>
          <a-input v-model:value="draft.identifyID" :maxlength="12" placeholder="1-12 位十六进制" />
        </a-form-item>
        <a-form-item label="性别">
          <a-select v-model:value="draft.sex" :options="genderOptions" />
        </a-form-item>
        <a-form-item label="身份类型">
          <a-select v-model:value="draft.personType" :options="personTypeOptions" />
        </a-form-item>
        <a-form-item label="所属组织" required class="form-grid__full">
          <a-input v-model:value="draft.organization" :maxlength="64" placeholder="组织路径" />
        </a-form-item>
        <a-form-item label="人员类别">
          <a-input v-model:value="draft.workType" :maxlength="24" placeholder="工作人员 / 安保人员 等" />
        </a-form-item>
        <a-form-item label="联系电话">
          <a-input v-model:value="draft.phoneNum" :maxlength="20" placeholder="可选" />
        </a-form-item>
        <a-form-item label="证件号码">
          <a-input v-model:value="draft.idNumber" :maxlength="32" placeholder="可选" />
        </a-form-item>
        <a-form-item label="其他信息">
          <a-input v-model:value="draft.otherInfo" :maxlength="80" placeholder="可选" />
        </a-form-item>
      </div>
    </a-form>
    <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>
  </a-modal>

  <a-modal
    v-model:open="deleteOpen"
    title="删除标签"
    :width="420"
    :ok-text="t('common.delete')"
    :cancel-text="t('common.cancel')"
    ok-type="danger"
    @ok="confirmDelete"
  >
    <p>确定删除标签「{{ deletingRow?.name }}」（{{ deletingRow?.identifyID }}）吗？</p>
    <p class="modal-hint">生产环境应调用后端删除接口并重新拉取服务端分页，本示例仅更新本地演示 store。</p>
  </a-modal>
</template>

<style scoped>
.result-count {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  white-space: nowrap;
}

.result-count b {
  color: var(--color-primary-alt);
  font-family: var(--font-mono);
  font-weight: 600;
}

.modal-hint {
  margin: 0 0 14px;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: 1.7;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 16px;
}

.form-grid__full {
  grid-column: 1 / -1;
}

.form-error {
  margin: 0;
  padding: 9px 11px;
  border: 1px solid rgba(255, 92, 92, 0.4);
  border-radius: var(--radius-sm);
  background: rgba(255, 92, 92, 0.1);
  color: #ffc1c1;
  font-size: var(--fs-sm);
}

:deep(.ant-form-item) {
  margin-bottom: 13px;
}

:deep(.ant-form-item-label) {
  padding-bottom: 4px;
}

@media (max-width: 760px) {
  .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
