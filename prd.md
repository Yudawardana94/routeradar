# routeradar — Product Requirements Document

**Version:** 1.0.0-draft  
**Date:** April 2026  
**Status:** Draft — Pending Review  
**Scope:** Phase 1 — Express.js only  

---

## Document Purpose

This document is the single source of truth for routeradar. It is written to be consumed directly by Claude as working context when scaffolding code, generating issues, writing tests, or making architectural decisions. Every section is structured so that Claude can extract concrete, actionable information without ambiguity.

When referencing this PRD, Claude should:
- Treat all **Must Have** requirements as non-negotiable for Phase 1
- Treat all **Should Have** requirements as expected in Phase 1 unless time-constrained
- Treat all **Could Have** requirements as optional stretch goals
- Never implement Phase 2 features unless explicitly asked
- Always default to the architectural decisions in Section 6 when writing code

---

## 1. Product Overview

### 1.1 One-Line Definition

routeradar is a globally-installed npm CLI that scans an Express.js codebase and instantly serves a clean, browsable API documentation UI at localhost — zero configuration required.

### 1.2 Problem

Developers building Express.js backends have no fast, local way to see their full API surface. Existing options all require effort:

- **swagger-jsdoc** requires annotating every route with JSDoc `@swagger` blocks
- **Postman collections** must be maintained separately from the code
- **Swagger UI / Redoc** require an OpenAPI spec to already exist
- **Reading the source** is slow, error-prone, and inaccessible to non-backend teammates

There is no tool that works out of the box on any Express project, with no setup, no annotations, and no config files.

### 1.3 Solution

routeradar solves this by:

1. Traversing the repository and parsing every `.js` and `.ts` file with an AST parser
2. Extracting all Express route definitions — paths, HTTP methods, middleware, parameters, JSDoc
3. Starting a local web server and opening a polished UI in the browser
4. Doing all of the above in under 5 seconds, on any Express project, with one command

### 1.4 Elevator Pitch

```
npm install -g routeradar
routeradar ./my-express-api
# → opens http://localhost:4000 with every route documented
```

### 1.5 Target Users

| User | Context | Primary Need |
|---|---|---|
| Backend developer | Building the API | Quick self-review, spot missing routes |
| Frontend developer | Consuming the API | Reference for available endpoints |
| Tech lead | Code review / onboarding | Full API surface at a glance |
| QA engineer | Writing test cases | Enumerate all endpoints |

### 1.6 Out of Scope — Phase 1

The following are explicitly excluded from Phase 1. Claude must not implement these unless the user upgrades to Phase 2 work:

- Any framework other than Express.js (Fastify, NestJS, Koa, Hapi, Next.js)
- Non-JavaScript/TypeScript files (Python, Ruby, Go, etc.)
- Cloud hosting or shareable public documentation URLs
- Authentication injection (JWT, API keys in request sender)
- Auto-inference of request/response body shape without JSDoc
- A `routeradar.config.js` configuration file (decisions in Section 9 must be resolved first)

---

## 2. Goals and Success Metrics

### 2.1 Goals

**Developer experience goal:** A developer who has never heard of routeradar should be productive within 30 seconds of installing it.

**Technical goal:** Route detection accuracy of ≥ 95% on standard Express patterns by v1.0.

**Adoption goal:** 500 weekly npm downloads and 200 GitHub stars within 90 days of launch.

### 2.2 Success Metrics

| Metric | 30-day Target | 90-day Target |
|---|---|---|
| Weekly npm downloads | 100+ | 500+ |
| GitHub stars | 50+ | 200+ |
| Time from `routeradar` to browser open | < 5 seconds | < 3 seconds |
| Route detection accuracy (standard patterns) | ≥ 85% | ≥ 95% |
| Critical open issues | 0 | 0 |
| % of users who run it a second time | — | ≥ 60% |

---

## 3. User Stories

These are the canonical user stories. When generating code or tests, each story should map to at least one unit of working functionality.

