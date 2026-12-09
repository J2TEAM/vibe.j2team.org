<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { Icon } from '@iconify/vue'
import { useClipboard } from '@vueuse/core'
import { flatten, jsonPath, pointer, type JsonValue, type NodeRow } from './logic'

const example = JSON.stringify(
  {
    user: {
      name: 'Nguyễn Thế Lợi',
      roles: ['developer', 'editor'],
      'profile.url': 'https://example.com',
    },
    active: true,
    count: 3,
  },
  null,
  2,
)
const source = ref(example)
const query = ref('')
const selected = shallowRef<NodeRow | null>(null)
const collapsed = ref(new Set<string>())
const { copy, copied, isSupported } = useClipboard()
const parsed = computed(() => {
  try {
    if (!source.value.trim()) return { error: 'Nhập JSON để bắt đầu.', rows: [] }
    if (source.value.length > 2_000_000) return { error: 'JSON vượt giới hạn 2 MB.', rows: [] }
    return { error: '', rows: flatten(JSON.parse(source.value) as JsonValue) }
  } catch {
    return { error: 'JSON không hợp lệ. Kiểm tra dấu ngoặc, dấu phẩy và dấu nháy.', rows: [] }
  }
})
watch(source, () => {
  selected.value = null
  collapsed.value = new Set()
})
const visible = computed(() => {
  const q = query.value.trim().toLowerCase()
  return parsed.value.rows
    .filter((row) =>
      q
        ? jsonPath(row.path).toLowerCase().includes(q)
        : !row.path.some((_, i) => collapsed.value.has(jsonPath(row.path.slice(0, i)))),
    )
    .slice(0, 1500)
})
function toggle(row: NodeRow) {
  const path = jsonPath(row.path)
  if (collapsed.value.has(path)) collapsed.value.delete(path)
  else collapsed.value.add(path)
}
function preview(row: NodeRow): string {
  if (Array.isArray(row.value)) return '[' + row.value.length + ' phần tử]'
  if (row.value !== null && typeof row.value === 'object')
    return '{' + Object.keys(row.value).length + ' khóa}'
  return JSON.stringify(row.value)
}
async function loadFile(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (file && file.size <= 2_000_000) source.value = await file.text()
}
function format() {
  if (!parsed.value.error) source.value = JSON.stringify(JSON.parse(source.value), null, 2)
}
</script>

