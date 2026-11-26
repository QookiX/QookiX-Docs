<template>
  <section id="changelog" class="section">
    <div class="container">
      <div class="section-head head-row">
        <h2>{{ $t('changelog.title') }}</h2>
        <div class="target-tabs">
          <button
            class="target-tab"
            :class="{ active: selectedTarget === 'desktop' }"
            @click="switchTarget('desktop')"
          >
            {{ $t('changelog.desktop') }}
          </button>
          <button
            class="target-tab"
            :class="{ active: selectedTarget === 'android' }"
            @click="switchTarget('android')"
          >
            {{ $t('changelog.android') }}
          </button>
        </div>
      </div>

      <div v-if="currentEntries.length" class="timeline">
        <div v-for="r in currentEntries" :key="`${selectedTarget}-${r.version}`" class="release fade-up">
          <div class="release-side">
            <div class="ver">{{ r.version }}</div>
            <div class="date">{{ r.date }}</div>
            <span
              class="status-tag"
              :class="{
                latest: !r.prerelease && r === currentEntries[0],
                prerelease: r.prerelease
              }"
            >
              {{ r.prerelease ? $t('changelog.prerelease') : (r === currentEntries[0] ? $t('changelog.latest') : $t('changelog.stable')) }}
            </span>
          </div>
          <div class="release-body">
            <ul v-if="r.items.length" class="changes">
              <li v-for="(c, i) in visibleItems(r)" :key="i" class="change">
                <span class="ctype" :class="`ctype--${c.type}`">{{ typeLabel(c.type) }}</span>
                <span class="ctext">{{ c.text }}</span>
              </li>
            </ul>
            <button
              v-if="r.items.length > COLLAPSE_LIMIT"
              class="expand-btn"
              @click="toggleExpand(r.version)"
            >
              {{ isExpanded(r.version) ? $t('changelog.collapse') : $t('changelog.expand', { count: r.items.length }) }}
            </button>
            <p v-else-if="!r.items.length" class="empty-body">{{ $t('changelog.empty') }}</p>
          </div>
        </div>
      </div>

      <div v-else-if="currentLoading" class="skeleton">
        <div v-for="n in 3" :key="n" class="skel-row">
          <div class="skel-side"><div class="skel-line w60" /><div class="skel-line w40" /></div>
          <div class="skel-card"><div class="skel-line w90" /><div class="skel-line w70" /><div class="skel-line w80" /></div>
        </div>
        <p class="skel-hint">{{ $t('changelog.loading') }}</p>
      </div>

      <div v-else class="fallback">
        <p>{{ $t('changelog.error') }}</p>
        <a class="btn btn-secondary" :href="activeRepoUrl + '/releases'" target="_blank" rel="noopener">{{ $t('download.goto_releases') }}</a>
      </div>

      <div v-if="currentEntries.length" class="more">
        <a :href="activeRepoUrl + '/releases'" class="history-link" target="_blank" rel="noopener">
          {{ $t('changelog.more') }}
          <ArrowRight :size="16" />
        </a>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ArrowRight } from 'lucide-vue-next'
import { useReleases, REPO_URL, ANDROID_REPO_URL, type GhRelease, type ChangelogEntry, type ChangeItem, formatDate } from '~/composables/useReleases'

const { fetchReleases, fetchAndroidReleases, fetchChangelog } = useReleases()
const { t } = useI18n()

type Target = 'desktop' | 'android'
const selectedTarget = ref<Target>('desktop')

const desktopEntries = ref<ChangelogEntry[]>([])
const androidEntries = ref<ChangelogEntry[]>([])
const desktopLoading = ref(true)
const androidLoading = ref(false)
let androidLoaded = false

const COLLAPSE_LIMIT = 12
const expandedMap = ref<Record<string, boolean>>({})

function expandKey(version: string) {
  return `${selectedTarget.value}-${version}`
}

function isExpanded(version: string) {
  return !!expandedMap.value[expandKey(version)]
}

function toggleExpand(version: string) {
  const k = expandKey(version)
  expandedMap.value[k] = !expandedMap.value[k]
}

