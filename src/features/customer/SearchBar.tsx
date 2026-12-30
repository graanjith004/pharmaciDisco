import { memo, useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useDebounced } from '../../hooks'
import { shopApi } from './api'
import { BASE, ProductImage, RxBadge, useClickOutside } from './parts'
import { formatINR, highlightParts } from './utils'

const MIN_CHARS = 2

function Highlight({ text, query }: { text: string; query: string }) {
  return <>{highlightParts(text, query).map((part, i) => (part.hit ? <mark key={i}>{part.text}</mark> : <span key={i}>{part.text}</span>))}</>
}

/** Shows matching tablets while the customer types, by brand or salt. */
function SearchBar() {
  const navigate = useNavigate()
  const [sp] = useSearchParams()
  const urlQ = sp.get('q') ?? ''
  const [text, setText] = useState(urlQ)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const boxRef = useRef<HTMLDivElement>(null) // click-outside closes the list
  const inputRef = useRef<HTMLInputElement>(null) // focus and blur without re-rendering
  const listId = useId()

  useEffect(() => setText(urlQ), [urlQ]) // keep the box in step with Back/Forward

  const term = useDebounced(text.trim(), 250) // one request per pause, not per key
  const { data: hits = [], isFetching } = shopApi.useSuggestQuery(term, { skip: term.length < MIN_CHARS })
  const showList = open && term.length >= MIN_CHARS
  useClickOutside(boxRef, () => setOpen(false), open)

  const goToResults = () => {
    const q = text.trim()
    setOpen(false)
    inputRef.current?.blur()
    navigate(q ? `${BASE}?q=${encodeURIComponent(q)}` : BASE)
  }
  const openProduct = (id: string) => { setOpen(false); navigate(`${BASE}/product/${id}`) }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((i) => Math.min(i + 1, hits.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(i - 1, -1)) }
    else if (e.key === 'Enter') {
      e.preventDefault()
      if (showList && active >= 0 && hits[active]) openProduct(hits[active].id)
      else goToResults()
    } else if (e.key === 'Escape') setOpen(false)
  }

  return (
    <div className="mc-search" ref={boxRef}>
      <form role="search" onSubmit={(e) => { e.preventDefault(); goToResults() }}>
        <label htmlFor="mc-search" className="sr-only">Search medicines</label>
        <input id="mc-search" ref={inputRef} type="search" autoComplete="off" placeholder="Search medicines, salts or health needs"
          value={text} role="combobox" aria-expanded={showList} aria-controls={listId}
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          onChange={(e) => { setText(e.target.value); setOpen(true); setActive(-1) }}
          onFocus={() => setOpen(true)} onKeyDown={onKeyDown} />
      </form>
      {showList && (
        <ul className="mc-suggest" id={listId} role="listbox">
          {hits.length === 0 && !isFetching && <li className="mc-suggest-empty">No medicines match “{term}”</li>}
          {hits.map((h, i) => (
            <li key={h.id} id={`${listId}-${i}`} role="option" aria-selected={i === active} className={i === active ? 'active' : ''}
              onMouseDown={(e) => e.preventDefault()} onClick={() => openProduct(h.id)}>
              <ProductImage src={h.photo} alt="" size={40} />
              <span className="mc-suggest-text">
                <span className="mc-suggest-name"><Highlight text={h.name} query={term} /> {h.rxRequired && <RxBadge />}</span>
                <span className="mc-suggest-salt"><Highlight text={h.salt} query={term} /> · {h.strength}</span>
              </span>
              <span className="mc-suggest-price">{h.inStock ? formatINR(h.price) : 'Out of stock'}</span>
            </li>
          ))}
          {hits.length > 0 && (
            <li className="mc-suggest-all" onMouseDown={(e) => e.preventDefault()} onClick={goToResults}>See all results for “{term}”</li>
          )}
        </ul>
      )}
    </div>
  )
}

export default memo(SearchBar)