```
US-01  As a developer, I want to run `routeradar` in my project root and have
       my browser open to a list of all routes, so I can review my API surface
       without reading source files.

US-02  As a developer, I want the scan to complete in under 5 seconds, so the
       tool feels instant rather than like a build step.

US-03  As a developer, I want routes grouped and color-coded by HTTP method
       (GET, POST, PUT, DELETE, PATCH), so I can visually navigate the API.

US-04  As a developer, I want to search routes by path or description in real
       time, so I can find a specific endpoint quickly.

US-05  As a developer, I want to see the path parameters for each route
       (e.g. :userId), so I know what inputs each endpoint expects.

US-06  As a developer, I want my JSDoc comments above route definitions to
       appear as descriptions in the UI, so documentation I've already written
       shows up automatically.

US-07  As a developer, I want to click a route and jump to its source file and
       line number in VS Code, so I can navigate quickly from docs to code.

US-08  As a developer, I want to run `routeradar --watch` and have the UI
       update automatically when I save a file, so docs stay in sync with code.

US-09  As a developer, I want to run `routeradar --export openapi.json` and
       get a valid OpenAPI 3.0 file, so I can drop it into Swagger UI or Postman.

US-10  As a frontend developer, I want to browse all routes without needing
       access to the backend codebase or any setup, so I can self-serve.
```

---

## 4. Functional Requirements

All requirements below are for Phase 1. The ID prefix is permanent and must be used in commit messages, PR titles, and GitHub issue labels.

### 4.1 CLI

| ID | Requirement | Priority |
|---|---|---|
| FR-01 | Package must be installable via `npm install -g routeradar` | Must Have |
| FR-02 | CLI must be invocable as `routeradar` from any directory | Must Have |
| FR-03 | Default behavior (no args): scan current working directory | Must Have |
| FR-04 | Accept a positional path argument: `routeradar ./src` | Must Have |
| FR-05 | `--port <n>` flag to override default port (default: 4000) | Must Have |
| FR-06 | `--watch` flag to enable live reload mode | Should Have |
| FR-07 | `--export <file>` flag to write OpenAPI 3.0 JSON and exit | Should Have |
| FR-08 | `--no-open` flag to suppress auto-opening the browser | Should Have |
| FR-09 | `--version` to print installed version | Must Have |
| FR-10 | `--help` to print usage and all flags | Must Have |
| FR-11 | If default port is taken, auto-increment and log the chosen port | Should Have |

### 4.2 File Scanner

| ID | Requirement | Priority |
|---|---|---|
| FR-12 | Recursively traverse all files under the target directory | Must Have |
| FR-13 | Skip `node_modules/`, `.git/`, `dist/`, `build/`, `coverage/` by default | Must Have |
| FR-14 | Process `.js`, `.mjs`, `.cjs`, and `.ts` files | Must Have |
| FR-15 | Skip binary files, images, and non-text files silently | Must Have |
| FR-16 | Log a summary of files scanned and routes found to stdout | Must Have |

### 4.3 Route Parser

| ID | Requirement | Priority |
|---|---|---|
| FR-17 | Parse route definitions using AST (not regex) | Must Have |
| FR-18 | Detect `app.get()`, `app.post()`, `app.put()`, `app.delete()`, `app.patch()`, `app.all()` | Must Have |
| FR-19 | Detect `router.get()`, `router.post()` etc. on any variable bound to `express.Router()` | Must Have |
| FR-20 | Resolve router prefix from `app.use('/prefix', router)` calls | Must Have |
| FR-21 | Handle nested routers (router mounted on router) | Should Have |
| FR-22 | Extract path parameters from route path strings (`:id`, `:userId`) | Must Have |
| FR-23 | Extract JSDoc comment block immediately above route definition | Should Have |
| FR-24 | Extract middleware function names from the route handler array | Should Have |
| FR-25 | Record source file path and line number for each route | Should Have |
| FR-26 | Handle routes with array paths: `app.get(['/a', '/b'], handler)` | Should Have |
| FR-27 | When a path cannot be statically resolved, list the route with a `[dynamic]` indicator — never crash | Must Have |
| FR-28 | Parse errors in individual files must be caught, logged, and skipped — must never crash the CLI | Must Have |

### 4.4 Web UI

