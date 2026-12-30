import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CalendarDays, Check, ChevronDown, Clock, Search, Tags } from 'lucide-react'
import { usePosts } from '../lib/usePosts'
import { formatDate, getAllTags, getArchive, hasPublicDate, searchPosts } from '../lib/posts'

interface ArchiveFilterProps {
  label: '年份' | '标签'
  options: { name: string; count: number }[]
  selected: string[]
  onChange: (values: string[]) => void
}

function ArchiveFilter({ label, options, selected, onChange }: ArchiveFilterProps) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const panelId = useId()
  const isYear = label === '年份'
  const Icon = isYear ? CalendarDays : Tags
  const format = (name: string) => isYear ? name : `#${name}`
  // 旧链接中的标签或年份可能已不存在，仍允许单独取消勾选。
  const missing = selected.filter(name => !options.some(item => item.name === name))

  useEffect(() => {
    if (!open) return
    const closeOutside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [open])

  return (
    <div
      ref={root}
      className="relative min-w-0"
      onBlur={event => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
      onKeyDown={event => {
        if (open && event.key === 'Escape') {
          setOpen(false)
          trigger.current?.focus()
        }
      }}
    >
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={`按${label}筛选：${selected.join('、') || '全部'}`}
        onClick={() => setOpen(!open)}
        className={`input flex items-center gap-2 text-left hover:border-brand-400 ${open || selected.length ? 'border-brand-400 text-brand-700 dark:border-brand-400/60 dark:text-brand-300' : ''}`}
      >
        <Icon size={16} className="shrink-0 opacity-75" />
        <span className="min-w-0 flex-1 truncate">{selected.length ? format(selected[0]) : `所有${label}`}</span>
        {selected.length > 1 && (
          <span className="rounded-md bg-brand-500/10 px-1.5 text-xs font-medium">+{selected.length - 1}</span>
        )}
        <ChevronDown size={15} className={`shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div
          id={panelId}
          role="group"
          aria-label={label}
          className={`absolute top-full z-20 mt-2 w-60 max-w-[calc(100vw-3rem)] rounded-2xl border border-ink-200/80 bg-white p-1.5 text-sm shadow-xl shadow-ink-900/10 dark:border-white/10 dark:bg-ink-900 ${isYear ? 'left-0 sm:right-0 sm:left-auto' : 'right-0'}`}
        >
          <div className="flex items-center justify-between px-2.5 py-2 text-xs text-ink-500 dark:text-ink-300">
            <span>{label} · 多选</span>
            <button type="button" disabled={!selected.length} onClick={() => onChange([])}
              className="text-brand-700 hover:underline disabled:opacity-40 disabled:no-underline dark:text-brand-300">
              清空
            </button>
          </div>
          <div className="max-h-[min(18rem,45vh)] space-y-0.5 overflow-y-auto overscroll-contain">
            {[...options, ...missing.map(name => ({ name, count: 0 }))].map(({ name, count }) => {
              const checked = selected.includes(name)
              return (
                <label key={name} className={`flex cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2.5 transition-colors hover:bg-brand-500/10 ${checked ? 'bg-brand-500/10 text-brand-700 dark:text-brand-300' : 'text-ink-700 dark:text-ink-200'}`}>
                  <input
                    className="peer sr-only"
                    type="checkbox"
                    checked={checked}
                    onChange={() => onChange(checked ? selected.filter(value => value !== name) : [...selected, name])}
                  />
                  <span className="grid h-4 w-4 shrink-0 place-items-center rounded-[5px] border border-ink-300 text-white peer-checked:border-brand-600 peer-checked:bg-brand-600 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-400 peer-focus-visible:ring-offset-2">
                    {checked && <Check size={12} strokeWidth={3} />}
                  </span>
                  <span className="flex-1 break-all">{format(name)}</span>
                  <span className="text-xs tabular-nums text-ink-500 dark:text-ink-300">{count}</span>
                </label>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

export default function Archive() {
  const [posts] = usePosts()
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const years = useMemo(() => [...new Set(params.getAll('year').filter(Boolean))], [params])
  const tags = useMemo(() => [...new Set(params.getAll('tag').filter(Boolean))], [params])
  const tagOptions = useMemo(() => getAllTags(posts), [posts])
  const yearOptions = useMemo(() => getArchive(posts).map(group => ({
    name: group.year, count: group.posts.length,
  })), [posts])
  const groups = useMemo(() => {
    const matches = searchPosts(posts, query).filter(post => !tags.length || post.tags.some(tag => tags.includes(tag)))
    return getArchive(matches).filter(group => !years.length || years.includes(group.year))
  }, [posts, query, tags, years])
  const count = groups.reduce((sum, group) => sum + group.posts.length, 0)
  const filtering = Boolean(query || years.length || tags.length)

  function update(key: 'q' | 'year' | 'tag', values: string[]) {
    const next = new URLSearchParams(params)
    next.delete(key)
    values.forEach(value => { if (value) next.append(key, value) })
    setParams(next, { replace: key === 'q' })
  }

  return (
    <div className="container-page max-w-4xl pt-16" data-yield-list>
      <header className="animate-fade-up">
        <h1 className="font-serif text-3xl font-bold tracking-tight text-ink-900 sm:text-4xl dark:text-white">归档</h1>
        <div className="mt-2 flex min-h-7 items-center justify-between gap-3 text-sm text-ink-500 dark:text-ink-300">
          <p role="status">
            {filtering ? `找到 ${count} 篇，共 ${posts.length} 篇` : `共 ${posts.length} 篇文章，${tagOptions.length} 个标签`}
          </p>
          {filtering && (
            <button type="button" className="text-brand-700 hover:underline dark:text-brand-300" onClick={() => setParams({})}>
              清除筛选
            </button>
          )}
        </div>
      </header>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-[minmax(0,1fr)_10rem_12rem]">
        <label className="relative col-span-2 min-w-0 sm:col-span-1">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" />
          <input
            type="search"
            aria-label="搜索归档"
            value={query}
            onChange={event => update('q', [event.target.value])}
            placeholder="搜索标题、标签或正文…"
            className="input !pl-10"
          />
        </label>
        <ArchiveFilter label="年份" options={yearOptions} selected={years} onChange={values => update('year', values)} />
        <ArchiveFilter label="标签" options={tagOptions} selected={tags} onChange={values => update('tag', values)} />
      </div>

      <div className="mt-8 space-y-12" data-yield-list>
        {groups.length === 0 && <p className="py-16 text-center text-sm text-ink-400">没有匹配的文章</p>}

        {groups.map((group, gi) => (
          <section key={group.year} className="animate-fade-up" style={{ animationDelay: `${gi * 60}ms` }} data-yield-list>
            <div className="mb-4 flex items-baseline gap-3">
              <h2 className="font-mono text-2xl font-bold text-ink-900 dark:text-white">{group.year}</h2>
              <span className="text-xs text-ink-400">{group.posts.length} 篇</span>
              <span className="h-px flex-1 bg-gradient-to-r from-ink-200 to-transparent dark:from-white/10" />
            </div>

            <ul className="space-y-1" data-yield-list>
              {group.posts.map((post) => (
                <li key={post.slug}>
                  <Link
                    to={`/posts/${post.slug}`}
                    className="group flex items-baseline gap-4 rounded-xl px-3 py-2.5 transition hover:bg-ink-900/[.035] dark:hover:bg-white/[.05]"
                  >
                    <time className="w-14 shrink-0 font-mono text-xs text-ink-400">
                      {hasPublicDate(post) ? formatDate(post.date, 'short') : '—'}
                    </time>
                    <span className="min-w-0 flex-1 truncate text-[15px] text-ink-700 transition group-hover:text-brand-600 dark:text-ink-200 dark:group-hover:text-brand-300">
                      {post.title}
                    </span>
                    <span className="hidden shrink-0 items-center gap-1 text-xs text-ink-400 sm:flex">
                      <Clock size={11} />
                      {post.readingTime}′
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
