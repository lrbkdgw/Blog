import { useEffect } from 'react'
import { BookOpen, Compass, Github, PenLine, Settings } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import aboutRaw from '/content/about.md?raw'
import syntax from '/content/syntax.md?raw'
import { Markdown } from '../components/Markdown'
import { Toc } from '../components/Toc'
import { siteConfig } from '../lib/config'
import { parseFrontmatter } from '../lib/frontmatter'
import { extractToc } from '../lib/posts'
import { OFFLINE } from '../lib/runtime'

const { data, content: intro } = parseFrontmatter(aboutRaw)
const introToc = extractToc(intro)
const syntaxToc = extractToc(syntax)
const sections = [
  { label: '介绍', to: '/about', icon: Compass },
  { label: '语法手册', to: '/about?tab=syntax', icon: BookOpen },
]

export default function About() {
  const { search, hash, key } = useLocation()
  const navigate = useNavigate()
  let anchor = hash.slice(1)
  try {
    anchor = decodeURIComponent(anchor)
  } catch {
    // 忽略外部链接中不完整的百分号编码。
  }
  // 兼容拆分前收藏的手册和小节链接。
  const manual = new URLSearchParams(search).get('tab') === 'syntax'
    || anchor === 'markdown-语法手册' || syntaxToc.some(item => item.id === anchor)
  const items = manual ? syntaxToc : introToc
  const current = sections[manual ? 1 : 0]
  const { social } = siteConfig

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const target = anchor ? document.getElementById(anchor) : null
      if (target) target.scrollIntoView({ behavior: 'smooth' })
      else window.scrollTo(0, 0)
    })
    return () => cancelAnimationFrame(frame)
  }, [anchor, manual, key])

  return (
    <div className="container-page pt-10 sm:pt-14" data-yield-list>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-3xl font-bold tracking-tight text-ink-900 dark:text-white">
          {typeof data.title === 'string' ? data.title : '博客帮助中心'}
        </h1>
        <div className="no-print flex items-center gap-2">
          <Link to="/settings" className="btn-outline h-9 px-3 text-sm">
            <Settings size={15} />个性化设置
          </Link>
          <Link to="/admin/new" className="btn-primary h-9 px-3 text-sm">
            <PenLine size={15} />{OFFLINE ? '本机创作' : '在线创作'}
          </Link>
        </div>
      </header>
      <nav aria-label="帮助分类" className="mt-5 flex gap-7 border-b border-ink-200 dark:border-white/15">
        {sections.map(({ label, to, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            aria-current={current.to === to ? 'page' : undefined}
            className={`-mb-px flex items-center gap-2 border-b-2 px-1 py-3 font-semibold transition-colors ${
              current.to === to
                ? 'border-brand-500 text-brand-700 dark:text-brand-300'
                : 'border-transparent text-ink-500 hover:text-brand-600 dark:text-ink-400 dark:hover:text-brand-300'
            }`}
          >
            <Icon size={18} />{label}
          </Link>
        ))}
      </nav>
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-10" data-yield-list>
        <Toc key={current.to} items={items} mobileLabel={current.label + '目录'} />
        <article
          className="min-w-0 [overflow-wrap:anywhere] [&_.prose]:max-w-none"
          data-yield-list
          onClick={event => {
            // 单文件版的第一层 # 由 HashRouter 使用。
            if (!OFFLINE || !(event.target instanceof Element)) return
            const href = event.target.closest('a')?.getAttribute('href')
            if (event.target.closest('.prose') && href?.startsWith('#')) {
              event.preventDefault()
              navigate(current.to + href)
            }
          }}
        >
          <Markdown content={manual ? syntax : intro} />
          <footer className="no-print mt-10 flex flex-wrap items-center gap-4 border-t border-ink-200 pt-5 text-sm text-ink-600 dark:border-white/15 dark:text-ink-300">
            <Link to="/" className="hover:underline">浏览首页</Link>
            <Link to="/archive" className="hover:underline">文章归档</Link>
            {!OFFLINE && social.github && (
              <a href={social.github} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">
                <Github size={14} />GitHub
              </a>
            )}
            <Link to={manual ? '/about' : '/about?tab=syntax'} className="ml-auto font-semibold text-brand-600 dark:text-brand-300">
              {manual ? '返回介绍' : '查阅语法手册'}
            </Link>
          </footer>
        </article>
      </div>
    </div>
  )
}
