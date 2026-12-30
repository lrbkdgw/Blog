import { useEffect, useRef, useState } from 'react'
import { ChevronDown, List } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import type { TocItem } from '../lib/posts'

export function Toc({ items, mobileLabel }: { items: TocItem[]; mobileLabel?: string }) {
  const [activeId, setActiveId] = useState<string>('')
  const [expanded, setExpanded] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  const { search } = useLocation()

  useEffect(() => {
    if (items.length === 0) return
    const headings = items
      .map((i) => document.getElementById(i.id))
      .filter((el): el is HTMLElement => Boolean(el))
    if (headings.length === 0) return

    const onScroll = () => {
      const offset = 108
      let current = headings[0].id
      for (const h of headings) {
        if (h.getBoundingClientRect().top <= offset) current = h.id
        else break
      }
      // 滚到底部时高亮最后一项
      if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 40) {
        current = headings[headings.length - 1].id
      }
      setActiveId(current)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [items])

  useEffect(() => {
    const container = panel.current
    const current = container?.querySelector('[aria-current="location"]')
    if (!container || !current) return
    const bounds = container.getBoundingClientRect()
    const link = current.getBoundingClientRect()
    if (link.top < bounds.top) container.scrollTop += link.top - bounds.top
    if (link.bottom > bounds.bottom) container.scrollTop += link.bottom - bounds.bottom
  }, [activeId, expanded])

  if (items.length < 2) return null

  return (
    <nav aria-label={mobileLabel ?? '目录'} className={mobileLabel ? 'no-print min-w-0' : 'no-print hidden xl:block'}>
      {mobileLabel && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
          className="input flex items-center gap-2 lg:hidden"
        >
          <List size={16} className="text-brand-600 dark:text-brand-300" />
          {mobileLabel}
          <ChevronDown size={16} className={`ml-auto transition-transform ${expanded ? 'rotate-180' : ''}`} />
        </button>
      )}
      <div ref={panel} className={`sticky top-24 max-h-[calc(100vh-8rem)] overflow-y-auto pr-2 ${mobileLabel ? 'max-lg:mt-3 max-lg:max-h-[45vh]' : ''} ${mobileLabel && !expanded ? 'hidden lg:block' : ''}`}>
        <p className={`mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-400 ${mobileLabel ? 'max-lg:hidden' : ''}`}>
          <List size={13} />
          目录
        </p>
        <ul className="space-y-0.5 border-l border-ink-200/80 dark:border-white/10">
          {items.map((item) => (
            <li key={item.id}>
              <Link
                to={{ search, hash: item.id }}
                replace={!mobileLabel}
                aria-current={activeId === item.id ? 'location' : undefined}
                onClick={() => setExpanded(false)}
                className={`-ml-px block border-l-2 py-1 text-[13px] leading-snug transition-all duration-200 ${
                  activeId === item.id
                    ? 'border-brand-500 font-medium text-brand-600 dark:text-brand-300'
                    : 'border-transparent text-ink-400 hover:border-ink-300 hover:text-ink-700 dark:hover:text-ink-200'
                }`}
                style={{ paddingLeft: `${(item.level - 2) * 12 + 14}px` }}
              >
                {item.text}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  )
}