| ID | Requirement | Priority |
|---|---|---|
| FR-29 | Start a local Express server and open the UI in the default browser | Must Have |
| FR-30 | Display all routes as a list, grouped by HTTP method | Must Have |
| FR-31 | Show color-coded HTTP method badges (GET=green, POST=blue, PUT=amber, DELETE=red, PATCH=purple) | Must Have |
| FR-32 | Show full resolved path for each route | Must Have |
| FR-33 | Show path parameters as highlighted tokens within the path | Should Have |
| FR-34 | Show JSDoc description per route when available | Should Have |
| FR-35 | Show middleware chain per route | Should Have |
| FR-36 | Show source file and line number, linked as a VS Code URI (`vscode://file/...`) | Should Have |
| FR-37 | Real-time search bar filtering routes by path or description | Must Have |
| FR-38 | Filter panel to toggle routes by HTTP method | Should Have |
| FR-39 | Display total route count | Must Have |
| FR-40 | Dark and light mode toggle, persisted in localStorage | Could Have |
| FR-41 | UI must be responsive and readable at 1280px and 1440px viewport widths | Must Have |

### 4.5 Live Reload (Watch Mode)

| ID | Requirement | Priority |
|---|---|---|
| FR-42 | Watch `.js` and `.ts` files in the target directory using chokidar | Should Have |
| FR-43 | On file change: re-run parser, push updated routes to browser via SSE | Should Have |
| FR-44 | Browser UI must update without a full page reload | Should Have |
| FR-45 | Show a "Last updated: [time]" indicator in the UI when watch mode is active | Could Have |

### 4.6 OpenAPI Export

| ID | Requirement | Priority |
|---|---|---|
| FR-46 | Serialize extracted routes to a valid OpenAPI 3.0.0 JSON object | Should Have |
| FR-47 | Include `paths`, HTTP methods, path parameter schemas, and `summary` from JSDoc | Should Have |
| FR-48 | Write the file to the path provided in `--export <file>` | Should Have |
| FR-49 | Exit with code 0 on successful export, non-zero on failure | Should Have |

---

## 5. Non-Functional Requirements

### 5.1 Performance

- Cold start (CLI invoked → browser opens) must complete in **< 5 seconds** for repos with up to 500 JS/TS files
- UI must render the full route list in **< 300ms** after the server responds
- Watch mode re-scan on a single file change must complete in **< 2 seconds**
- Memory usage must stay under **200MB** for repos up to 1,000 files

### 5.2 Compatibility

| Dimension | Supported Versions |
|---|---|
| Node.js | 18 LTS, 20 LTS, 22 LTS |
| npm | 8+ |
| Express | 4.x, 5.x |
| TypeScript | 4.x, 5.x |
| Operating Systems | macOS 12+, Ubuntu 20.04+, Windows 10+ (WSL2 and native) |
| Browsers (UI) | Chrome 110+, Firefox 110+, Safari 16+, Edge 110+ |

### 5.3 Reliability

- The CLI must **never crash** due to a file it cannot parse. All parse errors must be caught, logged with file path, and skipped.
- If a route path uses dynamic string construction (e.g. `'/users/' + version + '/profile'`), the route must still be listed with a `[dynamic path]` label — it must not be silently dropped.
- If port 4000 is in use, the CLI must automatically try 4001, 4002, etc. and report the chosen port.
- The CLI must exit with code `0` on successful completion and non-zero only on unrecoverable startup errors.

### 5.4 Developer Experience

- **Zero config** — routeradar must work on any Express project with no config files, no annotations, and no setup beyond a global install.
- **No native dependencies** — the package must not require any compiled native addons (`node-gyp`, etc.).
- **Fast install** — `npm install -g routeradar` must complete in under 10 seconds on a standard connection.
- **Readable errors** — every error message must identify the source (file, line if available) and suggest a next action.
- **Quiet by default** — stdout output during scan must be concise. Add a `--verbose` flag for debug output.

---

## 6. Technical Architecture

### 6.1 Repository Structure

```
routeradar/
├── bin/
│   └── cli.js                  # Entry point — shebang, commander setup, orchestration
├── src/
│   ├── scanner.js              # Recursive file traversal, ignore rules
│   ├── parser.js               # AST parsing, route extraction
│   ├── resolver.js             # Router prefix resolution (app.use mounting)
│   ├── server.js               # Local Express server, SSE endpoint for watch mode
│   └── exporter.js             # OpenAPI 3.0 JSON serializer
├── ui/
│   ├── src/                    # React source (built separately)
│   └── dist/                   # Pre-built bundle committed to the package
├── test/
│   ├── fixtures/               # Sample Express apps for parser testing
│   └── parser.test.js          # Unit tests for the route extractor
├── package.json
└── README.md
```

