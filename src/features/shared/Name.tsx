/** The leading cell of a table: a main line with a quieter one below. */
export const Name = ({ main, sub }: { main: string; sub: string }) => (
  <span className="block min-w-0">
    <span className="block font-semibold break-words">{main}</span>
    <span className="block text-[13px] break-words text-muted">{sub}</span>
  </span>
)
