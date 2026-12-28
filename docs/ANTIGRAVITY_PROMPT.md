# Prompt for Antigravity

Open this repository in Antigravity, fill in the two lines in angle brackets, and paste everything below the line.

---

**Act as** a senior React and TypeScript engineer who writes small, reusable, accessible components.

**Request:** Connect this existing front end to my real REST API, and keep all three workspaces (admin, tenant, staff) working.

- API base URL: `<https://...>`
- API docs or Swagger link: `<link>`

Work in this order:

1. Read `README.md`, `docs/API.md`, `src/api/api.ts` and `src/api/types.ts` before changing anything.
2. Compare my API with `docs/API.md`. Show me a table of every difference in path, field name, status code and paging. Wait for my OK.
3. Set `VITE_API_URL` in `.env`. Map any differences in `src/api/api.ts` using `query` and `transformResponse`. Do not change screens to fit the API.
4. Run the app and test each role in the browser: sign in, list, search, filter, page, create, edit, deactivate, delete, make a sale, sign out.
5. Give me a list of what passed, what failed, and what the API is missing.

**Terms**

- Keep the stack: React, TypeScript, Redux Toolkit with RTK Query, React Router, Tailwind. Do not add a package without asking.
- Reuse `ResourceTable`, `FormDrawer`, `StatCard`, `Button` and `Badge`. Do not create a second version of any of them.
- Use the colour tokens in `src/index.css`. No hard-coded colours in new screens.
- Server data lives in RTK Query. Redux slices are only for session, UI and cart. Do not fetch inside `useEffect`.
- Define table columns outside components so rows stay memoised. Load each role's screens lazily.
- Every screen needs loading, empty and error states, must work at 375px wide and by keyboard, and must look right in light and dark themes.
- Do not use any paid API or AI service, including the Gemini API. Do not put secrets in the front end: anything named `VITE_` is public.
- Keep the demo backend working when `VITE_API_URL` is empty.
- `npm test` and `npm run build` must pass before you say you are done.