### 6.2 Data Model

The central data structure passed between all modules is an array of `Route` objects:

```typescript
interface Route {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'ALL';
  path: string;                  // Fully resolved path including router prefix
  rawPath: string;               // Original path string from source
  isDynamic: boolean;            // true if path could not be statically resolved
  params: string[];              // Path parameters e.g. ['userId', 'postId']
  middleware: string[];          // Middleware function names before the handler
  description: string | null;   // JSDoc comment text above the route
  source: {
    file: string;                // Absolute file path
    line: number;                // Line number of the route definition
  };
}
```

### 6.3 Parsing Strategy

Route extraction must use AST analysis — **never regex**. The recommended parser is `@babel/parser` with the following plugins enabled: `typescript`, `jsx`, `classProperties`, `dynamicImport`.

The traversal looks for `CallExpression` nodes matching the pattern:

```
[Identifier | MemberExpression].METHOD(path, ...handlers)
```

where `METHOD` is one of: `get`, `post`, `put`, `delete`, `patch`, `all`, `use`.

Router prefix resolution works in two passes:
1. First pass: identify all `express.Router()` bindings and collect their routes
2. Second pass: find all `app.use(prefix, routerVar)` calls and prepend the prefix

### 6.4 Architectural Decisions (Locked)

These decisions are final for Phase 1 and must not be changed without explicit discussion:

| Decision | Choice | Reason |
|---|---|---|
| AST parser | `@babel/parser` | Handles JS and TS in one pass, no separate TS transpile step |
| UI build strategy | Pre-built bundle committed to the package | Eliminates build step on install, faster global install |
| Live reload transport | Server-Sent Events (SSE) | No WebSocket dependency, works over plain HTTP |
| File watcher | `chokidar` | Cross-platform, stable, well-maintained |
| CLI framework | `commander` | Zero dependencies, mature API |
| UI framework | React (pre-built) | Fast development, easy state management for search/filter |

### 6.5 Key Dependencies

| Package | Version | Purpose |
|---|---|---|
| `@babel/parser` | ^7.x | AST parsing of JS and TS files |
| `@babel/traverse` | ^7.x | Walking AST nodes |
| `commander` | ^12.x | CLI argument and flag parsing |
| `chokidar` | ^3.x | Cross-platform file watching |
| `express` | ^4.x | Local documentation server |
| `open` | ^10.x | Open URL in default browser |

**Total dependency budget:** Keep production dependencies under 10 packages. Every addition must be justified.

---

## 7. Development Roadmap

### Phase 1 Milestones

| Milestone | Deliverables | Target |
|---|---|---|
| **M1 — Foundation** | `bin/cli.js` with commander, recursive file scanner, skip rules, `--help` / `--version` | Week 1–2 |
| **M2 — Parser Core** | AST-based route extractor for `app.METHOD()` and `router.METHOD()`, prefix resolver, `Route` data model, unit tests with fixtures | Week 3–4 |
| **M3 — Web UI** | Local Express server, React UI with route list, method badges, path params, search bar, method filter | Week 5–6 |
| **M4 — Polish** | Watch mode with SSE, OpenAPI export, VS Code URI links, JSDoc extraction, README, npm publish | Week 7–8 |
| **M5 — v1.0 Launch** | Public npm publish, GitHub release, launch post, feedback tracking | Week 9 |

### Phase 2 Preview (Not in Scope for Phase 1)

- Fastify support — `fastify.route()` and shorthand method detection
- NestJS support — `@Controller`, `@Get`, `@Post` decorator parsing
- Next.js App Router — file-system route inference from `app/` directory
- Static HTML export — single self-contained file for wikis and PR descriptions
- Plugin API — `routeradar.config.js` with custom parser registration

---