function visibleItems(entry: ChangelogEntry) {
  if (isExpanded(entry.version) || entry.items.length <= COLLAPSE_LIMIT) return entry.items
  return entry.items.slice(0, COLLAPSE_LIMIT)
}

const currentEntries = computed(() => (selectedTarget.value === 'android' ? androidEntries.value : desktopEntries.value))
const currentLoading = computed(() => (selectedTarget.value === 'android' ? androidLoading.value : desktopLoading.value))
const activeRepoUrl = computed(() => (selectedTarget.value === 'android' ? ANDROID_REPO_URL : REPO_URL))

function extractChangelogSection(body: string): string {
  const lines = body.split('\n')
  const startIdx = lines.findIndex((l) => /^##\s*(更新日志|changelog|变更)/i.test(l.trim()))
  if (startIdx === -1) return body
  const section: string[] = []
  for (let i = startIdx + 1; i < lines.length; i++) {
    if (/^##\s+/.test(lines[i].trim())) break
    section.push(lines[i])
  }
  return section.join('\n')
}

function classifyType(text: string): ChangeItem['type'] {
  const lead = text.match(/^[^：:]+[：:]\s*(新增|新加|修复|修正|优化|改进|提升|移除|删除)/)
  const target = lead ? lead[1] : text
  const typeMap: Array<{ type: ChangeItem['type']; re: RegExp }> = [
    { type: 'new', re: /新增|新加|feature|add/i },
    { type: 'fix', re: /修复|修正|fix/i },
    { type: 'remove', re: /移除|删除|remove/i },
    { type: 'improve', re: /优化|改进|提升|update|change|refactor/i }
  ]
  for (const t of typeMap) {
    if (t.re.test(target)) return t.type
  }
  return 'improve'
}

function parseBody(body: string, version: string, date: string, prerelease?: boolean): ChangelogEntry {
  const items: ChangeItem[] = []
  const content = extractChangelogSection(body)
  for (const raw of content.split('\n')) {
    const line = raw.trim()
    if (!line || !/^(?:[-*]|\d+\.)\s+/.test(line)) continue
    const text = line
      .replace(/^(?:[-*]|\d+\.)\s+/, '')
      .replace(/^\[[^\]]*\]\s*/, '')
      .replace(/\*\*(.+?)\*\*/g, '$1')
      .trim()
    if (!text) continue
    items.push({ type: classifyType(text), text })
  }
  return { version, date, prerelease, items }
}

async function resolveEntries(list: GhRelease[], isAndroid = false): Promise<ChangelogEntry[]> {
  const recent = list.slice(0, 6)
  const results = await Promise.allSettled(
    recent.map(async (r) => {
      if (!isAndroid) {
        const cl = await fetchChangelog(r)
        if (cl && cl.items.length) return { ...cl, prerelease: r.prerelease }
      }
      return parseBody(r.body || '', r.tag_name, formatDate(r.published_at), r.prerelease)
    })
  )
  const out: ChangelogEntry[] = []
  results.forEach((res) => {
    if (res.status === 'fulfilled' && res.value && res.value.items.length) out.push(res.value)
  })
  return out
}

async function loadAndroidChangelog() {
  if (androidLoaded || androidLoading.value) return
  androidLoading.value = true
  try {
    const list = await fetchAndroidReleases()
    const out = await resolveEntries(list, true)
    if (out.length) androidEntries.value = out
    androidLoaded = true
  } catch {} finally {
    androidLoading.value = false
  }
}

function switchTarget(target: Target) {
  selectedTarget.value = target
  if (target === 'android') loadAndroidChangelog()
}

onMounted(async () => {
  try {
    const list = await fetchReleases()
    const out = await resolveEntries(list)
    if (out.length) desktopEntries.value = out
  } catch {} finally {
    desktopLoading.value = false
  }
})

function typeLabel(type: ChangeItem['type']) {
  return t(`changelog.types.${type}`)
}
</script>

<style scoped>
.head-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}
.target-tabs {
  display: inline-flex;
  gap: 6px;
  padding: 4px;
  border-radius: var(--radius);
  background: var(--tile);
}
.target-tab {
  padding: 8px 16px;
  border-radius: calc(var(--radius) - 2px);
  font-size: var(--fs-sm);
  font-weight: 500;
  color: var(--fg-muted);
  transition: background 200ms var(--ease), color 200ms var(--ease);
}
.target-tab:hover { color: var(--fg); }
.target-tab.active {
  background: var(--accent);
  color: var(--accent-contrast);
  font-weight: 600;
}

