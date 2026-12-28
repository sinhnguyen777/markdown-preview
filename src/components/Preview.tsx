import { forwardRef, useEffect, useId, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import rehypeHighlight from 'rehype-highlight'
import mermaid from 'mermaid'


function Mermaid({ code, dark }: { code: string; dark: boolean }) {
  const id = 'm' + useId().replace(/:/g, '')
  const [svg, setSvg] = useState('')
  const [err, setErr] = useState('')

  useEffect(() => {
    let alive = true
    mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: dark ? 'dark' : 'default' })
    mermaid
      .render(id, code)
      .then((r) => alive && (setSvg(r.svg), setErr('')))
      .catch((e) => {
        document.getElementById('d' + id)?.remove()
        alive && setErr(String(e?.message ?? e))
      })
    return () => {
      alive = false
    }
  }, [code, id, dark])

  if (err) return <pre className="mermaid-error">{err}</pre>
  return <div className="mermaid" dangerouslySetInnerHTML={{ __html: svg }} />
}

type Props = { content: string; zoom: number; dark: boolean }

const Preview = forwardRef<HTMLDivElement, Props>(({ content, zoom, dark }, ref) => (
  <div className="preview-scroll">
    <div ref={ref} className="markdown-body" style={{ zoom }}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex, [rehypeHighlight, { detect: false, ignoreMissing: true }]]}
        components={{
          code({ className, children, ...rest }) {
            if (/language-mermaid/.test(className ?? '')) {
              return <Mermaid code={String(children).replace(/\n$/, '')} dark={dark} />
            }
            return (
              <code className={className} {...rest}>
                {children}
              </code>
            )
          },
          pre({ children }) {
            // Mermaid không cần khung <pre>
            const child = Array.isArray(children) ? children[0] : children
            const cls = (child as { props?: { className?: string } } | undefined)?.props?.className ?? ''
            if (/language-mermaid/.test(cls)) return <>{children}</>
            return <pre>{children}</pre>
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  </div>
))

export default Preview
