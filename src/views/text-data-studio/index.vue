<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { Icon } from '@iconify/vue'
import { useClipboard } from '@vueuse/core'
import { transform, type Options } from './logic'
const input = ref('An|Hà Nội|Dev\nBình|Bắc Ninh|Design\nAn|Hà Nội|Dev\nChi|Đà Nẵng|Dev')
const options = reactive<Options>({
  extract: false,
  separator: '|',
  start: 1,
  end: 2,
  trim: true,
  skipBlank: true,
  dedupe: true,
  insensitive: false,
  sort: 'none',
})
const error = computed(() =>
  input.value.length > 2_000_000
    ? 'Dữ liệu vượt giới hạn 2 MB.'
    : options.extract &&
        (!options.separator ||
          !Number.isInteger(options.start) ||
          !Number.isInteger(options.end) ||
          options.start < 1 ||
          options.end < options.start)
      ? 'Kiểm tra dấu phân cách và khoảng cột (bắt đầu từ 1).'
      : '',
)
const result = computed(() =>
  error.value
    ? transform('', options)
    : transform(input.value, {
        ...options,
        separator: options.separator === '\\t' ? '\t' : options.separator,
      }),
)
const { copy, copied, isSupported } = useClipboard()
async function load(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (file && file.size <= 2_000_000) input.value = await file.text()
}
function download() {
  const url = URL.createObjectURL(
    new Blob([result.value.text], { type: 'text/plain;charset=utf-8' }),
  )
  const link = document.createElement('a')
  link.href = url
  link.download = 'text-data.txt'
  link.click()
  URL.revokeObjectURL(url)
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
      <p class="mt-8 font-display text-xs tracking-widest text-accent-coral">// DEV TOOLS · 02</p>
      <h1 class="mt-2 font-display text-4xl font-bold md:text-6xl">Text Data Studio</h1>
      <p class="mt-3 text-sm text-text-secondary">
        Xử lý danh sách nhiều dòng ngay trên trình duyệt. Không tải dữ liệu lên máy chủ.
      </p>
      <section class="mt-8 border border-border-default bg-bg-surface p-4">
        <h2 class="mb-4 font-display text-lg">
          <span class="text-accent-coral">//</span> Quy tắc xử lý
        </h2>
        <div class="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <label class="option"
            ><input v-model="options.trim" type="checkbox" /> Xóa khoảng trắng đầu/cuối</label
          >
          <label class="option"
            ><input v-model="options.skipBlank" type="checkbox" /> Bỏ dòng trống</label
          >
          <label class="option"
            ><input v-model="options.dedupe" type="checkbox" /> Lọc dòng trùng</label
          >
          <label class="option"
            ><input v-model="options.insensitive" :disabled="!options.dedupe" type="checkbox" />
            Không phân biệt hoa/thường</label
          >
          <label class="option"
            ><input v-model="options.extract" type="checkbox" /> Cắt theo cột</label
          >
          <label class="option"
            >Sắp xếp
            <select v-model="options.sort" class="field">
              <option value="none">Giữ nguyên</option>
              <option value="asc">A → Z</option>
              <option value="desc">Z → A</option>
            </select></label
          >
        </div>
        <div v-if="options.extract" class="mt-4 grid gap-3 sm:grid-cols-3">
          <label class="text-sm"
            >Dấu phân cách<input
              v-model="options.separator"
              class="field mt-1 w-full"
              placeholder="| hoặc \t"
          /></label>
          <label class="text-sm"
            >Từ cột<input
              v-model.number="options.start"
              type="number"
              min="1"
              class="field mt-1 w-full"
          /></label>
          <label class="text-sm"
            >Đến cột<input
              v-model.number="options.end"
              type="number"
              min="1"
              class="field mt-1 w-full"
          /></label>
        </div>
        <p v-if="error" role="alert" class="mt-3 text-sm text-accent-coral">{{ error }}</p>
      </section>
      <div class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div
          v-for="item in [
            { label: 'Dòng đầu vào', value: result.inputCount },
            { label: 'Dòng kết quả', value: result.outputCount },
            { label: 'Trùng lặp', value: result.duplicates },
            { label: 'Bỏ qua', value: result.skipped },
          ]"
          :key="item.label"
          class="border border-border-default bg-bg-surface p-3"
        >
          <p class="text-xs text-text-secondary">{{ item.label }}</p>
          <p class="mt-1 font-display text-2xl text-accent-amber">{{ item.value }}</p>
        </div>
      </div>
      <div class="mt-4 grid gap-4 md:grid-cols-2">
        <section class="min-w-0 border border-border-default bg-bg-surface p-4">
          <h2 class="mb-3 font-display text-lg">
            <span class="text-accent-amber">//</span> Dữ liệu gốc
          </h2>
          <div class="mb-3 flex flex-wrap gap-2">
            <label class="btn cursor-pointer"
              >Mở tệp TXT/CSV<input
                type="file"
                accept=".txt,.csv,.tsv,text/plain,text/csv"
                class="sr-only"
                @change="load" /></label
            ><button class="btn" @click="input = ''">Xóa</button>
          </div>
          <textarea
            v-model="input"
            aria-label="Dữ liệu gốc"
            spellcheck="false"
            class="field h-80 w-full resize-y font-mono"
          />
        </section>
        <section class="min-w-0 border border-border-default bg-bg-surface p-4">
          <h2 class="mb-3 font-display text-lg"><span class="text-accent-sky">//</span> Kết quả</h2>
          <div class="mb-3 flex flex-wrap gap-2">
            <button class="btn" :disabled="!!error || !isSupported" @click="copy(result.text)">
              <Icon icon="lucide:copy" class="inline" />
              {{ copied ? 'Đã sao chép' : 'Sao chép' }}</button
            ><button class="btn" :disabled="!!error" @click="download">
              <Icon icon="lucide:download" class="inline" /> Tải TXT
            </button>
          </div>
          <textarea
            :value="result.text"
            readonly
            aria-label="Kết quả"
            class="field h-80 w-full resize-y font-mono"
          />
        </section>
      </div>
      <p class="mt-4 text-xs text-text-secondary">
        Tách cột theo dấu phân cách thuần văn bản; không hỗ trợ CSV có dấu nháy bao trường chứa dấu
        phân cách.
      </p>
      <footer class="mt-8 text-xs text-text-secondary">
        Phát triển bởi Nguyễn Thế Lợi ·
        <a href="https://github.com/lowji194" class="text-accent-sky">lowji194</a>
      </footer>
    </div>
  </main>
</template>
<style scoped>
.field {
  border: 1px solid var(--color-border-default);
  background: var(--color-bg-deep);
  padding: 0.6rem;
  color: var(--color-text-primary);
  outline: none;
}
.field:focus {
  border-color: var(--color-accent-coral);
}
.option {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}
.option input {
  accent-color: var(--color-accent-coral);
}
.btn {
  border: 1px solid var(--color-border-default);
  padding: 0.5rem 0.75rem;
  font-size: 0.75rem;
}
.btn:hover {
  border-color: var(--color-accent-coral);
}
.btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
</style>