.timeline { display: flex; flex-direction: column; gap: 8px; }
.release {
  display: grid;
  grid-template-columns: 160px 1fr;
  gap: 8px;
  align-items: start;
}
@media (max-width: 720px) { .release { grid-template-columns: 1fr; } }

.release-side {
  background: var(--tile);
  border-radius: var(--radius);
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
@media (max-width: 720px) { .release-side { flex-direction: row; align-items: center; flex-wrap: wrap; gap: 8px; } }
.ver { font-size: 1.05rem; font-weight: 600; color: var(--fg); }
.date { font-size: var(--fs-sm); color: var(--fg-muted); }
.status-tag {
  align-self: flex-start;
  margin-top: 4px;
  font-size: var(--fs-xs);
  font-weight: 600;
  padding: 3px 8px;
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--fg-muted);
}
.status-tag.latest { background: var(--accent); color: var(--accent-contrast); }
.status-tag.prerelease { background: var(--surface); color: var(--accent); border: 1px solid var(--border); }

.release-body {
  background: var(--tile);
  border-radius: var(--radius);
  padding: 20px 24px;
}
.changes { display: flex; flex-direction: column; gap: 10px; }
.change { display: flex; align-items: flex-start; gap: 12px; }
.ctype {
  flex: none;
  font-size: var(--fs-xs);
  font-weight: 600;
  padding: 3px 8px;
  border-radius: var(--radius);
  margin-top: 1px;
}
.ctype--new { background: var(--success); color: var(--accent-contrast); }
.ctype--improve { background: var(--surface); color: var(--fg-muted); }
.ctype--fix { background: var(--accent); color: var(--accent-contrast); }
.ctype--remove { background: var(--surface); color: var(--fg-muted); }
.ctype--docs { background: var(--surface); color: var(--fg-muted); }
.ctext { font-size: var(--fs-body); color: var(--fg); line-height: 1.6; max-width: 60ch; }
@media (max-width: 480px) {
  .timeline { gap: 8px; }
  .release { gap: 8px; }
  .changes { gap: 8px; }
  .change { gap: 8px; }
  .ctext { font-size: var(--fs-xs); }
  .release-body { padding: 16px 18px; }
}
.empty-body { color: var(--fg-muted); font-size: var(--fs-body); }
.expand-btn {
  margin-top: 14px;
  padding: 6px 12px;
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--accent);
  font-size: var(--fs-sm);
  font-weight: 500;
  transition: background 200ms var(--ease), color 200ms var(--ease);
}
.expand-btn:hover {
  background: var(--accent);
  color: var(--accent-contrast);
}

.skeleton { display: flex; flex-direction: column; gap: 8px; }
.skel-row { display: grid; grid-template-columns: 160px 1fr; gap: 8px; }
@media (max-width: 720px) { .skel-row { grid-template-columns: 1fr; } }
.skel-side, .skel-card { display: flex; flex-direction: column; gap: 10px; padding: 18px; border-radius: var(--radius); background: var(--tile); }
.skel-line { height: 12px; border-radius: 6px; background: var(--surface); }
.w40 { width: 40%; } .w60 { width: 60%; } .w70 { width: 70%; } .w80 { width: 80%; } .w90 { width: 90%; }
.skel-hint { text-align: center; color: var(--fg-subtle); font-size: var(--fs-sm); margin-top: 8px; }

.fallback { display: flex; flex-direction: column; align-items: center; gap: 16px; padding: 40px; text-align: center; color: var(--fg-muted); }

.more { margin-top: 24px; }
.history-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--fg-muted);
  font-size: var(--fs-sm);
  font-weight: 500;
  transition: color 200ms var(--ease);
}
.history-link:hover { color: var(--accent); }
</style>