<template>
  <main class="min-h-screen bg-bg-deep px-4 py-10 text-text-primary md:px-6">
    <div class="mx-auto max-w-5xl animate-fade-up">
      <RouterLink
        to="/"
        class="inline-flex items-center gap-2 text-sm text-accent-sky hover:text-accent-coral"
        ><Icon icon="lucide:arrow-left" /> Về trang chủ</RouterLink
      >
      <p class="mt-8 font-display text-xs tracking-widest text-accent-coral">// DEV TOOLS · 01</p>
      <h1 class="mt-2 font-display text-4xl font-bold md:text-6xl">JSONPath Explorer</h1>
      <p class="mt-3 text-sm text-text-secondary">
        Tìm đường dẫn đến từng giá trị trong JSON. Xử lý hoàn toàn trên thiết bị, không gửi dữ liệu
        lên máy chủ.
      </p>
      <div class="mt-8 grid gap-4 md:grid-cols-2">
        <section class="min-w-0 border border-border-default bg-bg-surface p-4">
          <h2 class="mb-4 font-display text-lg">
            <span class="text-accent-coral">//</span> JSON đầu vào
          </h2>
          <div class="mb-3 flex flex-wrap gap-2 text-xs">
            <button class="btn" @click="source = example">Dữ liệu mẫu</button>
            <button class="btn" :disabled="!!parsed.error" @click="format">Định dạng</button>
            <label class="btn cursor-pointer"
              >Mở tệp<input
                type="file"
                accept=".json,application/json"
                class="sr-only"
                @change="loadFile"
            /></label>
            <button class="btn" @click="source = ''">Xóa</button>
          </div>
          <textarea
            v-model="source"
            aria-label="JSON đầu vào"
            spellcheck="false"
            class="h-96 w-full resize-y border border-border-default bg-bg-deep p-3 font-mono text-sm focus:border-accent-coral focus:outline-none"
          />
          <p v-if="parsed.error" class="mt-2 text-sm text-accent-coral" role="alert">
            {{ parsed.error }}
          </p>
          <p v-else class="mt-2 text-xs text-text-secondary">
            {{ parsed.rows.length }} nút · JSON hợp lệ
          </p>
        </section>
        <section class="min-w-0 border border-border-default bg-bg-surface p-4">
          <h2 class="mb-4 font-display text-lg">
            <span class="text-accent-amber">//</span> Cây dữ liệu
          </h2>
          <input
            v-model="query"
            aria-label="Tìm đường dẫn"
            placeholder="Tìm khóa hoặc đường dẫn..."
            class="mb-3 w-full border border-border-default bg-bg-deep p-2 text-sm focus:border-accent-coral focus:outline-none"
          />
          <div class="h-96 overflow-auto border border-border-default bg-bg-deep p-2">
            <div
              v-for="row in visible"
              :key="jsonPath(row.path)"
              class="flex min-w-max items-center gap-1 text-sm"
              :style="{ paddingLeft: Math.min(row.depth, 20) * 14 + 'px' }"
            >
              <button
                v-if="row.expandable"
                class="p-1 text-accent-amber"
                :aria-label="(collapsed.has(jsonPath(row.path)) ? 'Mở ' : 'Thu gọn ') + row.key"
                @click="toggle(row)"
              >
                <Icon
                  :icon="
                    collapsed.has(jsonPath(row.path))
                      ? 'lucide:chevron-right'
                      : 'lucide:chevron-down'
                  "
                />
              </button>
              <span v-else class="w-6" />
              <button
                class="flex items-center gap-3 px-1 py-2 text-left hover:bg-bg-elevated"
                :class="
                  selected && jsonPath(selected.path) === jsonPath(row.path)
                    ? 'text-accent-coral'
                    : 'text-accent-sky'
                "
                @click="selected = row"
              >
                <span class="font-mono">{{ row.key }}</span
                ><span class="max-w-64 truncate text-text-secondary">{{ preview(row) }}</span>
              </button>
            </div>
            <p v-if="!visible.length" class="p-3 text-sm text-text-secondary">
              Không có nút phù hợp.
            </p>
          </div>
          <p class="mt-2 text-xs text-text-secondary">
            Hiển thị tối đa 1.500 nút; tìm kiếm để lọc sâu hơn (tối đa 20.000 nút).
          </p>
        </section>
      </div>
      <section v-if="selected" class="mt-4 border border-border-default bg-bg-surface p-4">
        <h2 class="mb-4 font-display text-lg"><span class="text-accent-sky">//</span> Kết quả</h2>
        <div
          v-for="item in [
            { label: 'JSONPath', value: jsonPath(selected.path) },
            { label: 'JSON Pointer (RFC 6901)', value: pointer(selected.path) },
            { label: 'Giá trị', value: JSON.stringify(selected.value, null, 2) },
          ]"
          :key="item.label"
          class="mb-3 border border-border-default bg-bg-deep p-3"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs text-text-secondary">{{ item.label }}</span
            ><button class="btn" :disabled="!isSupported" @click="copy(item.value)">
              <Icon icon="lucide:copy" class="inline" /> Sao chép
            </button>
          </div>
          <pre
            class="mt-2 max-h-48 overflow-auto whitespace-pre-wrap break-all font-mono text-sm text-accent-sky"
            >{{ item.value || '(đường dẫn gốc)' }}</pre
          >
        </div>
        <p v-if="copied" role="status" class="text-sm text-accent-amber">Đã sao chép.</p>
      </section>
      <footer class="mt-8 text-xs text-text-secondary">
        Phát triển bởi Nguyễn Thế Lợi ·
        <a href="https://github.com/lowji194" class="text-accent-sky">lowji194</a>
      </footer>
    </div>
  </main>
</template>
<style scoped>
.btn {
  border: 1px solid var(--color-border-default);
  padding: 0.5rem 0.75rem;
  transition: border-color 0.2s;
}
.btn:hover {
  border-color: var(--color-accent-coral);
}
.btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
</style>
