import { useState } from 'react'
import { Check, Clipboard, Search } from 'lucide-react'
import { Highlight, themes } from 'prism-react-renderer'
import type { SourceFile } from '../types'

interface CodeViewerProps {
  source: SourceFile
}

export function CodeViewer({ source }: CodeViewerProps) {
  const [query, setQuery] = useState('')
  const [copied, setCopied] = useState(false)

  async function copySource() {
    try {
      await navigator.clipboard.writeText(source.content)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="source-viewer">
      <div className="source-toolbar">
        <label className="source-search">
          <Search size={15} aria-hidden="true" />
          <span className="sr-only">Search source code</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
            placeholder="Search this file"
          />
        </label>
        <button className="quiet-button" type="button" onClick={copySource}>
          {copied ? <Check size={15} /> : <Clipboard size={15} />}
          {copied ? 'Copied' : 'Copy source'}
        </button>
      </div>
      <div className="source-provenance">
        <span className="mono">{source.path}</span>
        <span>Local Rust source · Phase 02</span>
      </div>
      <div className="source-code-scroll">
        <Highlight theme={themes.vsDark} code={source.content} language="rust">
          {({ className, style, tokens, getLineProps, getTokenProps }) => (
            <pre className={`${className} source-code`} style={style}>
              {tokens.map((line, lineIndex) => {
                const lineText = line.map((token) => token.content).join('')
                const matches = query.length > 0 && lineText.toLowerCase().includes(query.toLowerCase())

                return (
                  <div
                    {...getLineProps({ line, key: lineIndex })}
                    className={`source-line ${matches ? 'source-line--match' : ''}`}
                    key={lineIndex}
                  >
                    <span className="source-line__number" aria-hidden="true">
                      {lineIndex + 1}
                    </span>
                    <span className="source-line__content">
                      {line.map((token, tokenIndex) => (
                        <span {...getTokenProps({ token, key: tokenIndex })} key={tokenIndex} />
                      ))}
                    </span>
                  </div>
                )
              })}
            </pre>
          )}
        </Highlight>
      </div>
    </div>
  )
}