## 8. Risks and Mitigations

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Dynamic route paths cannot be statically resolved | High | Medium | List route with `[dynamic path]` label, never drop silently |
| Large monorepos (1,000+ files) are slow to scan | Medium | Medium | Default concurrency cap of 10 files; add `--include` glob flag in M4 |
| Port 4000 already in use | Medium | Low | Auto-increment port, log clearly: `Serving on http://localhost:4002` |
| `@babel/parser` fails on exotic syntax | Low | Medium | Catch per-file, log skip warning, continue scan |
| Overlap with swagger-jsdoc adoption | Medium | Low | Emphasize zero annotations and zero config as key differentiator |
| Breaking changes in Express 5.x routing internals | Low | Low | Pin fixture tests against both Express 4 and 5 in CI |

---

## 9. Open Questions

These must be resolved before or during M1. When resolved, update this section with the decision and rationale.

| # | Question | Options | Status |
|---|---|---|---|
| OQ-01 | Default port number | 4000 vs 7734 (less likely to conflict) | ❓ Unresolved |
| OQ-02 | UI bundle strategy | Pre-built + committed vs built on-demand | ✅ Resolved: pre-built (see Section 6.4) |
| OQ-03 | Config file (`routeradar.config.js`) | Add it vs keep zero-config forever | ❓ Unresolved |
| OQ-04 | VS Code deep link | Always shown vs only when `.vscode/` folder detected | ❓ Unresolved |
| OQ-05 | Body schema inference from Joi/Zod | Implement in Phase 1 vs defer to Phase 2 | ✅ Resolved: Phase 2 only |
| OQ-06 | TypeScript support strategy | `@babel/parser` with TS plugin vs `ts-morph` | ✅ Resolved: `@babel/parser` (see Section 6.4) |

---

## 10. Test Strategy

### 10.1 Parser Test Fixtures

The `test/fixtures/` directory must contain sample Express apps covering every supported pattern. Each fixture is a standalone `.js` or `.ts` file with a comment block describing the expected output.

Required fixtures for Phase 1:

```
fixtures/
├── basic-app.js          # app.get/post/put/delete directly on app instance
├── router-basic.js       # express.Router() with prefix mounting via app.use
├── router-nested.js      # Router mounted on another router
├── path-params.js        # Routes with :param patterns
├── middleware-chain.js   # Routes with multiple middleware functions
├── jsdoc-comments.js     # Routes with JSDoc blocks above them
├── dynamic-paths.js      # Routes with non-static path expressions
├── array-paths.js        # Routes with array of paths
├── typescript-basic.ts   # Basic TypeScript Express app
└── real-world.js         # Composite fixture resembling a real API
```

### 10.2 Test Coverage Targets

| Module | Target Coverage |
|---|---|
| `scanner.js` | ≥ 80% |
| `parser.js` | ≥ 90% |
| `resolver.js` | ≥ 90% |
| `exporter.js` | ≥ 80% |
| CLI integration | ≥ 70% |

### 10.3 CI Requirements

- Tests must pass on Node.js 18, 20, and 22
- Tests must pass on Ubuntu (CI) — macOS and Windows are bonus
- No test may take longer than 5 seconds individually
- All tests must pass before any PR is merged

---

## 11. Definition of Done

A feature is considered done when all of the following are true:

- [ ] All functional requirements for the feature are implemented
- [ ] Unit tests exist and pass for the new code
- [ ] No existing tests are broken
- [ ] The CLI `--help` output is updated if new flags were added
- [ ] The README is updated if user-facing behavior changed
- [ ] The feature works on the latest fixture in `test/fixtures/`
- [ ] No `console.log` debug statements are left in production code

---

## 12. Glossary

| Term | Definition |
|---|---|
| Route | A single HTTP endpoint definition: one method + one path + one or more handlers |
| Router | An Express `Router` instance used to group routes before mounting |
| Prefix | The path string passed to `app.use(prefix, router)` that is prepended to all child routes |
| AST | Abstract Syntax Tree — a structured representation of source code produced by a parser |
| SSE | Server-Sent Events — a one-directional HTTP stream used for live reload |
| Fixture | A sample Express file used in tests to verify parser output |
| Dynamic path | A route path that cannot be determined at parse time (e.g. built from variables) |

---

*routeradar PRD — v1.0.0-draft — April 2026*  
*This document is the authoritative specification for Phase 1 development.*