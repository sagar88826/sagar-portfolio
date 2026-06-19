# Interview Questions & Answers — Santra CLI Project

> 168 questions with detailed answers, extracted from every component of the codebase.

---

## 1. Architecture & System Design

### Monorepo Design

**Q1. Why did you choose a monorepo structure for Santra? What are the trade-offs vs. separate repositories?**

**A:** The monorepo holds `web`, `cli`, `core`, and `packages/*` in one repo so that:

- **Atomic changes**: A change to `@santra/shared` types and the CLI consumer can ship in one commit.
- **Shared tooling**: Single `tsconfig.json`, `bun.lock`, lint config — no drift between repos.
- **Local package resolution**: `workspace:*` links packages without publishing to npm.

**Trade-offs vs. separate repos:**
| Monorepo | Multi-repo |
|---|---|
| Simpler local dev | Better team isolation |
| Shared CI/CD | Independent release cycles |
| Harder permission scoping | Cleaner ownership |
| One `bun.lock` to rule them all | Separate dependency graphs |

---

**Q2. Explain how the workspace configuration enables local package resolution.**

**A:** In `package.json`:

```json
"workspaces": ["web", "cli", "core", "packages/*"]
```

Bun treats each listed directory as a local npm package. When any workspace declares `"@santra/shared": "workspace:*"`, Bun symlinks `node_modules/@santra/shared` → `packages/shared/` instead of downloading from npm. Combined with `tsconfig.json` path aliases:

```json
"@santra/shared": ["./packages/shared/index.ts"]
```

TypeScript resolves the types AND Bun resolves the runtime module — no build step needed between packages during development.

---

**Q3. How does the `workspace:*` dependency syntax work?**

**A:** `workspace:*` is a Bun/pnpm/Yarn Berry protocol. It means "use the local workspace version of this package, whatever version it currently is." Unlike `"^1.0.0"` which would try to download from the registry, `workspace:*` always resolves locally. This means:

- No need to publish packages to npm during development.
- Version bumps in `core/package.json` are automatically reflected in `cli`.
- At publish time, tools like `bun publish` resolve `workspace:*` to the actual package version.

---

**Q4. Describe the dependency graph between the four workspaces.**

**A:**

```
packages/shared         ← no dependencies on other workspaces
packages/agent-runtime  ← depends on @santra/shared
core/                   ← depends on @santra/shared, @santra/agent-runtime
cli/                    ← depends on @santra/core, @santra/shared
web/                    ← standalone Next.js app (uses shared types via API)
agents/                 ← not a workspace; imported directly by agent-runtime and cli
```

Direction: `shared` → `agent-runtime` → `core` → `cli`. No circular dependencies.

---

**Q5. What would happen if `@santra/core` had a circular dependency on `cli`?**

**A:** TypeScript would emit a circular reference error during type-checking. At runtime, circular CommonJS `require()` calls return partially-initialized objects (the module may be an empty `{}` at the point of first import). With ES modules (`"type": "module"`), circular imports can cause `ReferenceError: Cannot access 'X' before initialization`. The monorepo prevents this by design — `core` is a library, `cli` is the application layer. `core` should never know about `cli`.

---

**Q6. Explain the layered architecture: `shared` → `agent-runtime` → `core` → `cli`.**

**A:**

- **`shared`**: Pure types and schemas. No Node.js APIs. Can run anywhere (browser, server, edge).
- **`agent-runtime`**: The execution engine. Knows about Node.js fs, HTTP, spawning processes. Implements `BaseAgent`, `Swarm`, tool runners.
- **`core`**: High-level orchestration. The `Runner` class decides classification → swarm vs. single agent. Consumers don't need to know about `BaseAgent` or `Swarm`.
- **`cli`**: User-facing. Reads config, manages auth headers, renders the TUI with Ink/React, calls `Client` which wraps `Runner`.

`shared` is at the bottom because it has zero dependencies — it's the stable contract every layer above relies on.

---

**Q7. Why are type definitions separated into `packages/shared/types/`?**

**A:** Co-locating types with implementation would create tight coupling. If `AgentPhase` was defined in `agent-runtime`, the `web` app couldn't import just the type without importing the whole agent runtime (including Node.js-specific code). By putting types in `shared`, any package — including a browser-side web app — can import the type contract without pulling in Node.js APIs like `fs`, `child_process`, or `Bun`.

---

**Q8. What is the purpose of the `core/` package?**

**A:** `core` exists to isolate the "routing decision" logic — the `Runner` class. It answers: "Given this prompt, should I use the fast single-agent path or the full swarm?" The `cli` doesn't need to import `BaseAgent` or `Swarm` directly. If the routing strategy ever changes (e.g., adding a new classification), only `core` changes. The `cli` and `web` are unaffected.

---

**Q9. Why does `Runner` wrap both `BaseAgent` and `Swarm`?**

**A:** `Runner` is a facade/mediator. The caller (CLI or web API) calls `runner.run(options)` and doesn't care whether a single-agent or multi-agent strategy is used. The `shouldUseSwarm()` method applies the decision — checking `options.useSwarm`, `this.useSwarm`, or defaulting to `true`. This makes it easy to A/B test the two modes, force single-agent for testing, or add new modes later.

---

**Q10. How does separating `agents/` from `packages/agent-runtime/` follow separation of concerns?**

**A:**

- `agents/` = **what** the agents do (prompt text, tool lists, spawn permissions) — pure configuration/data.
- `agent-runtime/` = **how** agents execute (HTTP calls, SSE parsing, tool dispatch, retry logic) — pure infrastructure.

A product designer could modify `agents/prompts.ts` without touching any infrastructure code. An infra engineer could refactor `BaseAgent` retry logic without touching agent prompts. They're independently deployable/testable concerns.

---

**Q11. The `Runner.shouldUseSwarm()` method defaults to `true`. What are the trade-offs?**

**A:**
**Pros of defaulting to swarm:**

- The orchestrator handles everything including simple tasks gracefully (it won't spawn agents unnecessarily for simple requests).
- Single code path to reason about — no bugs in "mode selection."
- Future specialist agents are automatically available.

**Cons:**

- Higher latency for simple tasks (orchestrator agent startup, potentially unnecessary tool calls).
- More tokens consumed = more cost on hosted providers.
- More complexity to debug when things go wrong.

The `classifyPrompt()` function originally handled routing to `simple_chat`/`direct_answer`, but with swarm default=true, the orchestrator decides internally whether to use tools or answer directly.

---

**Q12. Why support both single-agent mode and swarm mode?**

**A:** Historical and practical reasons:

- **Swarm** is the modern, preferred path — the orchestrator decides everything.
- **Single-agent** (`BaseAgent`) was the original architecture — simpler, faster for well-defined tasks.
- The `Client` still passes `useSwarm` through, allowing callers to force single-agent mode (e.g., for the `direct_answer` classification in non-swarm runs, or for testing).

In practice, swarm mode is always used (`shouldUseSwarm()` returns `true` by default), but the single-agent path is preserved for backward compatibility and debugging.

---

**Q13. Explain how `classifyPrompt` acts as a routing layer. Why is it synchronous and regex-based?**

**A:** `classifyPrompt` categorizes prompts into `simple_chat`, `direct_answer`, or `agent_task` using pure regex — no async, no I/O, no LLM calls.

**Why synchronous regex?**

1. **Zero latency**: Any LLM call would add 500ms–3s of latency before the actual request even starts.
2. **Determinism**: Regex rules are predictable and testable — no hallucination risk.
3. **Cost**: Using an LLM to classify prompts would double the number of API calls.
4. **Safety bias**: The classifier errs toward `agent_task` — false positives (routing a simple chat through the agent pipeline) are harmless; false negatives (routing a code task through direct answer) would silently break functionality.

---

## 2. TypeScript & Language Features

**Q14. Explain the `ToolName` union type. Why use a string literal union instead of an enum?**

**A:**

```typescript
export type ToolName = "read_file" | "write_file" | "str_replace" | ...
```

**Advantages over `enum`:**

- **Serialization**: String literals serialize to JSON naturally. `ToolName.READ_FILE` would serialize to `0` (numeric enum) or `"READ_FILE"` (string enum), causing issues with the XML tool-call protocol which uses `name="read_file"`.
- **Open for extension**: External agents can define new tool names without modifying a central enum.
- **Literal assignability**: `"read_file"` is directly assignable to `ToolName` — no `ToolName.read_file` indirection.
- **TypeScript discriminated unions** work cleanly with string literals in switch cases.

---

**Q15. The `AgentPhase` is a discriminated union with 11 variants. How does type narrowing help?**

**A:**

```typescript
type AgentPhase =
  | { type: "thinking"; agentId: AgentId; delta: string }
  | { type: "tool_call"; agentId: AgentId; call: ToolCallRequest }
  | ...
```

When you write `if (phase.type === "tool_call")`, TypeScript narrows `phase` to `{ type: "tool_call"; agentId: AgentId; call: ToolCallRequest }`, making `phase.call` available without a cast. In a `switch(phase.type)` with all cases covered + `default: never`, TypeScript enforces exhaustiveness — you MUST handle every variant or it's a compile error. This is used in the TUI to render different UI for each phase type.

---

**Q16. What is `as const` in `id: "orchestrator" as const`?**

**A:** Without `as const`, TypeScript infers `id` as type `string`. With `as const`, it infers the literal type `"orchestrator"`. This matters because the `AgentId` type is `string`, but functions like `getAgentTemplate(agentId)` might narrow on specific known IDs. `"orchestrator" as const` is also used with the exported objects so callers know they're dealing with the exact orchestrator agent, not just any string.

---

**Q17. Explain `(typeof AVAILABLE_MODELS)[number]`.**

**A:**

```typescript
export const AVAILABLE_MODELS = ["01-ai/yi-large", "meta/llama-3.1-8b-instruct", ...] as const;
export type AvailableModelId = (typeof AVAILABLE_MODELS)[number];
```

1. `typeof AVAILABLE_MODELS` = the tuple type `readonly ["01-ai/yi-large", "meta/llama-3.1-8b-instruct", ...]`
2. `[number]` = indexed access with `number` = the union of all element types = `"01-ai/yi-large" | "meta/llama-3.1-8b-instruct" | ...`

This gives you a type that's exactly the set of valid model IDs, without maintaining a separate type and array in sync. Adding a new model to the array automatically adds it to the type.

---

**Q18. How does `isStepGeneratorYield()` work as a union discriminator?**

**A:**

```typescript
export function isStepGeneratorYield(value: unknown): value is StepGeneratorYield {
  return value === "STEP" || value === "STEP_ALL" || isProgrammaticToolCall(value) || isStepText(value) || isGenerateN(value);
}
```

It's a **type predicate** — the return type `value is StepGeneratorYield` tells TypeScript that if this function returns `true`, `value` has been narrowed to `StepGeneratorYield`. The function checks every member of the union manually. This is needed because the generator can yield heterogeneous types — strings, objects with `type` discriminants, and `ProgrammaticToolCall` objects.

---

**Q19. What is `verbatimModuleSyntax: true` in tsconfig?**

**A:** With `verbatimModuleSyntax`, TypeScript requires you to explicitly use `import type` for type-only imports:

```typescript
import type { AgentTemplate } from "@santra/shared"; // ✓
import { AgentTemplate } from "@santra/shared"; // ✗ error — it's a type
```

This matters in a Bun/ESM environment because Bun doesn't strip type imports at build time the same way tsc does — `verbatimModuleSyntax` ensures imports are written in a way that bundlers/runtimes handle correctly. It prevents runtime crashes from importing type-only exports as if they're values.

---

**Q20. Explain `noUncheckedIndexedAccess: true` and its effect.**

**A:** With `noUncheckedIndexedAccess`, array and object index access returns `T | undefined` instead of `T`. For example:

```typescript
const [command] = process.argv.slice(2);
// Without: command is string
// With:    command is string | undefined
```

This forces you to handle the case where the array is empty. In the codebase, this is why you see patterns like `messages.at(-1)?.content ?? ""` instead of `messages[messages.length - 1].content`. It eliminates a whole class of "cannot read property of undefined" runtime errors at compile time.

---

**Q21. Why `"module": "Preserve"` and `"moduleResolution": "bundler"`?**

**A:**

- `"module": "Preserve"` tells TypeScript not to transform module syntax — keep `import`/`export` as-is. Bun handles module resolution natively.
- `"moduleResolution": "bundler"` enables bundler-style resolution: it allows importing `./foo.ts` with the `.ts` extension (which `"node16"` resolution rejects), which is required by `allowImportingTsExtensions: true`.

Together they let TypeScript type-check code exactly as Bun will execute it — no synthetic CJS transforms, no stripping extensions.

---

**Q22. What does `allowImportingTsExtensions: true` enable?**

**A:** It allows `import { Runner } from "./src/runner.ts"` — the explicit `.ts` extension. Without this option, TypeScript requires you to write `"./src/runner"` (no extension) and then resolves to the `.ts` file. With Bun, the `.ts` extension is preferred because Bun runs TypeScript directly without compilation. This flag is incompatible with `noEmit: false` — you can't emit JS when imports reference `.ts` files (since the emitted JS would have wrong import paths). That's why `noEmit: true` is also set.

---

**Q23. `Record<string, AgentTemplate>` vs. `Map<string, AgentTemplate>` — when to prefer each?**

**A:**
| `Record<string, V>` | `Map<string, V>` |
|---|---|
| Plain JS object — JSON-serializable | Not JSON-serializable |
| `obj[key]` access | `map.get(key)` access |
| Prototype chain pollution risk | Safe from prototype issues |
| Spread/rest operations work naturally | Cannot spread |
| TypeScript type inference simple | Better type safety for complex keys |

`Record` is preferred here because:

1. Agent templates are loaded from JSON/modules and need to be spread (`{ ...builtins, ...userTemplates }`).
2. `Object.entries()` / `Object.values()` work naturally.
3. No prototype collision risk with agent IDs (they're namespaced like `"orchestrator"`, `"file-picker"`).

---

**Q24. `AgentHandleSteps` accepts a `string` — why? What are the implications of `eval()`?**

**A:** The string form enables serialization — agent templates can be stored in JSON or transmitted over HTTP. Since generator functions can't be JSON-serialized, the programmatic runner converts them to strings via `.toString()` and back via `eval()`:

```typescript
const generatorFn = typeof template.handleSteps === "string" ? (0, eval)(`(${template.handleSteps})`) : template.handleSteps;
```

**The `(0, eval)(...)` pattern** calls `eval` in the global scope rather than local scope, avoiding closure variable capture issues.

**Security implications:** `eval()` executes arbitrary code. This is a significant security concern in a multi-tenant environment. Here it's acceptable because:

1. Agent files are loaded from the user's own `.agents/` directory (user controls the code).
2. There's no sandboxing — this is a local CLI tool, not a server.

In a hosted/server context, this would need to be replaced with a VM sandbox (e.g., `vm.runInNewContext`).

---

**Q25. What is `Extract<AgentPhase, { type: "status" }>` doing?**

**A:**

```typescript
const recentStatuses = phases.filter((phase): phase is Extract<AgentPhase, { type: "status" }> => phase.type === "status");
```

`Extract<AgentPhase, { type: "status" }>` extracts the specific union member where `type === "status"`:

```typescript
// Result: { type: "status"; agentId: AgentId; message: string }
```

The `filter` callback is a type guard — after filtering, TypeScript knows each element is `{ type: "status"; agentId: AgentId; message: string }`, so `phase.message` is safe to access without optional chaining.

---

**Q26. Why use `Pick<AgentTemplate, "systemPrompt" | "includeMessageHistory">` instead of the full type?**

**A:** `buildInheritedMessages` only needs two fields of `AgentTemplate`. Using `Pick` instead of the full type:

1. **Documents intent**: The function signature documents exactly which fields it uses.
2. **Reduces coupling**: If `AgentTemplate` gains new required fields, this function doesn't need to change.
3. **Enables flexibility**: Callers can pass `{ systemPrompt: "", includeMessageHistory: false }` — a plain object that satisfies the `Pick` — without having a full `AgentTemplate`.

---

**Q27. What are async generators? How do they differ from regular async functions?**

**A:**

```typescript
async function* readSSE(reader): AsyncGenerator<WebStreamEvent> {
  while (true) {
    const { done, value } = await reader.read();
    if (done) return;
    // process and yield events
    yield ev;
  }
}
```

- **Regular async function**: Returns a `Promise<T>`. The caller awaits the entire result.
- **Async generator**: Returns an `AsyncGenerator<T>`. The caller uses `for await (const item of gen())` to consume items lazily as they're produced.

For SSE streaming, this is perfect: events arrive over time, and the caller processes each event as it arrives instead of buffering the entire response. The generator pauses at each `yield` until the caller requests the next value.

---

**Q28. Explain `for await (const ev of readSSE(reader))`.**

**A:** `readSSE()` is an async generator (implements `Symbol.asyncIterator`). `for await...of` calls `.next()` on the iterator each iteration, awaiting the resulting Promise. The protocol:

1. Call `iterator.next()` → get `Promise<{ value: T, done: boolean }>`
2. Await the Promise
3. If `done: true`, stop
4. Otherwise, use `value` and go back to 1

The `reader` object needs `read(): Promise<{ done: boolean; value?: Uint8Array }>` — this is the Web Streams `ReadableStreamDefaultReader` interface, which Bun's `Response.body.getReader()` provides.

---

**Q29. `Promise.all(specs.map(spawnOne))` — what happens if one agent throws? How is `Promise.allSettled` different?**

**A:** `Promise.all` short-circuits on the first rejection — if one spawned agent throws, the entire `spawn_agents` call rejects with that error. The other agents may still be running (unstructured concurrency).

`Promise.allSettled` waits for ALL promises to settle (resolve or reject) and returns an array of `{ status: "fulfilled", value }` or `{ status: "rejected", reason }`. The Swarm uses `Promise.all` but wraps each `spawnOne` with error handling internally — `spawnOne` catches errors and returns `{ agent, task, error }` objects rather than throwing. So `Promise.all` effectively gets `Promise.allSettled` behavior here because `spawnOne` never rejects.

---

**Q30. Explain the `AbortSignal` pattern and `AbortSignal.any()`.**

**A:** `AbortSignal` is the Web API mechanism for cancellation. When aborted, it fires the `abort` event. The code combines two signals:

```typescript
combinedSignal = AbortSignal.any([abortSignal, timeoutController.signal]);
```

- `abortSignal`: User pressed Escape / Ctrl+C in the TUI
- `timeoutController.signal`: 2-minute hard timeout per LLM call

`AbortSignal.any()` creates a new signal that aborts when ANY of the input signals abort. This is a logical OR for cancellation. Before `AbortSignal.any()` was available, the code manually forwarded abort events:

```typescript
abortSignal.addEventListener("abort", () => timeoutController.abort(), { once: true });
```

---

**Q31. What is `sleepMs()` implementing?**

**A:**

```typescript
function sleepMs(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(new DOMException("Aborted", "AbortError"));
      },
      { once: true },
    );
  });
}
```

It's an abortable sleep. Standard `await new Promise(r => setTimeout(r, ms))` can't be cancelled. This version:

1. Starts a timer that resolves after `ms` milliseconds.
2. If the `AbortSignal` fires before the timer, clears the timer and rejects with `AbortError`.

Used during HTTP 429 retry backoff — if the user aborts while waiting, the sleep cancels immediately.

---

## 3. AI / LLM Agent System Design

**Q32. Describe the Swarm pattern. How does the orchestrator decide when to delegate?**

**A:** The Swarm is a hierarchical multi-agent system:

1. User request → `Swarm.run()` starts the **orchestrator** agent.
2. Orchestrator analyzes the task and either:
   - Handles it directly (reads files, edits code, answers)
   - Delegates bounded subtasks via `spawn_agent` or `spawn_agents` tools
3. Specialist agents execute their focused subtask and return output.
4. Orchestrator synthesizes all outputs into the final response.

The orchestrator decides to delegate based on its system prompt rules:

- Use `file-picker` to locate relevant files
- Use `reader` to synthesize/explain code architecture
- Use `executor` for actual code changes after context is gathered
- Use `reviewer` to critique recent changes
- Use `thinker` for hard architectural decisions

The key constraint is: **orchestrator owns the final answer**. It never delegates the final user-facing response.

---

**Q33. Explain the single-responsibility principle behind each specialist agent.**

**A:**
| Agent | Responsibility | Tools allowed |
|---|---|---|
| `file-picker` | Find and read relevant files | fs read-only + search |
| `reader` | Explain/synthesize codebase architecture | fs read-only + search |
| `executor` | Implement code changes | fs read/write + str_replace |
| `reviewer` | Critique recent work, flag bugs | None (context-only) |
| `thinker` | Reason through hard decisions | None (reasoning-only) |

This mirrors the real-world separation: a researcher (reader), a navigator (file-picker), a developer (executor), a code reviewer, and an architect (thinker). Each is optimized for its task with only the tools it needs.

---

**Q34. Why does `reviewer` have almost no tools?**

**A:** The reviewer is given the conversation history (tool results + code changes already in context) and needs to critique them. It doesn't need to read files — the files were already read by previous agents. Giving it write tools (`str_replace`, `write_file`) would be dangerous — it might "fix" things on its own instead of reporting back. By restricting to `set_output` and `task_completed`, the reviewer is forced to only produce a textual critique that the orchestrator then acts upon.

---

**Q35. Explain the `spawnableAgents` constraint on the orchestrator.**

**A:**

```typescript
spawnableAgents: ["file-picker", "reader", "executor", "reviewer", "thinker"];
```

In the Swarm's `toolExecutor`, before spawning a child:

```typescript
if (template.spawnableAgents?.length && !template.spawnableAgents.includes(spec.agent)) {
  return { error: `agent '${template.id}' cannot spawn '${spec.agent}'` };
}
```

This prevents privilege escalation — a `file-picker` can't spawn an `executor` that writes files. It enforces a strict hierarchy where only the orchestrator can delegate to specialists, and specialists cannot further sub-delegate (except `thinker` can use `spawn_agents` for parallel reasoning).

---

**Q36. The `thinker` agent says "Do not call tools." Why have a tool-less agent?**

**A:** The thinker receives the full context from the orchestrator's message history — all file contents, previous tool results, etc. are already in its context window. Making tools available would:

1. Waste tokens on unnecessary tool calls.
2. Risk the thinker drifting into execution (reading more files, making changes).
3. Make responses slower — the thinker should be fast, focused reasoning.

The thinker is a "pure reasoner" — its only job is to think deeply and return a concise conclusion. Think of it as asking a senior engineer for advice: you give them all the context, they think, they respond. They don't go read the code themselves.

---

**Q37. How does parent-child message passing work? Trace `buildInheritedMessages()`.**

**A:**

```typescript
function buildInheritedMessages(template, messages) {
  const recentMessages = template.includeMessageHistory ? messages.filter((m) => m.role !== "system") : messages.filter((m) => m.role !== "system").slice(-10);

  if (!template.systemPrompt?.trim()) return [...recentMessages];
  return [{ role: "system", content: template.systemPrompt }, ...recentMessages];
}
```

1. **Strip system messages**: Parent's system prompt shouldn't be inherited (child has its own).
2. **Message history**: If `includeMessageHistory: true`, pass ALL parent messages. Otherwise, only the last 10 (context window management).
3. **Prepend child's system prompt**: The child agent gets its own identity and rules.

Additionally, the child's task is wrapped:

```typescript
const childPrompt = `Parent agent: orchestrator\nParent prompt: ...\nSubtask: ${spec.task}\nComplete only this bounded subtask...`;
```

This grounds the child in the parent's context without overwhelming it with the full conversation.

---

**Q38. Difference between `spawn_agent` and `spawn_agents`?**

**A:**

- `spawn_agent`: Spawn ONE agent, wait for it to complete, then continue. Sequential.
- `spawn_agents`: Spawn MULTIPLE agents, all run in parallel (`Promise.all`), wait for all to complete.

**When to use parallel (`spawn_agents`):**

- Gathering context from multiple independent areas (e.g., "read the auth module" + "read the database module" simultaneously).
- Running parallel reviews of different files.

**When to use sequential (`spawn_agent`):**

- The next agent needs output from the previous one (e.g., file-picker finds files → reader explains them).
- Writing/editing (should be sequential to avoid race conditions on files).

---

**Q39. Explain `maxToolIterations` and why different agents get different limits.**

**A:** `maxToolIterations` caps how many LLM calls an agent can make in one run. Each "turn" = one LLM call + executing resulting tool calls.

| Agent          | Limit | Reason                                           |
| -------------- | ----- | ------------------------------------------------ |
| `thinker`      | 6     | Pure reasoning, no tool loops needed             |
| `executor`     | 16    | May need multiple read-edit-verify cycles        |
| `orchestrator` | 24    | Full task orchestration, complex multi-step work |
| Default        | 20    | Programmatic agents                              |

When the limit is hit, the loop exits and whatever `finalText` was last set is returned. For swarm agents using `STEP_ALL`, the agent's own tool loop runs to completion within one programmatic step — so the generator's `maxToolIterations` bounds the generator steps, not the inner agent's tool loop.

---

**Q40. Analyze the `THINKING_BLOCK` prompt. What is chain-of-thought prompting?**

**A:**

```
Think step-by-step inside <think> tags before your visible answer:
<think>
1. What is the user's real goal?
2. Do I need repo context, tools, or direct conversation only?
3. What evidence do I need before I can answer confidently?
</think>
```

**Chain-of-thought (CoT)** prompting instructs the model to reason explicitly before answering. This:

1. **Improves accuracy**: "Thinking out loud" helps models avoid jumping to wrong conclusions.
2. **Enables better tool selection**: The model reasons about WHAT it needs before calling tools.
3. **Hidden from users**: `<think>` tags are stripped by `stripNonResponseMarkup()` so users see only the final answer.

The XML tag approach separates internal reasoning from visible output, unlike plain CoT which mixes them.

---

**Q41. Why use structured XML tags in LLM output instead of free-form text?**

**A:** XML tags provide unambiguous delimiters for a streaming parser. Free-form text like "STATUS: Reading files" is ambiguous — is it status or part of the answer? XML tags:

1. **Machine-parseable**: `StreamParser` state machine can detect `<status>` openings without false positives.
2. **Model-learnable**: Models can be trained/prompted to follow XML conventions reliably.
3. **Strippable**: `stripNonResponseMarkup()` cleanly removes internal tags from final output.
4. **Extensible**: New tags (`<next>`, `<think>`) can be added without breaking existing parsing.

The alternative (JSON) would be even more structured but harder for models to embed naturally in text responses.

---

**Q42. Compare the system prompts of `orchestrator` vs. `executor` agents.**

**A:**

| Aspect         | Orchestrator                  | Executor                             |
| -------------- | ----------------------------- | ------------------------------------ |
| Role           | Generalist coordinator        | Code change implementer              |
| Tool access    | All 24 tools + spawn          | fs read/write + search only          |
| Decision scope | Full task + delegation        | Single bounded edit                  |
| Final answer   | Yes — owns the response       | No — returns summary to orchestrator |
| File reading   | As needed for context         | Files pre-loaded in context          |
| Key rule       | "Delegate focused side tasks" | "Read → Edit → Verify → Summarize"   |

The executor is told explicitly: "File contents are provided in your context. Only call `read_file` for files NOT already shown." This prevents redundant reads that waste tokens.

---

**Q43. "Understand first, act second. Do not guess about repository state." Why is this critical?**

**A:** LLMs have strong priors from training data. Without this rule, a model might "hallucinate" file paths, function names, or module structures based on what's common in open-source code — even though the actual repo might differ. The rule forces the agent to:

1. Call `list_directory(".")` to see the actual structure.
2. Call `read_file("src/runner.ts")` before claiming what's in it.
3. Call `search_text("class Runner")` before asserting where something is defined.

Guessing is particularly dangerous for file edits — a `str_replace` on a hallucinated `old_string` would silently fail or corrupt the file.

---

**Q44. What is the `<next>` tag and how does it help users?**

**A:** The `<next>` tag carries a short narration (≤100 words) that bridges two agent steps:

```
<next>Tracing: Entry point found. Now following the execution pipeline through the orchestrator.</next>
```

It serves as a "progress commentary" — the model explains what it just concluded and what it's about to do next. This is displayed in the TUI as a "next step" message, giving users a real-time window into the agent's reasoning without exposing the full `<think>` internal monologue.

The label requirement (`"Searching:", "Analyzing:", "Fixing:"`) forces the model to vary its language and accurately describe its current phase, preventing generic "Reading: let me check the files" for every step.

---

**Q45. What is `buildToolInstructionsPrompt()` generating?**

**A:** It generates the `## Available Tools` section of the system prompt — a structured XML block describing every tool, its parameters, and usage examples:

```xml
<tools>
  <tool name="read_file">
    Read the full text content of a file.
    Parameters:
    - path (string, required): Relative or absolute path to the file.
  </tool>
  ...
</tools>
```

Followed by concrete `<tool_call>` examples and 12 usage rules. The model needs this because:

1. It wasn't trained on this specific tool-calling format.
2. The XML format differs from OpenAI function-calling JSON.
3. Explicit examples dramatically improve tool call accuracy in smaller models.

---

**Q46. Why is the executor's output format critical?**

**A:** The executor is spawned as a child agent — its final text response IS what the orchestrator receives as the tool result. That result is then synthesized into the user's answer. If the executor returns raw JSON or code blocks, the orchestrator might pass them through verbatim, confusing users. The explicit format:

```
## What was done
## Files changed
## Key details
```

ensures every executor response is human-readable and structured consistently, regardless of which model is running.

---

**Q47. Enumerate all 22 tools and categorize them.**

**A:**

| Category             | Tools                                                                                                          |
| -------------------- | -------------------------------------------------------------------------------------------------------------- |
| **Read-only fs**     | `read_file`, `list_directory`, `search_files`, `search_text`, `code_search`, `read_subtree`, `glob`, `get_cwd` |
| **Write fs**         | `write_file`, `str_replace`, `apply_patch`                                                                     |
| **Agent lifecycle**  | `spawn_agent`, `spawn_agents`, `task_completed`, `set_output`, `set_messages`, `lookup_agent_info`             |
| **Planning/meta**    | `write_todos`, `suggest_followups`                                                                             |
| **User interaction** | `ask_user`                                                                                                     |
| **External**         | `web_search`, `read_docs`                                                                                      |
| **Terminal**         | `run_terminal_command`                                                                                         |

---

**Q48. Why does `str_replace` require exact match? Risks of fuzzy matching?**

**A:** Exact match is safer because:

1. **Uniqueness**: The replacement is only made where intended. Fuzzy matching might change the wrong occurrence.
2. **Audit trail**: If `old_string` doesn't match, the tool fails loudly rather than silently making a wrong edit.
3. **Predictability**: Users reviewing diffs can verify the exact change.

**Risks of fuzzy matching:**

- Replacing whitespace-normalized code could change indentation and break languages like Python/YAML.
- Replacing "similar" code in the wrong function/class.
- Silent data corruption with no error — the model wouldn't know the wrong location was changed.

---

**Q49. When should a coding agent use `write_file` vs. `str_replace`?**

**A:**

- **`str_replace`**: Surgical edit to an existing file. Change one function, fix one bug. Preferred because it's minimal-surface — only the changed lines are at risk.
- **`write_file`**: New files OR complete rewrites. When the file doesn't exist, or when the change is so extensive that targeted replacement would require 20+ `str_replace` calls.

**Rule of thumb**: If you'd use a diff in a code review (change < 30% of the file), use `str_replace`. If you're writing a new file from scratch or restructuring completely, use `write_file`.

The executor's prompt explicitly says: "For NEW files or FULL rewrites → `write_file`. For EXISTING files → `str_replace` (preferred)."

---

**Q50. What does `apply_patch` do? How does it use `git apply`?**

**A:**

```typescript
await writeFile(patchPath, patch, "utf-8");
const proc = Bun.spawnSync({
  cmd: ["git", "apply", "--whitespace=nowarn", patchPath],
  ...
});
```

1. Writes the unified diff patch to a temp file.
2. Runs `git apply` which applies the patch to the working tree (without committing).
3. `--whitespace=nowarn` suppresses warnings about trailing whitespace differences.

**Why `git apply` instead of a JS patch library?**

- Battle-tested: `git apply` handles edge cases (context lines, line endings, binary files) that a JS implementation would miss.
- Respects git's understanding of the repo (e.g., file modes, executable bits).
- Supports multi-file patches in one call — `str_replace` can only edit one file per call.

**Failure**: If the patch doesn't apply cleanly (context mismatch, file changed since diff was created), `git apply` exits non-zero and the error is thrown.

---

**Q51. Explain `read_subtree` and why a character budget matters with LLMs.**

**A:** `read_subtree` recursively reads an entire directory tree up to `max_chars` total characters (default 12,000). It concatenates file contents into a compact snapshot:

```
--- src/runner.ts ---
(file content)

--- src/classifier.ts ---
(file content)
```

**Why a character budget?** LLMs have a finite context window (e.g., 128k tokens ≈ ~500k characters). Sending too much:

1. Exceeds the context limit → API error or truncation.
2. Dilutes attention — the model may miss important details buried in a sea of text.
3. Increases cost and latency proportionally.

The 12,000-character default for `read_subtree` is intentionally small — it's for quick exploration, not comprehensive reading. For deep reading, the file-picker reads individual files with `read_file` (40,000-byte limit each).

---

**Q52. Explain `set_output` vs. `task_completed`.**

**A:**

- **`set_output`**: Sets the structured output data for the current agent run. Can be called multiple times (last call wins). Used by programmatic agents to return structured JSON instead of plain text. The `normalizeStructuredOutput()` function later extracts this based on `outputMode`.
- **`task_completed`**: Signals the agent is done. Breaks the tool iteration loop immediately. Optionally accepts a `summary` string that becomes the agent's final output. Used by the `reviewer` and `thinker` (which have `handleSteps` that yield `task_completed` programmatically).

Key difference: `set_output` stores data, `task_completed` terminates execution. You can call `set_output` to store data AND `task_completed` to end.

---

**Q53. Why does `ask_user` support both `questions` (array) and `question` (string)?**

**A:** The array form (`questions`) is the modern API — it supports rich question objects with `header`, `options` (multiple choice), and `description`. The string form (`question`) is labeled "legacy" — simpler models or earlier agent versions only sent a single string question.

Supporting both prevents breaking changes when older agent templates or user-defined agents call `ask_user` with the simple string form. The parsing logic in `parseAskUserQuestions()` normalizes both into the `UserQuestion[]` format:

```typescript
if (!questions.length && singleQuestion) {
  questions = [{ question: singleQuestion }];
}
```

---

**Q54. How does `web_search` work? Limitations vs. API?**

**A:**

```typescript
const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
const html = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 Santra/1.0" } });
const matches = [...html.matchAll(/class="result__a"[^>]+href="([^"]+)"[^>]*>(.*?)<\/a>/g)].slice(0, 5).map((match) => ({ url: match[1], title: match[2] }));
```

It scrapes DuckDuckGo's HTML interface (no API key needed) and extracts the first 5 result URLs and titles via regex.

**Limitations vs. a proper API:**
| HTML Scraping | Search API (e.g., Bing, SerpAPI) |
|---|---|
| Free | Costs money |
| No API key required | Requires authentication |
| Breaks when HTML structure changes | Stable structured response |
| No snippets/descriptions | Rich metadata |
| Rate limited by IP | Rate limited by API key |
| Titles only (no content) | Summaries, featured snippets |

For a production CLI tool, a proper search API would be more reliable.

---

**Q55. How does agent-registry load custom user-defined agents?**

**A:**

```typescript
const DEFAULT_AGENT_DIRS = [
  resolve(process.cwd(), ".agents"), // Project-local agents
  resolve(process.cwd(), "..", ".agents"), // Parent directory agents
  resolve(process.env["HOME"] ?? "~", ".agents"), // Global user agents
];
```

It searches these 3 directories for `.ts`, `.js`, `.mjs`, `.cjs` files, dynamically imports each with `import(pathToFileURL(fullPath).href)`, and registers the exported `AgentTemplate` object. Built-in templates (from `BUILTIN_AGENT_TEMPLATES`) are merged first, then user-defined templates override them by `id`.

**Why 3 directories?**

- **Project-local** (`.agents/`): Per-project custom agents.
- **Parent** (`../.agents/`): Monorepo root agents shared across all packages.
- **Global** (`~/.agents/`): System-wide agents used across all projects.

---

**Q56. Explain `normalizeTemplate()`.**

**A:**

```typescript
function normalizeTemplate(template: AgentTemplate): AgentTemplate {
  const normalized = { ...template };
  normalized.displayName ??= template.id;
  normalized.outputMode ??= "last_message";
  normalized.systemPrompt = buildTemplateSystemPrompt(normalized);
  return normalized;
}
```

It:

1. **Sets default `displayName`**: If not provided, uses the agent `id` as display name.
2. **Sets default `outputMode`**: Defaults to `"last_message"` (return the last assistant message as output).
3. **Builds the complete system prompt**: Calls `buildTemplateSystemPrompt()` which concatenates `systemPrompt`, `buildToolInstructionsPrompt(toolNames)`, `instructionsPrompt`, and the `spawnableAgents` list into one string.

This is the normalization step — after which, `template.systemPrompt` is the COMPLETE prompt ready to send to the LLM.

---

**Q57. What validation rules does `validateAgentTemplate()` enforce?**

**A:**

1. **`id` is required**: Agents without an ID can't be registered or retrieved.
2. **`spawnableAgents` requires `spawn_agents` tool**: If you list agents to spawn but don't include `spawn_agents` in `toolNames`, the agent can never actually spawn them.
3. **`inheritParentSystemPrompt` + `systemPrompt` conflict**: These are mutually exclusive — you either inherit the parent's prompt OR have your own. Both together is undefined behavior.
4. **`handleSteps` must be a function or string**: Prevents invalid values (e.g., `handleSteps: true`) that would crash the programmatic runner.

---

**Q58. The registry uses a module-level cached variable. What are the risks?**

**A:**

```typescript
let cachedTemplates: LoadedAgentTemplates | null = null;
let cachedErrors: AgentValidationError[] = [];
```

**Why cache?** Dynamic imports and file system reads on every agent call would add hundreds of milliseconds of latency.

**Risks:**

1. **Stale cache**: If a user modifies `.agents/my-agent.ts` while Santra is running, the cached old version is used until the process restarts. The `forceReload` option exists to handle this.
2. **Test isolation**: Tests that modify agent templates need to call `loadAgentTemplates({ forceReload: true })` to see changes.
3. **Memory**: Templates are never garbage collected. In a long-running server, this is fine. In a short-lived CLI, it's irrelevant.
4. **Module-level state**: Not thread-safe (not a concern in single-threaded Node.js/Bun).

---

**Q59. Explain the `handleSteps` generator pattern.**

**A:**

```typescript
// reviewer agent
handleSteps: function* () {
  yield "STEP_ALL";  // Run LLM with all tool iterations
  yield {
    toolName: "task_completed",
    input: { summary: "Review completed" },
  };
},
```

`handleSteps` is a generator function that yields "instructions" to the programmatic runner:

- `"STEP"`: Run the LLM for 1 turn (single tool iteration).
- `"STEP_ALL"`: Run the LLM for `maxToolIterations` turns (full autonomous run).
- `{ toolName, input }`: Execute a specific tool call programmatically.
- `{ type: "STEP_TEXT", text }`: Inject assistant text directly.
- `{ type: "GENERATE_N", count: N }`: Run the LLM N times and collect all responses.

The generator is bidirectional — after each `yield`, the runner sends back `StepExecutionResult` (tool results, messages, output) via `.next(result)`, allowing the generator to branch based on what happened.

---

## 4. Prompt Classification

**Q60. Why classify prompts into 3 buckets?**

**A:**

1. **`simple_chat`**: Skip the system prompt entirely, reply in one sentence. "hi" → "Hey! What can I help you with today?" Not "Let me inspect the repository structure..."
2. **`direct_answer`**: Use a trimmed system prompt focused on writing clear text (no tools, no file inspection). "What is async/await?" → direct explanation.
3. **`agent_task`**: Full agent pipeline with tools, file access, swarm delegation.

Without classification, every "hi" would trigger a full agent run — wasting tokens, adding latency, and giving an oddly formal response to a casual greeting. The three-bucket design matches the three natural modes a developer assistant operates in.

---

**Q61. Why does the classifier "err towards `agent_task`"?**

**A:** False positive vs. false negative analysis:

- **False positive** (routing `agent_task` through the agent pipeline when it could be `direct_answer`): Agent reads files unnecessarily, adds latency, costs tokens. **Harmless to the user's goal.**
- **False negative** (routing a real `agent_task` as `direct_answer`): The agent answers without reading files → may give wrong answers based on hallucinated file paths or outdated knowledge. **Breaks functionality.**

The cost of a false negative is much higher than a false positive. So the classifier defaults to `agent_task` for any ambiguous case.

---

**Q62. Why distinguish "hard" agent verbs from "soft" construction verbs?**

**A:**

- **Hard verbs** (`fix`, `debug`, `refactor`, `edit`, `update`, `delete`, etc.) ALWAYS imply repo operations. You can't `fix` without knowing what's broken. These unconditionally route to `agent_task`.
- **Soft construction verbs** (`create`, `write`, `build`, `generate`) may or may not imply repo operations:
  - "write an essay about testing" → `direct_answer` (no code context needed)
  - "write a function to sort an array" → `agent_task` (code artifact needed)

The distinction prevents routing "write me a haiku" through the full agent pipeline while correctly routing "write a hook for fetching data" to the agent.

---

**Q63. Explain `SOFT_CONSTRUCTION_VERB_RE.test(lower) && CODE_OBJECT_RE.test(lower)`.**

**A:** The regex `CODE_OBJECT_RE` matches: `component|function|hook|class|method|module|test|spec|service|controller|route|endpoint|middleware|schema|model|migration|interface|type|enum`

Combined rule: "A soft construction verb PLUS a code-object noun = agent task."

✅ **Matches** (→ `agent_task`):

- "create a new React **component**" (create + component)
- "write a **function** to sort an array" (write + function)
- "generate a **migration** for users table" (generate + migration)

❌ **Doesn't match** (→ `direct_answer`):

- "write me an essay about testing" (write + essay — not a code object)
- "build a mental **model** of async programming" (build + model — but `model` IS in CODE_OBJECT_RE, so this WOULD match → potential false positive, but safely routes to agent)

---

**Q64. How does the classifier distinguish "write me an essay" from "write a function"?**

**A:**

- "write me an essay about the importance of testing":
  - `SOFT_CONSTRUCTION_VERB_RE` matches "write" ✓
  - `CODE_OBJECT_RE` — "essay", "testing" don't match ✗
  - Result: Falls through to `direct_answer` (length < 300)

- "write a function to sort an array":
  - `SOFT_CONSTRUCTION_VERB_RE` matches "write" ✓
  - `CODE_OBJECT_RE` matches "**function**" ✓
  - Result: → `agent_task`

The classifier doesn't understand semantics — it uses the co-occurrence of a construction verb with a code-object noun as a heuristic. It's not perfect but it's fast and handles the most common cases correctly.

---

**Q65. The `simple_chat` check requires 3 conditions. Why all three?**

**A:** `trimmed.length < 30 && words.length <= 4 && !CODE_CHAR_RE.test(trimmed) && SIMPLE_CHAT_RE.test(lower)`

1. **`length < 30`**: "Hello, can you review auth.ts for security issues?" starts with "Hello" but is clearly not simple chat.
2. **`words.length <= 4`**: Prevents multi-word greetings that happen to start with a social word.
3. **`!CODE_CHAR_RE.test(trimmed)`**: `CODE_CHAR_RE = /[/{(]|\.[a-z]{1,4}$/i` catches file paths (`fix auth.ts`) and code patterns (`fix()`). "Hi, fix auth.ts" should not be `simple_chat`.
4. **`SIMPLE_CHAT_RE.test(lower)`**: Must actually be a greeting/acknowledgement word.

All four conditions together make the check very conservative — only clear, short, code-free social messages get this treatment.

---

**Q66. What happens with prompts > 300 characters that don't match `agent_task` signals?**

**A:**

```typescript
if (trimmed.length < 300) return "direct_answer";
// Very long prompts that didn't match a clear category → let the agent handle it
return "agent_task";
```

The assumption is: very long prompts are complex and likely involve some codebase context even if the signals aren't present. For example, a 400-character description of a complex algorithm may not contain any file extensions or hard agent verbs, but routing it through the agent (which can answer directly without using tools) is safer than the direct answer mode.

---

**Q67. How would you add a new classification bucket (e.g., `image_generation`)?**

**A:**

1. Add `"image_generation"` to `PromptClassification` type in `classifier.ts`.
2. Add detection logic in `classifyPrompt()`:
   ```typescript
   const IMAGE_GEN_RE = /\b(generate|create|draw|design)\b.*\b(image|diagram|chart|logo|icon)\b/i;
   if (IMAGE_GEN_RE.test(lower)) return "image_generation";
   ```
3. Update `runner.ts` to handle the new classification:
   ```typescript
   const systemPrompt = classification === "image_generation" ? IMAGE_GEN_PROMPT : ...
   ```
4. Add test cases in `classifier.test.ts`.
5. Update the TUI to render image generation results differently.

---

**Q68. What test cases would you add to the classifier tests?**

**A:** Missing edge cases:

- Mixed language: "Bonjour, peux-tu fixer ce bug?" — should still route to `agent_task` due to "fixer"
- Sarcastic greetings: "Great, another bug" — should NOT be `simple_chat` (starts with "Great" but it's clearly a task)
- Questions with `this`: "what does this function return?" — should be `agent_task` (codebase context)
- Very long simple chat: 31-character "Hello! How are you doing today?" — should be `direct_answer` not `simple_chat`
- Emoji in prompts: "🐛 fix the login bug" — does `HARD_AGENT_VERB_RE` match "fix" after emoji?
- Case sensitivity: "FIX THE BUG" — does the `.toLowerCase()` normalization work?

---

## 5. Streaming & Parsing

**Q69. Explain the SSE protocol. What does `data:` prefix mean?**

**A:** Server-Sent Events is a one-way HTTP streaming protocol. The server sends events in this format:

```
data: {"type":"delta","content":"Hello"}

data: {"type":"delta","content":" world"}

data: {"type":"finish"}

```

- Each event is prefixed with `data: ` followed by the payload.
- Events are separated by blank lines.
- `parseSSELine()` strips the `data:` prefix and parses the JSON payload.
- The custom `WebStreamEvent` union defines all possible event shapes: `start`, `delta`, `reasoning`, `text`, `finish`, `error`.

This is simpler than WebSockets (no bidirectional protocol) and works with standard HTTP/1.1 — no special server infrastructure needed.

---

**Q70. Why is `{ stream: true }` important for `TextDecoder`?**

**A:** When decoding chunked binary data (like a streaming HTTP response), a multi-byte character (e.g., UTF-8 emoji 🎉 = 4 bytes) might arrive split across two chunks. Without `{ stream: true }`:

- Chunk 1: `[0xF0, 0x9F]` → decoded as replacement character `?`
- Chunk 2: `[0x8E, 0x89]` → decoded as two more replacement characters

With `{ stream: true }`:

- `TextDecoder` holds buffered incomplete byte sequences internally.
- Chunk 1: holds `[0xF0, 0x9F]`, emits nothing
- Chunk 2: receives remaining bytes, emits `🎉`

This is critical for SSE parsing — a `data:` line could be split across chunk boundaries.

---

**Q71. How do `delta`, `text`, `reasoning`, and `finish` events work together?**

**A:**

```
start → delta (streaming tokens) → ... → text (final assembled text) → finish
```

- **`delta`**: Incremental token chunk for streaming display. Accumulates in `deltaText`.
- **`reasoning`**: Thinking tokens (from models with extended thinking like Claude). Forwarded as `phase.type === "thinking"`.
- **`text`**: The complete assembled response text (sent at the end). More reliable than `deltaText` (which is accumulated from streaming).
- **`finish`**: End of response. Parser stops.

The code prefers `finalText` (from `text` event) over `deltaText` (accumulated): `return { text: finalText || deltaText }`.

---

**Q72. Describe the 5 StreamParser states.**

**A:**

1. **`idle`**: Normal text output. Looking for any opening tag (`<think>`, `<status>`, `<next>`, `<tool_call>`). Emits text chunks up to the next tag.
2. **`in_thinking`**: Inside `<think>...</think>`. Content is emitted as `{ type: "thinking" }` chunks (shown in TUI as thinking steps). Stripped from final output.
3. **`in_status`**: Inside `<status>...</status>`. Content is emitted as `{ type: "status" }` (shown as brief progress updates).
4. **`in_next`**: Inside `<next>...</next>`. Content is emitted as `{ type: "next" }` (shown as "next step" narration).
5. **`in_tool`**: Inside `<tool_call name="...">...</tool_call>`. Accumulates JSON body and emits as `{ type: "tool_call", call: ToolCallRequest }`.

State transitions happen on tag boundaries. Recovery handling (`findRecoveryTagIndex`) allows the parser to exit a malformed state if a new recognized tag appears.

---

**Q73. What does `normalizeAgentMarkup()` do? Why normalize tags?**

**A:** Different LLMs use different XML conventions for thinking blocks:

- Anthropic Claude: `<thinking>...</thinking>`
- Some models: `<think>...</think>` (what the prompt requests)
- Qwen/other models: `<short>...</short>`, `<step>...</step>`, `<heading>...</heading>`

`normalizeAgentMarkup()` maps all these variants to the canonical set:

```typescript
.replace(/<thinking>/gi, "<think>")
.replace(/<short\b[^>]*>/gi, "<status>")
.replace(/<step>/gi, "<status>")
```

This makes the `StreamParser` work correctly regardless of which model is being used — it only needs to handle one canonical format.

---

**Q74. Explain `safeIndex()`. Why can't the parser just emit all buffered text?**

**A:** Problem: The buffer might end mid-tag. Example: buffer = `"Here is the file: <to"` — this might be the start of `<tool_call>`. If we emit the full buffer as text including `<to`, we'd emit a false `<to` that should be part of a tag.

`safeIndex()` finds the longest suffix of the buffer that could be a PREFIX of a known tag:

- For buffer ending in `<to`: `<tool_call` starts with `<to` → `safeIndex` = buffer.length - 3 (keep `<to` buffered)
- For buffer ending in `hello world`: no tag starts with any suffix → `safeIndex` = buffer.length (emit all)

The parser only emits text up to `safeIndex()`, keeping potential tag-start bytes buffered until more data arrives to confirm or deny.

---

**Q75. What is "recovery" in parsing context?**

**A:** Recovery handles malformed model output where a closing tag is missing. Example:

```
<think>
I should read the files.
<tool_call name="read_file">  ← no </think> before this
```

Without recovery, the parser would be stuck in `in_thinking` state consuming the `<tool_call>` as thinking content.

`findRecoveryTagIndex()` checks if a KNOWN TAG START appears in the buffer while in a different state. If `<tool_call` appears while in `in_thinking`, the parser exits the thinking state (emitting what it has) and transitions to `in_tool`. The tag itself acts as the "close" for the previous state. This makes the parser robust to models that forget closing tags.

---

**Q76. What does `sanitizeJsonLiterals()` do?**

**A:** LLMs sometimes emit literal newlines and tabs inside JSON string values (which is invalid JSON):

```json
{"content": "function foo() {
  return bar;
}"}
```

`sanitizeJsonLiterals()` scans the string character by character, tracking whether we're inside a JSON string (between unescaped `"`), and replaces literal control characters:

- `\n` → `\\n`
- `\r` → `\\r`
- `\t` → `\\t`

Result: valid JSON that `JSON.parse()` can handle. This is common with smaller models (Qwen Coder specifically mentioned in the code) that haven't fully learned JSON string escaping conventions.

---

**Q77. The `tryParseJson()` function has 4 fallback attempts. Describe each.**

**A:**

1. **Raw parse**: `JSON.parse(raw)` — fast path, works for well-formed JSON.
2. **Sanitize then parse**: `JSON.parse(sanitizeJsonLiterals(raw))` — handles literal newlines in strings.
3. **Extract first `{...}` blob, then parse**: `/\{[\s\S]*\}/.exec(raw)` extracts the first complete-looking JSON object (ignoring leading/trailing text).
4. **Extract + sanitize**: Combines extraction with sanitization for maximally malformed output.

If all 4 fail, returns `null` and the tool call parameters default to `{}`. This graceful degradation means a malformed JSON tool call results in a missing-parameter error (tool fails with a clear message) rather than a crash.

---

**Q78. How does `StreamParser.finish()` handle mid-tool-call truncation?**

**A:**

```typescript
finish(): void {
  if (this.state === "in_tool") {
    const raw = this.buffer.trim();
    if (raw && this.currentToolName) {
      const params = tryParseJson(raw);
      if (params !== null) {
        // Emit the tool call with recovered params
        this.onChunk({ type: "tool_call", call: { ... } });
      } else {
        // Can't recover — emit as text
        this.onChunk({ type: "text", content: this.buffer });
      }
    }
  }
}
```

If the model stops generating mid-tool-call (hit token limit, network error), the buffer contains partial JSON. `finish()` tries `tryParseJson()` on whatever is in the buffer — if it's parseable (e.g., the model got 95% through the JSON), the tool call is recovered and executed. If unparseable, it's emitted as text (visible to the user for debugging).

---

**Q79. How does `recoverToolCallFromText()` work?**

**A:** Some models emit tool calls as plain JSON in their text response without XML tags. The recovery heuristic:

1. Find all `{...}` JSON objects in the text via `extractJsonObjects()`.
2. For each object, try to infer the tool name from its structure:
   - Has `path`, `old_string`, `new_string` → `str_replace`
   - Has `path`, `content` → `write_file`
   - Has `pattern` → `search_files`
   - Has `query` → `search_text`
   - Has only `path` → `read_file` or `list_directory` (check text for the tool name)
3. If an explicit tool name appears in the text (e.g., "I'll call `read_file`"), prefer that.

This is a last-resort heuristic. It only applies to the 4 "main" agents (orchestrator, file-picker, reader, executor) — thinker and reviewer don't call tools at all.

---

**Q80. What does `extractJsonObjects()` do? Explain the algorithm.**

**A:** It extracts all top-level `{...}` JSON object substrings from text using brace-depth tracking:

```
text: "Here is the call: {"path": "foo.ts"} and another: {"query": "Runner"}"
         → ["{\"path\": \"foo.ts\"}", "{\"query\": \"Runner\"}"]
```

Algorithm:

1. Iterate character by character.
2. Track `inString` — when inside `"..."`, ignore braces (they're in string values).
3. Track `escaped` — when `\\` is seen inside a string, the next char is escaped (not a quote delimiter).
4. When `{` at depth 0 → record `start`.
5. Increment `depth` on `{`, decrement on `}`.
6. When `depth` reaches 0 again → extract `text[start..i+1]` as one JSON object.

String-quote tracking is critical — otherwise `{"a": "}"}` would be incorrectly split at the `}` inside the string value.

---

**Q81. Why does recovery only apply to 4 of the 6 agent types?**

**A:**

```typescript
if (!["orchestrator", "file-picker", "reader", "executor"].includes(agentId)) {
  return null;
}
```

`reviewer` and `thinker` explicitly don't call tools (their prompts say "Do not call tools"). If the reviewer emits JSON that looks like a tool call, it's almost certainly part of its review commentary (e.g., "The code should call `{ path: 'auth.ts' }` properly"). Recovering it as a tool call would be wrong. The recovery heuristic only applies where tool calls are expected.

---

## 6. Error Handling & Resilience

**Q82. Explain the 429 retry with `Retry-After` header parsing.**

**A:**

```typescript
const MAX_429_RETRIES = 3;
for (let r = 0; r < MAX_429_RETRIES && singleTurnResult.error?.startsWith("HTTP 429"); r++) {
  const delay = singleTurnResult.retryAfterMs ?? 60_000;
  await sleepMs(delay, abortSignal);
  singleTurnResult = await this.singleTurn(...);
}
```

HTTP 429 = "Too Many Requests." The `Retry-After` header tells the client how many seconds to wait. The code:

1. Parses the header: `Number(retryAfterHeader) * 1_000` (converts seconds to ms).
2. Falls back to 60,000ms (1 minute) if the header is absent — matching NVIDIA NIM's per-minute rate limit.
3. Retries up to 3 times before giving up.
4. Respects the abort signal during sleep — if the user cancels, the sleep throws `AbortError`.

---

**Q83. What does `consecutiveFailedToolOnlyTurns` track?**

**A:** It counts how many consecutive LLM turns produced ONLY failed tool calls (no successful tool calls). If a model repeatedly tries to read a non-existent file path:

- Turn 1: `read_file("wrong/path.ts")` → fails
- Turn 2: `read_file("wrong/path.ts")` → fails again

After 2 consecutive all-fail turns, the agent receives a nudge:

```
"Several recent tool calls failed. Re-evaluate your approach. Use confirmed paths from list_directory results..."
```

This breaks the failure loop without terminating the agent entirely — it gives the model a chance to take a different approach (e.g., do `list_directory` first to find the correct path).

---

**Q84. Explain the "repo read nudges" pattern.**

**A:**

```typescript
const shouldForceMoreExploration =
  repoReadNudges < 3 &&
  (agentId === "file-picker" || agentId === "reader") &&
  isBroadRepoExplanationPrompt(prompt) &&
  (readFileCount < 8 || directoryCount < 4 || isPrematureRepoExplanation(candidateFinalText));
```

For broad tasks like "explain the whole codebase" or "create a README", the file-picker and reader agents are forced to explore more if they:

- Have read fewer than 8 files, OR
- Have listed fewer than 4 directories, OR
- Are about to give a premature "I can help you..." response without real context

The nudge message: "Do not answer yet. Keep exploring the repository." forces the agent to call more tools instead of answering from limited context. Maximum 3 nudges per run to prevent infinite loops.

---

**Q85. Why is detecting "Sure, I can help" problematic for coding agents?**

**A:** `isPrematureRepoExplanation()` detects phrases like:

- "Sure, I can help you"
- "Let's start by examining"
- "I don't have direct access to the filesystem"

These indicate the model is about to describe HOW it would help instead of actually helping. In a local CLI context, the model HAS filesystem access via tools. "I don't have direct access" is flat-out wrong and signals the model is hallucinating a chatbot persona instead of acting as a tool-using agent.

These phrases typically appear when a model finishes its `<think>` block and starts writing a response before actually using any tools. Detecting and suppressing them forces the model to use tools first.

---

**Q86. How does `buildContinuationMessage()` enable error recovery?**

**A:** When a swarm run fails (network error, abort, tool crash), the runner builds a continuation message:

```
Continuation context for: fix the bug in auth.ts
Recent progress: Reading auth.ts -> Searching for bug -> Analyzing error handling
Recent tool results:
- read_file on auth.ts
- search_text: found 3 matches
Last error: HTTP 503: Service Unavailable
Resume from this exact point. Do not restart from the repository root.
```

This is appended to the message history. The user can then retry the request — the new run starts with this context and picks up from where it failed rather than starting over from scratch. This dramatically reduces wasted work on transient failures.

---

**Q87. Why build a fallback `fallbackSearchText()` when ripgrep isn't installed?**

**A:** `ripgrep` is not guaranteed to be available on all systems (e.g., a fresh Ubuntu install, Docker containers, Windows). Without a fallback, `search_text` calls would fail with "Executable not found" errors, making the entire agent unable to search code.

The fallback is a pure-JS grep that:

1. Walks the directory tree manually (respecting `IGNORED_NAMES`).
2. Reads each file and checks for substring matches.

**Trade-offs:**

- **Slower**: JS file reads + string scanning vs. compiled ripgrep.
- **No regex**: The fallback uses simple `string.includes(needle.toLowerCase())` — no regex support.
- **Same interface**: Returns the same JSON structure, so the agent doesn't know which engine ran.

The `engine` field in the result (`"rg"` vs `"fallback"`) lets operators diagnose which path was taken.

---

**Q88. The `getCandidateEndpoints()` tries ports 3000-3005. Why?**

**A:** In development, `next dev` starts on port 3000 by default, but if 3000 is occupied (another app, previous Santra instance), Next.js auto-increments to 3001, 3002, etc. Without the multi-port probe, the CLI would fail to connect if the web server happened to land on port 3001.

The logic:

1. Only applies when running on localhost (not with a custom `WEB_ENDPOINT`).
2. Tries each candidate endpoint.
3. If a 404 or 405 response comes back on any port except the last, try the next.
4. Records the successful endpoint as `this.activeEndpoint` for future calls.

This is a quality-of-life feature for local development — reduces the "why isn't the CLI connecting?" debugging sessions.

---

**Q89. Explain the file change review gate.**

**A:** When `onFileChangeReview` is provided (by the TUI), every `str_replace` or `write_file` call pauses and asks:

1. **`keep`**: Accept the change, continue.
2. **`revert`**: Undo the change (run `str_replace` in reverse or restore from cached original content), tell the model "User rejected this change."
3. **`feedback`**: Accept the change but append a message to the tool result: "User feedback: Please use tabs instead of spaces." The model receives this feedback in the next turn and can adjust.

This creates a human-in-the-loop review system where every file modification is shown as a diff for approval before the agent continues.

---

**Q90. How does `str_replace` revert work?**

**A:**

```typescript
if (feedback.decision === "revert") {
  await executeToolCall({
    id: call.id + "_revert",
    name: "str_replace",
    parameters: { path: filePath, old_string: newStr, new_string: oldStr },
  });
}
```

For `str_replace`: Run the same tool but with `old_string` and `new_string` swapped — the new content becomes what we search for, and we replace it with the original.

For `write_file`: The original content was cached before writing:

```typescript
const original = await readFile(filePath, "utf-8");
originalFileContent.set(call.id, original);
```

Revert = write the cached original content back.

---

**Q91. What happens when a user chooses `decision: "feedback"`?**

**A:**

```typescript
if (feedback.decision === "feedback") {
  allToolResults.push(result); // Record success
  resultBlocks.push(`<tool_result name="${call.name}" id="${call.id}">\n${result.output}\nUser feedback: ${feedback.message}\n</tool_result>`);
}
```

The change IS applied (unlike "revert"), but the tool result message includes the user's feedback appended to the normal success output. The model sees this feedback in its next turn and can decide to:

- Make a follow-up `str_replace` to adjust the change.
- Accept the feedback and note it for future changes.
- Ask the user for clarification.

This is more nuanced than revert — the model can learn from feedback without completely undoing its work.

---

## 7. CLI / TUI

**Q92. What is Ink? Why use React for a terminal UI?**

**A:** Ink is a React renderer for terminal interfaces. Instead of rendering to the DOM, it renders to the terminal using ANSI escape codes. You write React components (`<Box>`, `<Text>`, `<Spinner>`) and Ink handles layout (flexbox in the terminal!), color, and re-rendering.

**Why React?**

1. **Declarative**: Describe WHAT the UI should look like based on state, not HOW to draw it. When streaming output changes, just update state and Ink re-renders.
2. **Component model**: Spinner, message list, input box are reusable components.
3. **Hooks**: `useState`, `useEffect` manage streaming state cleanly.
4. **`incrementalRendering: true, maxFps: 60`**: Renders at up to 60 FPS — smooth streaming text display.

---

**Q93. Explain `isInstallCommand` as a type guard.**

**A:**

```typescript
type Command = "install-shell" | "--install-shell" | "-i";

function isInstallCommand(value: string | undefined): value is Command {
  return value === "install-shell" || value === "--install-shell" || value === "-i";
}
```

This is a **user-defined type guard** — the return type `value is Command` tells TypeScript that inside an `if (isInstallCommand(command))` block, `command` is narrowed from `string | undefined` to `Command`. Without this, TypeScript would keep `command` as `string | undefined` even after the check. The function also documents the exhaustive list of valid install commands in one place.

---

**Q94. Why use managed blocks in `.zshrc` instead of just appending?**

**A:** The managed block:

```bash
# >>> Santra CLI managed block >>>
export SANTRA_HOME="$HOME/.santra"
if command -v npm > /dev/null 2>&1; then
  export PATH="$(npm prefix -g 2>/dev/null)/bin:$PATH"
fi
# <<< Santra CLI managed block <<<
```

**Problems with simple append:**

1. **Duplicate entries**: Running `npm install -g santra` multiple times would add multiple `PATH` exports.
2. **No update path**: If the managed content needs to change in a new version, there's no way to find and update the old append.

**Managed blocks solve this:**

1. `upsertManagedBlock()` checks if `MANAGED_BLOCK_START` already exists — if so, skip.
2. Future versions can search for the block markers and replace the content between them.
3. Users can identify and manually remove Santra's contribution to their shell profile.

---

**Q95. How does `upsertManagedBlock()` achieve idempotency?**

**A:**

```typescript
function upsertManagedBlock(filePath) {
  const current = fs.existsSync(filePath) ? fs.readFileSync(filePath, "utf8") : "";

  if (current.includes(MANAGED_BLOCK_START)) {
    return { filePath, changed: false }; // Already exists — skip
  }

  const next = current ? `${current.trimEnd()}\n\n${MANAGED_BLOCK}\n` : `${MANAGED_BLOCK}\n`;
  fs.writeFileSync(filePath, next, "utf8");
  return { filePath, changed: true };
}
```

1. Check if the start marker already exists in the file.
2. If yes → return `changed: false`, don't touch the file.
3. If no → append the block with proper spacing.

Running this 10 times produces the same result as running it once. The `changed` flag lets the caller report "already configured" vs. "updated" without the user thinking something changed when it didn't.

---

**Q96. Explain the `Client` class. Why lazily create `Runner` and cache by `authHeadersKey`?**

**A:**

```typescript
private getRunner(): Runner {
  const santraConfig = readConfig() ?? getDefaultHostedConfig();
  const authHeaders = santraConfig ? getAuthHeaders(santraConfig) : undefined;
  const nextKey = JSON.stringify(authHeaders ?? null);

  if (!this.runner || this.authHeadersKey !== nextKey) {
    this.authHeadersKey = nextKey;
    this.runner = new Runner({ endpoint: this.endpoint, authHeaders });
  }
  return this.runner;
}
```

**Why lazy?** The runner is created on first use, allowing the user to configure their API keys after the CLI starts (e.g., run `/setup` in the TUI).

**Why cache by `authHeadersKey`?** If the user changes their API key mid-session (runs `/setup` again), the config changes. The key `JSON.stringify(authHeaders)` detects this change and creates a fresh `Runner` with the new headers. Without caching, every `client.run()` would create a new `Runner` — unnecessary overhead.

---

**Q97. How does the trial token system work?**

**A:**

```typescript
if (usingHostedAccess(currentConfig)) {
  const trial = readTrialState();
  if (trial.remainingTokens <= 0) {
    return { ..., output: { type: "error", message: "Your Santra hosted trial is out of tokens..." } };
  }
}
// After run:
consumeTrialTokens(promptTokens + outputTokens + historyTokens);
```

1. **`readTrialState()`**: Reads remaining tokens from a local file (`~/.santra/trial.json` or similar).
2. **Gate check**: If 0 tokens remain, reject the request immediately with a friendly message directing the user to set up their own API key.
3. **`estimateTokens()`**: Rough token estimation (likely character-count / 4 as a heuristic).
4. **`consumeTrialTokens()`**: Deducts estimated usage from the local trial state.

This is a local, honor-system token budget — not server-enforced. It's designed for the hosted trial mode where Santra pays for the API calls.

---

**Q98. What are common token estimation strategies?**

**A:**

- **Character count / 4**: Rough heuristic — English text averages ~4 chars per token. Fast, no dependencies.
- **Word count × 1.3**: Words × 1.3 ≈ token count for English.
- **Tiktoken**: OpenAI's exact tokenizer library. Precise but adds a dependency and compute.
- **Model-specific tokenizers**: Hugging Face tokenizers for different models. Most accurate.

The project uses `estimateTokens()` — likely character-based — because:

1. Exact token counts require the specific model's tokenizer.
2. For billing estimation (not hard limits), ±20% accuracy is acceptable.
3. No extra dependency needed.

---

**Q99. Why does the Client inject a `systemMessage` as the first message?**

**A:**

```typescript
this.systemMessage = { role: "system", content: agent.description };
// ...
previousMessages = [this.systemMessage];
```

The system message is the agent's identity and rules. It must be the first message in every conversation. Without it:

- The model doesn't know it's Santra.
- It doesn't know the tool calling format.
- It doesn't know the core mandates (understand first, act second, etc.).

When continuing a conversation (`previousState.messages.length > 0`), the system message is already embedded in `previousMessages` (it was added in the previous turn), so it doesn't need to be re-added.

---

## 8. Programmatic Agent Runner

**Q100. How does `runProgrammaticAgent` differ from `BaseAgent.run()`?**

**A:**
| `BaseAgent.run()` | `runProgrammaticAgent()` |
|---|---|
| Autonomous LLM control flow | Generator-controlled step-by-step flow |
| Model decides when to call tools | Generator dictates each step |
| Exits when model produces no tool calls | Exits when generator is done |
| Used for all normal agents | Used for agents with `handleSteps` |
| Opaque — hard to control externally | Transparent — generator has full control |

`runProgrammaticAgent` was designed for agents like `reviewer` and `thinker` that need a fixed workflow: "run the LLM once on the full context, then emit `task_completed`" — not an open-ended "run until the model decides to stop."

---

**Q101. Difference between `"STEP"` and `"STEP_ALL"` yields.**

**A:**

- **`"STEP"`**: Run the LLM for exactly 1 turn (1 model call + its tool calls). `maxToolIterations: 1`. After the turn, the generator receives the result and can branch.
- **`"STEP_ALL"`**: Run the LLM for up to `maxToolIterations` turns — a full autonomous run. The generator doesn't intervene until the inner `BaseAgent.run()` completes naturally.

`reviewer` uses `STEP_ALL` because it wants the model to fully process all context and write a complete review without interruption. If it used `STEP`, the generator would have to handle multiple turns manually.

---

**Q102. What does `GenerateN` do?**

**A:**

```typescript
{ type: "GENERATE_N", count: 3 }
```

Runs the LLM `count` times in sequence (with the same messages) and collects all responses as `nResponses: string[]`. Use cases:

1. **Sampling diversity**: Generate 3 different implementations and pick the best.
2. **Majority voting**: Compare 3 responses to identify consensus.
3. **Coverage**: Generate multiple test cases and combine them.

The generator receives all N responses and can choose which to use as the final output.

---

**Q103. Explain bidirectional communication in JavaScript generators.**

**A:**

```typescript
// Generator function
function* handleSteps() {
  const result1 = yield "STEP_ALL";  // Pause, send "STEP_ALL" to runner
  // result1 is what runner sent back via .next(result1)

  const result2 = yield { toolName: "task_completed", input: {} };
}

// Runner (caller)
const gen = handleSteps({...});
const step1 = gen.next(initialState);    // step1.value === "STEP_ALL"
const step2 = gen.next(executionResult); // executionResult is received as result1
```

`yield` is a two-way channel:

- **Outward** (generator → runner): `yield value` sends `value` to the caller.
- **Inward** (runner → generator): `gen.next(data)` sends `data` back as the result of `yield`.

This allows the generator to pause, let the runner execute a step, then resume with the results — perfect for controlling an AI agent's step-by-step execution.

---

**Q104. Why support `eval()` for `handleSteps` as a string?**

**A:** Agent templates need to be serializable (JSON-encodable) for:

1. **Storage**: Saving templates in a database or config file.
2. **Transport**: Sending templates over HTTP from a server to the CLI.
3. **Dynamic loading**: Users defining agents in YAML/JSON without writing `.ts` files.

Generator functions are not JSON-serializable. Solution: store them as their `.toString()` representation (the source code string) and reconstruct via `eval()`.

**The `(0, eval)()` pattern** is an indirect eval — it runs in the global scope rather than the current module scope. This avoids accidentally capturing local variables in the generated closure.

**Security**: Only safe because the templates come from the user's own `.agents/` directory. In a server context, this would require a VM sandbox.

---

**Q105. How does `normalizeStructuredOutput()` handle 3 output modes?**

**A:**

```typescript
function normalizeStructuredOutput(outputMode, messages, fallbackText, structuredOutput) {
  if (outputMode === "all_messages") return messages; // Full conversation
  if (outputMode === "structured_output") return structuredOutput ?? { text: fallbackText };
  return fallbackText; // "last_message" — just the text
}
```

- **`last_message`** (default): Return the last assistant text. Used for most agents.
- **`all_messages`**: Return the entire `Message[]` array. Used when a parent agent needs the full conversation for context injection.
- **`structured_output`**: Return whatever was set via `set_output` tool — a JSON object. Used for programmatic pipelines where the caller needs typed data, not text.

The `orchestrator` uses `"last_message"`. The `reviewer` and `thinker` also use `"last_message"` (their last message is their review/conclusion).

---

## 9. Tool Execution

**Q106. Why truncate file reads at 40,000 bytes?**

**A:** LLM context windows are finite. Common limits:

- 128k tokens ≈ ~500k characters for large models
- 8k tokens ≈ ~30k characters for small models

A file larger than 40KB (e.g., a compiled `dist/bundle.js` or a large data file) would:

1. Consume most/all of the context window.
2. Leave no room for the model's reasoning, tool results, or response.
3. Slow the API call significantly (more tokens = slower).

40,000 bytes (~40KB) comfortably covers any real source file. The agent is informed of truncation via `"[...file truncated — N bytes total, showing first 40000]"` so it knows the file is larger and can request specific sections via `search_text`.

---

**Q107. `str_replace` uses `content.replace(oldString, newString)` — is replacing only the first occurrence intentional?**

**A:** Yes, intentional. The tool description says "old_string must be **unique** in the file." If `old_string` isn't unique, `str_replace` SHOULD fail (or at least warn) because the model might be replacing the wrong occurrence.

The implementation doesn't check uniqueness — it silently replaces the first occurrence. This could be a bug if the same string appears multiple times. A safer implementation would:

1. Count occurrences with `content.split(oldString).length - 1`.
2. If `count > 1`, return an error: "old_string found N times — make it more specific."

This is a known limitation in the current implementation.

---

**Q108. What does `IGNORED_NAMES` filter out? Why hide them?**

**A:**

```typescript
const IGNORED_NAMES = new Set([
  "node_modules",
  ".git",
  ".santra-logs",
  ".next",
  "dist",
  "build",
  "out",
  ".cache",
  "coverage",
  "__pycache__",
  ".DS_Store",
  "bun.lock",
  "package-lock.json",
  "yarn.lock",
  "pnpm-lock.yaml",
  "codebuff.txt",
]);
```

These are filtered from `list_directory()` because:

- **`node_modules`**: Millions of lines of third-party code — irrelevant to the project's source.
- **`.git`**: Git internals — not source code.
- **`.next`, `dist`, `build`**: Compiled output — agents should edit source, not compiled output.
- **Lock files**: Generated, not human-authored — don't need to be read or edited.
- **`.DS_Store`**: macOS metadata — not relevant to code.

Without filtering, `list_directory(".")` would return a massive list, overwhelming the model's attention and causing it to explore `node_modules` instead of actual source files.

---

**Q109. `handleSearchText()` uses `Bun.spawnSync()` to invoke ripgrep — why synchronous?**

**A:** `spawnSync` blocks the event loop until the child process completes. For short-lived commands like ripgrep (which finishes in milliseconds to seconds), this is acceptable.

**Why not async `spawn()`?**

1. Simpler code — no callback/Promise wrapping needed.
2. For Bun's single-threaded runtime, blocking for ripgrep (< 1 second typically) doesn't meaningfully impact throughput since we're waiting for it anyway.
3. The overall `handleSearchText` is already `async` — the caller awaits it.

**When async would be better:** For long-running commands via `run_terminal_command` (e.g., test suites, builds), async with timeout would be preferred. Note that `run_terminal_command` ALSO uses `spawnSync` with a `timeout` option.

---

**Q110. Explain `handleReadSubtree()` recursive directory walker.**

**A:**

```typescript
const walk = async (relPath: string) => {
  if (total >= maxChars) return;  // Budget exhausted
  const entries = await readdir(abs, { withFileTypes: true });

  for (const entry of entries) {
    if (total >= maxChars) break;
    if (IGNORED_NAMES.has(entry.name) || entry.name.startsWith(".")) continue;

    if (entry.isDirectory()) {
      sections.push(`## ${childRel}/`);
      await walk(childRel);
    } else {
      const raw = await readFile(...);
      const snippet = raw.slice(0, remaining);  // Only take what fits in budget
      sections.push(`--- ${childRel} ---\n${snippet}`);
      total += snippet.length;
    }
  }
};
```

Budget distribution: Files are read in directory order. Each file gets `Math.min(fileSize, remainingBudget)` characters. There's no per-file limit — a large first file could consume the entire budget. This is by design for `read_subtree` which is meant for small directories. For large codebases, the file-picker agent uses individual `read_file` calls instead.

---

**Q111. Why `["zsh", "-lc", command]` for `run_terminal_command`?**

**A:**

- `zsh`: Use zsh shell (matches macOS default, supports modern shell features).
- `-l` (login): Load the user's full login environment — `PATH`, `NVM_DIR`, language version managers, etc. Without `-l`, tools like `node`, `python`, `bun` installed via version managers wouldn't be found.
- `-c command`: Execute the given command string.

**Example**: A user runs `npm test`. Without `-l`, `PATH` doesn't include `~/.nvm/versions/node/v20.0.0/bin/` → `npm` not found. With `-l`, the full login environment is loaded → `npm` works.

**Trade-off**: `-l` is slower (loads all shell startup files) but necessary for full tool access.

---

**Q112. How would you refactor the `executeToolCall()` switch to a registry pattern?**

**A:**

```typescript
// Current:
switch (call.name) {
  case "read_file":
    output = await handleReadFile(call.parameters);
    break;
  // ... 20 more cases
}

// Registry pattern:
type ToolHandler = (params: Record<string, unknown>) => Promise<string>;
const TOOL_HANDLERS: Record<ToolName, ToolHandler> = {
  read_file: handleReadFile,
  write_file: handleWriteFile,
  // ...
};

const handler = TOOL_HANDLERS[call.name];
if (!handler) throw new Error(`Unknown tool: ${call.name}`);
output = await handler(call.parameters);
```

**Trade-offs:**
| Switch | Registry |
|---|---|
| TypeScript exhaustiveness checking | Need separate exhaustiveness check |
| Easy to read linearly | More modular — each handler can be in its own file |
| Adding tools requires editing switch | Adding tools just adds to registry object |
| No tree-shaking opportunity | Unused tools could be tree-shaken |

The registry pattern is more extensible for a growing tool set.

---

**Q113. Why write a temp file and run `git apply` for patches?**

**A:** Unified diff patches are complex documents with:

- File headers (`--- a/foo.ts`, `+++ b/foo.ts`)
- Hunk headers (`@@ -10,7 +10,8 @@`)
- Context lines (3 lines before/after each change)
- Line endings (LF vs CRLF)
- Binary patches

Implementing correct patch application in JavaScript is non-trivial. `git apply`:

1. Already handles all these cases correctly.
2. Provides meaningful error messages ("patch does not apply").
3. Is available on any system with git (which is required for version control anyway).

Writing to a temp file (`/tmp/santra-{timestamp}-{random}.patch`) is necessary because `git apply` expects a file path, not stdin. The temp file is not cleaned up — a minor resource leak but harmless for a short-lived CLI tool.

---

**Q114. Explain `normalizeToolCall()`. Why normalize parameter names?**

**A:** Different LLM models use different parameter naming conventions despite being instructed to use specific names. For example:

- Model trained on Python might use `file_path` instead of `path`.
- Another model might use `filepath` or `pathname`.
- For search: `search` instead of `query`, `term` instead of `query`.

`normalizeToolCall()` maps aliases to the canonical parameter names:

```typescript
const pathAlias = firstString(parameters, ["path", "file", "file_path", "filepath", "pathname", "target", "dir", "directory", "source"]);
if (pathAlias && typeof parameters["path"] !== "string") {
  parameters["path"] = pathAlias;
}
```

This dramatically improves tool call success rates with non-fine-tuned models — the tool handlers receive consistent parameter names regardless of the model's naming style.

---

**Q115. What does `getMissingRequiredParams()` check?**

**A:**

```typescript
function getMissingRequiredParams(call: ToolCallRequest): string[] {
  const definition = getToolDefinition(call.name);
  return Object.entries(definition.parameters)
    .filter(([, schema]) => schema.required)
    .map(([name]) => name)
    .filter((name) => {
      const value = call.parameters[name];
      return value === undefined || value === null || (typeof value === "string" && value.trim().length === 0);
    });
}
```

It returns the names of REQUIRED parameters that are missing or empty strings. If any are missing, the call is rejected with feedback:

```
Invalid tool call: missing required parameter(s): path. Retry the same tool with valid JSON arguments.
```

This catches the pattern where models send `{}` for tools that require parameters — instead of executing with defaults, the model is told to provide the missing parameters.

---

**Q116. Why does `normalizeToolOutputValue()` try to unwrap nested JSON and extract keys?**

**A:** Tool results need to be displayed as readable text in the conversation. Raw JSON like `{"text": "file contents here"}` is verbose — the model should see just the content. The function:

1. Tries to parse JSON strings.
2. For objects, looks for common "payload" keys: `text`, `content`, `summary`, `message`, `output`, `data`.
3. Returns the value of the first found key.

This extracts the "meat" from tool responses. For `set_output`, the `data` field is the user's actual structured output. For `task_completed`, the `summary` field is the completion message. Without this, the model would need to re-parse JSON to find these values.

---

## 10. Web Application

**Q117. Why manually load the root `.env` in `next.config.ts`?**

**A:** Next.js by default only loads `.env` files from the **current directory** (where `next.config.ts` lives — the `web/` directory). In a monorepo:

```
santra-cli/          ← root .env (with API keys, WEB_ENDPOINT, etc.)
├── web/             ← Next.js runs from here
│   └── next.config.ts
```

Running `bun run web` from the root (`cd web && bun run dev`) makes the working directory `web/`. Next.js looks for `web/.env` — which doesn't exist. The actual secrets are in `santra-cli/.env`.

The manual `loadRootEnv()` reads the parent directory's `.env` and sets `process.env[key]` for any key not already set. The "not already set" check means environment variables injected by CI/CD or the deployment platform take precedence over the `.env` file.

---

**Q118. Why does `loadRootEnv()` strip quotes from values?**

**A:** Shell `.env` files sometimes quote values:

```bash
ANTHROPIC_API_KEY="sk-ant-abc123"    # Double quoted
NVIDIA_BASE_URL='https://example.com' # Single quoted
```

Without stripping: `process.env.ANTHROPIC_API_KEY` would be `'"sk-ant-abc123"'` (with literal quotes). `fetch()` headers would send `"sk-ant-abc123"` (with quotes) which would fail authentication.

The parser:

```typescript
const isSingleQuoted = value.startsWith("'") && value.endsWith("'");
const isDoubleQuoted = value.startsWith('"') && value.endsWith('"');
if ((isSingleQuoted || isDoubleQuoted) && value.length >= 2) {
  value = value.slice(1, -1);
}
```

**Limitation**: Doesn't handle multiline values (`VALUE="line1\nline2"`) or escaped quotes inside values (`VALUE="it's here"`). These edge cases would require a proper `.env` parser like `dotenv`.

---

**Q119. Describe a typical OAuth login flow for this app.**

**A:**

1. **CLI initiates**: Calls `createLoginSession()` to generate a UUID token, stores pending session in `~/.santra/login-sessions/{token}.json`.
2. **Opens browser**: `buildLoginUrl(token)` → `http://localhost:3000/login/{token}` — user sees the login page.
3. **User chooses provider**: GitHub or Google OAuth redirect.
4. **OAuth callback**: Provider redirects to `http://localhost:3000/login/{token}/complete?code=...`
5. **Server completes session**: Exchanges OAuth code for user info, calls `completeLoginSession(token, provider)` to mark session as completed.
6. **CLI polls/listens**: Calls `consumeCompletedLoginSession(token)` — once completed, reads provider from the session file, deletes it (one-time use), and stores the auth credentials.

The token serves as a shared secret between the CLI (which generated it) and the web server (which completes it). No sensitive data passes through the browser URL — just the opaque token.

---

**Q120. Why have both CLI and web interface sharing the same agent runtime?**

**A:** The web interface (`web/`) is the MODEL SERVER — it hosts the `/api/v1/completions` endpoint that the CLI calls. The CLI is the CLIENT — it:

1. Sends prompts to the web endpoint.
2. Receives SSE streaming responses.
3. Executes tool calls LOCALLY (file reads, writes, shell commands).

This separation means:

- The web server handles LLM provider auth, model selection, billing.
- The CLI has local filesystem access for tool execution.
- The web server never touches the user's local files.
- A hosted Santra instance can serve multiple CLI users simultaneously.

The `agent-runtime` package runs on the CLIENT (CLI) side for tool execution, not the server side.

---

## 11. Authentication & Security

**Q121. Explain the 4 login session lifecycle functions.**

**A:**

1. **`createLoginSession(token?)`**: Creates a JSON file `~/.santra/login-sessions/{uuid}.json` with `status: "pending"`. Returns the record.
2. **`readLoginSession(token)`**: Reads and parses the session file. Returns `null` if not found.
3. **`completeLoginSession(token, provider)`**: Called by the web server after OAuth success. Updates status to `"completed"` and adds the `provider` field.
4. **`consumeCompletedLoginSession(token)`**: Called by the CLI to check if login is done. If `status === "completed"`, reads the record, DELETES the file, and returns the record. One-time use.

The file deletion in `consume` ensures the token can't be reused and the session files don't accumulate indefinitely.

---

**Q122. Why delete the session file after reading in `consumeCompletedLoginSession()`?**

**A:** This implements a **one-time token** (nonce) pattern:

1. **Security**: Once consumed, the token is invalid. If an attacker reads the session directory, they find only stale pending sessions, not usable completed ones.
2. **Cleanup**: Without deletion, completed sessions would accumulate in `~/.santra/login-sessions/` indefinitely.
3. **State machine**: The lifecycle is strictly `pending → completed → consumed (deleted)`. After deletion, there's no ambiguity about session state.

If the CLI crashes after reading but before processing, the session is lost. The user would need to log in again — acceptable trade-off for security simplicity.

---

**Q123. Security implications of file-based session storage.**

**A:**
**Risks:**

- **File permissions**: If `~/.santra/login-sessions/` is world-readable, other users on the same system could read session tokens.
- **Disk-based attacks**: If the disk is compromised (stolen laptop), session files could be extracted.
- **No expiration**: Pending sessions never expire (no `createdAt` check in `readLoginSession`).

**Mitigations:**

- `ensureDir()` uses `fs.mkdirSync(SESSION_DIR, { recursive: true })` — relies on umask for permissions (typically 700 or 755 for user home directories).
- Sessions are short-lived (login flow completes in seconds).
- Tokens are UUIDs (128-bit random) — brute-force resistant.

**Better approach for production:** Use OS keychain (macOS Keychain, Linux Secret Service) via a library like `keytar`. This provides proper OS-level access controls.

---

**Q124. How does `AuthProvider` constrain the login flow?**

**A:**

```typescript
export type AuthProvider = "github" | "google";
```

This literal union type means:

1. `completeLoginSession(token, "github")` ✓
2. `completeLoginSession(token, "twitter")` ✗ — TypeScript error
3. The `LoginSessionRecord` stores the provider, giving typed information about HOW the user authenticated.
4. Downstream code can `switch(session.provider)` with exhaustiveness checking — if Google login returns different user data than GitHub, the handler can be tailored.
5. Adding a new provider requires updating the type AND all switch statements — TypeScript enforces completeness.

---

**Q125. Why use `.env.example` to document secrets? Why not a secrets manager?**

**A:** `.env.example` is the conventional way to document what environment variables a project needs without committing actual secrets. Benefits:

- **Discoverable**: New developers immediately know what to configure.
- **Version controlled**: The variable names and descriptions are tracked in git.
- **Copy-paste workflow**: `cp .env.example .env && fill in values`.

**Why not a secrets manager (Vault, AWS Secrets Manager)?**

- This is a local CLI tool — requiring Vault access to run it locally would be unreasonable friction.
- API keys are developer-owned personal credentials, not organizational secrets.
- The complexity overhead of a secrets manager outweighs benefits for a developer tool.

For the hosted server component in production, secrets managers (or platform secrets like Fly.io secrets) would be appropriate.

---

## 12. Testing

**Q126. How does Bun's test runner differ from Jest?**

**A:**
| Feature | Bun test | Jest |
|---|---|---|
| Speed | ~100x faster (no transpilation) | Slower (requires Babel/TS transform) |
| TypeScript | Native — no setup | Requires `ts-jest` or `babel-jest` |
| API compatibility | `describe`, `test`, `expect` — Jest-compatible | Same |
| Setup | Zero config for TS projects | Needs `jest.config.ts` |
| Coverage | Built-in | Needs separate plugin |
| Mocking | `mock()` similar to `jest.fn()` | Extensive mock system |
| Watch mode | `bun test --watch` | `jest --watch` |

Bun test works because Bun runs TypeScript natively — no compilation step. The `bun:test` import (`import { describe, expect, test } from "bun:test"`) is the Bun-specific entry point, though `@types/bun` makes it type-safe.

---

**Q127. What test categories exist in the classifier tests?**

**A:** Seven `describe` blocks:

1. **`simple_chat`**: "hi", "hello", "thanks" etc. — 8 tests.
2. **`direct_answer`**: "what is a React hook?", "explain async/await" — 11 tests.
3. **`agent_task — file extension refs`**: "what does runner.ts do?" — 3 tests.
4. **`agent_task — hard agent verbs`**: "fix the bug", "debug the login flow" — 6 tests.
5. **`agent_task — codebase context`**: "explain this codebase", "how does this project work?" — 10 tests.
6. **`agent_task — construction verb + code object`**: "create a new React component" — 7 tests.
7. **`agent_task — edge cases`**: Empty string, whitespace-only — 2 tests.

Total: 47 tests. Good coverage of the happy path and key edge cases.

---

**Q128. Why does empty input `""` → `agent_task`?**

**A:**

```typescript
if (!trimmed) return "agent_task";
```

An empty prompt is ambiguous — the agent is the best equipped to handle it. Possible behaviors:

- The orchestrator could ask the user what they need.
- It could inspect the repo to offer suggestions.
- It might use `ask_user` to request clarification.

Routing empty input to `simple_chat` would produce a brief "Hey!" response. Routing to `direct_answer` would produce an explanation with no context. Routing to `agent_task` lets the agent decide — which might be more useful.

---

**Q129. What's missing from the test suite?**

**A:** Major gaps:

1. **No `Runner` tests**: The swarm/single-agent routing decision isn't tested.
2. **No `Client` tests**: Token consumption, auth header caching, trial state management.
3. **No `Swarm` tests**: Agent spawning, tool execution, error handling, abort.
4. **No `BaseAgent` tests**: SSE parsing, retry logic, tool call recovery.
5. **No integration tests**: End-to-end prompt → tool execution → response.
6. **No `local-runner` tests** (except a separate file that's minimal): File operations, search, terminal commands.
7. **No agent template validation tests**: Custom agent loading, validation errors.

The parser has some unit tests. The classifier has good unit tests. Everything else relies on manual testing.

---

**Q130. How would you add integration tests for the Swarm?**

**A:**

1. **Mock the LLM endpoint**: `Bun.serve()` or `msw` to intercept HTTP calls and return canned SSE responses.
2. **Mock the file system**: Use a temp directory (`mkdtemp`) with test fixture files.
3. **Test scenarios**:
   ```typescript
   test("reads and explains a file when asked", async () => {
     const swarm = new Swarm("http://localhost:3999", {});
     // Mock server returns: status + read_file tool call + file content + final answer
     const state = await swarm.run({ task: "what does runner.ts do?", endpoint: "..." });
     expect(state.finalOutput).toContain("Runner");
     expect(state.toolCallResults.some((r) => r.name === "read_file")).toBe(true);
   });
   ```
4. **Test error recovery**: Mock server that returns 429 first, then succeeds.
5. **Test abort**: AbortController that triggers after 500ms.
6. **Test file change review**: Custom `onFileChangeReview` that always returns "revert".

---

## 13. Build & Tooling

**Q131. What advantages does Bun offer over Node.js + npm?**

**A:**
| Feature | Bun | Node.js + npm |
|---|---|---|
| TypeScript | Native (no transpilation) | Requires ts-node or build step |
| Speed | ~3x faster runtime | Standard baseline |
| Package install | Much faster (`bun install`) | Slower |
| Built-in test runner | `bun test` | Need Jest/Vitest |
| `.env` loading | Automatic | Need `dotenv` package |
| Glob API | `new Bun.Glob()` built-in | Need `glob` package |
| `spawnSync` | Built-in `Bun.spawnSync()` | `child_process.spawnSync()` |
| Native SQLite | Built-in | Need `better-sqlite3` |

For a dev tool, the biggest win is **zero build step** — the CLI runs TypeScript directly, making the development loop much faster.

---

**Q132. Explain the CLI build command: `bun build index.ts --target node --format esm --outfile dist/santra.mjs --packages bundle`.**

**A:**

- `bun build index.ts`: Entry point — bundle starting from `index.ts`.
- `--target node`: Output is for Node.js runtime (not browser, not Bun — so it works with `node` and `npx`).
- `--format esm`: Output as ES Module (`import`/`export`). Required for `"type": "module"` in package.json.
- `--outfile dist/santra.mjs`: Output file. `.mjs` extension explicitly marks it as ES Module for Node.js.
- `--packages bundle`: Bundle ALL dependencies (including `node_modules`) into the output file. This means the installed CLI is self-contained — users don't need to `npm install` separately.

The result is a single file that `node dist/santra.mjs` or `npx santra` can execute.

---

**Q133. Why target `node` in build but use `bun` for development?**

**A:** Santra is published to npm as a CLI tool (`npm install -g santra`). Most users have Node.js, not Bun. Building with `--target node` ensures the output uses Node.js APIs (`fs`, `path`, `http`) and not Bun-specific APIs (`Bun.Glob`, `Bun.spawnSync`).

**Compatibility issues:**

- `Bun.spawnSync()` would fail in the production build targeting Node.js.
- The `local-runner.ts` uses `Bun.spawnSync()` and `new Bun.Glob()` — these need to be replaced with Node.js equivalents in the build, or Bun needs to polyfill them for Node.js target.
- This is actually a potential bug in the current codebase — `Bun.spawnSync` in `local-runner.ts` would fail when the built CLI runs on Node.js.

---

**Q134. Why is `"noEmit": true` in tsconfig?**

**A:** Santra uses Bun to run TypeScript directly — no compilation to JavaScript needed. `noEmit: true` makes TypeScript a pure type-checker:

- `bunx tsc --noEmit` = "check types but produce no output files"
- Fast: No output file writing overhead.
- No confusion about which JS to run (the TS source is always the source of truth).

It's also required by `allowImportingTsExtensions: true` — TypeScript refuses to emit JS when imports reference `.ts` extensions because the emitted JS would have wrong import paths (`.ts` → `.js` transformation would break things).

---

**Q135. Explain the path aliases in tsconfig. How do they resolve at runtime?**

**A:**

```json
"paths": {
  "@santra/shared": ["./packages/shared/index.ts"],
  "@santra/agent-runtime": ["./packages/agent-runtime/index.ts"],
  "@santra/core": ["./core/index.ts"]
}
```

**At type-check time**: TypeScript uses `paths` to resolve `import { Runner } from "@santra/core"` to `./core/index.ts`. This gives correct type information.

**At runtime (Bun)**: Bun uses the `workspaces` configuration in `package.json` to resolve `@santra/core` → `core/` directory. Bun reads that package's `"module"` or `"exports"` field to find the entry point.

The `tsconfig.json` paths must match the workspace resolution for type-checking to reflect what Bun actually resolves. If they diverge, you get "types check but runtime fails" bugs.

---

## 14. Design Patterns

**Q136. Identify the Strategy Pattern.**

**A:** In `Runner.run()`:

```typescript
if (swarm) {
  return this.swarm.run({ ... });
} else {
  return this.agent.run({ ... });
}
```

The **Strategy Pattern** defines a family of algorithms (single-agent, swarm), encapsulates each, and makes them interchangeable. The `Runner` is the context that delegates to the selected strategy. The client (`Client`) doesn't know which strategy is being used — it just calls `runner.run()`.

Another instance: `classifyPrompt()` selects the routing strategy (which `systemPrompt` to use in single-agent mode).

---

**Q137. Identify the Registry Pattern.**

**A:** In `agent-registry.ts`:

```typescript
let cachedTemplates: LoadedAgentTemplates | null = null;

export async function loadAgentTemplates(): Promise<{ templates, validationErrors }> {
  if (cachedTemplates && !forceReload) return { templates: cachedTemplates, ... };
  // ... load built-ins + user files ...
  cachedTemplates = templates;
  return { templates, validationErrors };
}

export async function getAgentTemplate(agentId: string) {
  const { templates } = await loadAgentTemplates();
  return templates[agentId];
}
```

The **Registry Pattern** maintains a centralized catalog of objects (agent templates) that can be looked up by a key (agent ID). Lazy loading + caching is the registry's optimization. The built-in templates are pre-registered; user templates are dynamically discovered and added.

---

**Q138. Identify the Observer Pattern.**

**A:**

```typescript
// Subject (BaseAgent, Swarm)
onPhase?.({ type: "tool_call", agentId, call });
onDelta?.("streaming text chunk");

// Observer (TUI App)
await client.run({
  prompt,
  onPhase: (phase) => {
    if (phase.type === "tool_call") showToolCallUI(phase.call);
    if (phase.type === "thinking") appendThinkingText(phase.delta);
  },
  onDelta: (chunk) => appendStreamingText(chunk),
});
```

The **Observer Pattern** (event emitter variant) decouples the agent execution engine from the UI. The agent emits events (`AgentPhase`) as it works; the TUI subscribes to these events and updates the display. If the CLI switches to a different UI framework, only the observer callbacks change — the agent runtime is unchanged.

---

**Q139. Identify the Template Method Pattern.**

**A:** `AgentTemplate.handleSteps` defines a workflow skeleton that subclasses (user-defined agents) fill in:

```typescript
// Template method (in programmatic-runner.ts)
while (stepCounter < maxToolIterations) {
  const result = await nextGeneratorValue(generator, state);
  if (result.done) break;
  const yielded = result.value;
  // Execute whatever the generator yielded (STEP, STEP_ALL, tool call, etc.)
}

// Concrete algorithm (in agents/index.ts)
handleSteps: function* () {
  yield "STEP_ALL";           // ← Concrete step: run full LLM
  yield { toolName: "task_completed", input: { summary: "Done" } };
}
```

The base algorithm (iterate generator → execute step → send result back) is fixed. The concrete steps (what to yield) are defined by each agent's `handleSteps` function.

---

**Q140. Identify the Chain of Responsibility Pattern.**

**A:** A prompt passes through a chain of handlers:

1. `classifyPrompt(prompt)` → decides type.
2. `Runner.run()` → routes to swarm or single-agent.
3. `Swarm.run()` → starts orchestrator.
4. `runAgent("orchestrator", task)` → runs agent, may delegate.
5. `spawnOne({ agent: "file-picker", task })` → child agent.
6. `executeToolCall({ name: "read_file", ... })` → tool handler.

Each handler either processes the request or passes it to the next handler in the chain. No single component knows the full chain — only its immediate next step.

---

**Q141. Identify the Builder Pattern.**

**A:**

- **`buildToolInstructionsPrompt(toolNames?)`**: Builds the tool instructions block step by step — filters tools, formats parameters, appends examples, appends rules.
- **`buildContinuationMessage(prompt, phases, toolCallResults, error)`**: Constructs a structured continuation string from multiple pieces of context.
- **`buildInheritedMessages(template, messages)`**: Builds the message array for a child agent from parent context.
- **`buildTemplateSystemPrompt(template)`**: Assembles the complete system prompt from parts (`systemPrompt`, `toolInstructions`, `instructionsPrompt`, `spawnableAgents`).

All these functions take multiple inputs and produce a complex output — the hallmark of the Builder Pattern (without necessarily using a Builder class).

---

**Q142. How is `normalizeToolCall()` an Adapter Pattern?**

**A:** The **Adapter Pattern** converts one interface into another. `normalizeToolCall()` adapts inconsistent LLM output (using `file_path`, `filepath`, `search`, `old`, etc.) to the canonical tool parameter interface (`path`, `query`, `old_string`):

```
LLM output: { file_path: "auth.ts", old: "const x", replacement: "let x" }
        ↓  normalizeToolCall()
Normalized: { path: "auth.ts", old_string: "const x", new_string: "let x" }
```

The adapter lets the same tool handler (`handleStrReplace`) work correctly regardless of which model generated the tool call. Without it, each model's quirks would require model-specific handling throughout the codebase.

---

## 15. Performance & Scalability

**Q143. `StreamParser` processes text character by character. What is its time complexity?**

**A:** The parser is O(n) in the length of the input text, but with non-trivial constant factors:

- `safeIndex()` is O(n × m) where n = buffer length, m = number of tag strings × max tag length. For typical tag lengths (< 20 chars) and small buffers (< 1000 chars), this is fast in practice.
- `findRecoveryTagIndex()` is O(k × n) where k = number of recovery tags (typically 3-4).
- `normalizeAgentMarkup()` applies a fixed number of regex replacements — O(n) each.

**Optimization opportunities:**

- Use Knuth-Morris-Pratt (KMP) for multi-pattern tag detection instead of naive `indexOf()`.
- Process text in larger chunks rather than character-by-character.
- Pre-compile all tag patterns into a single Aho-Corasick automaton.

In practice, the parser isn't a bottleneck — LLM latency dominates by orders of magnitude.

---

**Q144. What would happen with deeply nested JSON in `extractJsonObjects()`?**

**A:** The algorithm tracks brace depth numerically, so deeply nested JSON is handled correctly — depth just increments for each `{` and decrements for each `}`. There's no recursion limit concern.

**Actual limitation**: Very long JSON objects (e.g., a `write_file` call with a 40KB file content) would be processed character by character. For a 40KB string, this is ~40,000 iterations — still fast (microseconds in modern JS engines).

**Edge case**: Malformed JSON with more `{` than `}` — the algorithm would never emit the object (depth never reaches 0). The result: `extractJsonObjects()` returns an empty array, and `recoverToolCallFromText()` returns `null`. Safe failure mode.

---

**Q145. The `Swarm` processes tool calls sequentially. Could they be parallelized?**

**A:** Within a single agent turn, tool calls are processed sequentially:

```typescript
for (const originalCall of toolCalls) {
  const result = await executeToolCall(call);
  resultBlocks.push(...);
}
```

**Could be parallelized** with `Promise.all(toolCalls.map(executeToolCall))`, BUT with constraints:

- `str_replace` on the same file from two parallel calls → race condition → file corruption.
- `write_file` and `read_file` on the same file → stale read.
- Tool calls often have logical dependencies (read then write).

**Safe to parallelize:** Independent `read_file` calls on different files, `search_text` calls, `list_directory` calls. The agent currently doesn't emit multiple tool calls per turn (the prompt says "Call ONE tool at a time"), so parallelization would require prompt changes too.

---

**Q146. How would you dynamically adjust `MAX_READ_BYTES` based on model context window?**

**A:**

1. Add model context window sizes to `models.ts`:
   ```typescript
   const MODEL_CONTEXT_WINDOWS: Record<AvailableModelId, number> = {
     "meta/llama-3.1-8b-instruct": 128_000,
     "mistralai/mistral-7b-instruct-v0.2": 32_768,
     ...
   };
   ```
2. Pass the model ID from the config into `executeToolCall()`.
3. Calculate max read bytes as a fraction of the context window:
   ```typescript
   const contextWindow = MODEL_CONTEXT_WINDOWS[modelId] ?? 128_000;
   const MAX_READ_BYTES = Math.min(40_000, contextWindow * 0.1 * 4); // 10% of window in chars
   ```

**Practical consideration**: The context window is shared across ALL messages (history + system prompt + tool results). A better approach tracks remaining tokens dynamically and adjusts each read accordingly.

---

**Q147. Memory implications of caching templates indefinitely.**

**A:** The cached templates object (`cachedTemplates`) holds all `AgentTemplate` objects in memory for the process lifetime. Each template includes:

- `systemPrompt`: Can be several KB (the orchestrator prompt is ~2KB).
- `toolNames`: Array of strings.
- `handleSteps`: Generator function.

For the default ~6 built-in agents + potentially hundreds of user-defined agents: memory usage might be a few MB — negligible for a CLI process.

**In a long-running server scenario:**

- Templates from deleted `.agents/` files would remain in cache.
- Unmodified reloads would use stale cached versions.
- Solution: File watcher to invalidate cache on `.agents/` directory changes.

For the CLI, this isn't a concern — each invocation is a fresh process.

---

## 16. General Software Engineering

**Q148. Why zero external runtime dependencies in `cli/package.json`?**

**A:**

```json
"dependencies": {},
"devDependencies": { "@santra/core", "ink", "react", ... }
```

The `--packages bundle` flag in the build command bundles ALL dependencies into `dist/santra.mjs`. This means:

1. **Global install works instantly**: `npm install -g santra` downloads one file, no separate `npm install` needed.
2. **No version conflicts**: The bundled versions are locked at build time.
3. **Hermetic**: The CLI works identically on all systems — no "works on my machine" dependency issues.
4. **Smaller npm package**: Only `dist/`, `bin/`, and `README.md` are published (see `"files"` in package.json).

---

**Q149. The project has `Apache-2.0` in `package.json` but `MIT` in README — which is correct?**

**A:** The `package.json` `"license"` field is the authoritative machine-readable declaration. The README is documentation and may be outdated. If shipping code, the `package.json` LICENSE is what npm uses and what tools like `license-checker` report.

**Implications of Apache-2.0 vs. MIT:**

- Both are permissive open-source licenses.
- Apache-2.0 requires attribution in derivative works AND includes an explicit patent grant/retaliation clause.
- MIT has no patent clause — simpler but no explicit protection.
- Most companies prefer Apache-2.0 for its patent clarity.

The README should be updated to say Apache-2.0 to match `package.json`.

---

**Q150. Ethical considerations of auto-modifying dotfiles.**

**A:** The `postinstall.js` modifies `~/.zshrc` and `~/.bashrc` automatically on `npm install -g santra`. Considerations:

**Risks:**

- Users may not expect `npm install` to modify shell configs.
- Could conflict with other tools managing `PATH`.
- No rollback mechanism — no "uninstall" removes the block.

**Mitigations the project provides:**

- **Opt-out**: `SANTRA_SKIP_SHELL_SETUP=1` env variable prevents auto-modification.
- **Idempotent**: Running multiple times doesn't duplicate the block.
- **Clearly marked**: Start/end markers make the block easy to identify and remove manually.
- **Minimal footprint**: Only adds npm's global bin to PATH — not a security risk.

**Best practice**: Should display a clear message before modification and provide an uninstall command that removes the managed block.

---

**Q151. How would you add logging/observability to the agent runtime?**

**A:**

1. **Structured logging**: Replace `console.debug` in `createLogger()` with a proper logger (`pino`, `winston`) that emits JSON.
2. **Trace IDs**: Add a `traceId` to each `Swarm.run()` call, propagate through all nested agent calls.
3. **Metrics**: Emit timing metrics (LLM call duration, tool call duration) per agent, per tool.
4. **Phase logging**: The `onPhase` callback already captures all events — route these to a log sink.
5. **Tool call logging**: Already partial — `createLogger(agentId)` is passed to generator agents.
6. **Session logging**: The `session-logger.ts` utility in `cli/src/utils/` likely handles per-session file logging.

For OpenTelemetry-style distributed tracing, instrument each `singleTurn()` call with spans.

---

**Q152. Scaling to 1000 concurrent users — what changes?**

**A:**

1. **Stateless API**: The web endpoint (`/api/v1/completions`) should be stateless — scale horizontally.
2. **Tool execution isolation**: Currently tools run in the CLI process (local files). For hosted users, tool execution needs sandboxing (containers, Firecracker VMs).
3. **LLM rate limiting**: Per-user rate limiting to prevent one user exhausting the API quota.
4. **Queue system**: For heavy workloads, use a job queue (Redis + Bull, SQS) instead of blocking HTTP.
5. **Session persistence**: Move `LoginSessionRecord` from files to a database (Postgres, Redis).
6. **Caching**: Cache frequently-read tool results (e.g., `read_file` for the same file within a session).
7. **CDN for static assets**: The Next.js web app's static assets should be served from a CDN.

---

**Q153. How would you implement agent memory across sessions?**

**A:**

1. **Conversation history storage**: Save `RunState.messages` to a database after each run. On next run, load and prepend to `previousMessages`.
2. **Semantic memory**: Use vector embeddings to store "important facts" (e.g., "This project uses Bun"), searchable by similarity.
3. **Project-specific memory**: Store per-project notes in `.santra/memory.json` in the repo.
4. **User preferences**: Remember things like preferred coding style, frequently-used commands.
5. **Session summarization**: When context grows too large, summarize past conversations into a compact "what we've done so far" message.

Implementation would use the existing `set_messages` tool to inject memory-retrieved context at the start of each run.

---

**Q154. How would you make `process.env` access type-safe?**

**A:**

```typescript
// Current (unsafe):
const model = process.env["SANTRA_MODEL"]; // string | undefined

// Type-safe approach using Zod:
import { z } from "zod";
const envSchema = z.object({
  NVIDIA_API_KEY: z.string().min(1),
  SANTRA_MODEL: z.string().default("meta/llama-3.1-8b-instruct"),
  WEB_ENDPOINT: z.string().url().default("http://localhost:3000/api/v1/completions"),
  SANTRA_DEV: z.coerce.boolean().default(false),
});

export const env = envSchema.parse(process.env);
// Now: env.NVIDIA_API_KEY is string (not string | undefined)
// Missing required vars throw at startup with clear error messages
```

This validates the environment at startup, fails fast with clear messages if required vars are missing, and provides type-safe access throughout the codebase. The project uses `zod` already (`"zod": "^4.3.6"` in cli/package.json devDependencies).

---

## 17. Code Deep Dives

**Q155. Trace "fix the bug in auth.ts" end-to-end.**

**A:**

1. **`classifyPrompt("fix the bug in auth.ts")`**:
   - `FILE_EXT_RE` matches `.ts` → `"agent_task"`

2. **`Runner.run({ prompt: "fix the bug in auth.ts" })`**:
   - `shouldUseSwarm()` → `true`
   - Calls `this.swarm.run({ task: "fix the bug in auth.ts", ... })`

3. **`Swarm.run()`**:
   - Loads agent templates (cached or fresh)
   - Calls `runAgent("orchestrator", task, { previousMessages, maxToolIterations: 24 })`

4. **Orchestrator turn 1**:
   - LLM receives: orchestrator system prompt + user message
   - Thinks: "I need to read auth.ts to understand the bug"
   - Emits: `<status>Reading auth.ts</status>`
   - Emits: `<tool_call name="read_file">{"path": "auth.ts"}</tool_call>`

5. **Tool execution**:
   - `executeToolCall({ name: "read_file", parameters: { path: "auth.ts" } })`
   - `handleReadFile()` → reads file, returns JSON with content
   - `onPhase({ type: "tool_result", result })` → TUI displays result

6. **Orchestrator turn 2**:
   - LLM sees the file content
   - Thinks: "I see the bug — null check missing on line 42"
   - May spawn `executor` for the actual fix
   - Or directly calls `str_replace`

7. **`str_replace` execution**:
   - `onFileChangeReview()` → TUI shows diff, user approves
   - `handleStrReplace()` → writes fixed file
   - Verification: may call `run_terminal_command("bun test auth.test.ts")`

8. **Final response**:
   - Orchestrator writes summary: "Fixed null check bug in auth.ts, line 42..."
   - `state.finalOutput` = this text
   - `Runner.run()` returns `{ messages, output: { type: "text", content: "..." } }`
   - TUI renders the final text

---

**Q156. Walk through every line of `buildToolInstructionsPrompt()`.**

**A:**

```typescript
export function buildToolInstructionsPrompt(toolNames?: ToolName[]): string {
  // 1. Filter tools: if toolNames provided, only include those tools
  const tools = toolNames?.length ? TOOL_DEFINITIONS.filter((tool) => toolNames.includes(tool.name)) : TOOL_DEFINITIONS; // All 22 tools if no filter

  // 2. Format each tool as XML
  const toolsBlock = tools
    .map((tool) => {
      // 3. Format each parameter: "  - name (type, required): description"
      const params = Object.entries(tool.parameters)
        .map(([key, value]) => `    - ${key} (${value.type}${value.required ? ", required" : ""}): ${value.description}`)
        .join("\n");
      // 4. Wrap tool in XML: <tool name="..."> description + params </tool>
      return `  <tool name="${tool.name}">\n    ${tool.description}\n    Parameters:\n${params}\n  </tool>`;
    })
    .join("\n\n");

  // 5. Return: heading + <tools> block + how-to-call section + examples + rules
  return `
## Available Tools
<tools>
${toolsBlock}
</tools>
## How to call a tool
<tool_call name="TOOL_NAME">
{"param1": "value1"}
</tool_call>
// ... examples for each major tool ...
## Rules
// 12 numbered rules
`.trim();
}
```

The function is called with `toolNames` to produce agent-specific subsets — file-picker gets only read tools, executor gets read+write tools. This reduces prompt length and prevents agents from attempting to use unauthorized tools.

---

**Q157. Walk through `BaseAgent.run()` main loop.**

**A:** The loop runs up to `maxToolIterations` times:

**Iteration structure:**

1. **Abort check**: If `abortSignal.aborted`, return immediately with error.
2. **LLM call**: `singleTurn(messages, onDelta, onReasoning, abortSignal)` — sends messages, streams response.
3. **429 retry**: If rate limited, sleep `Retry-After` seconds, retry up to 3 times.
4. **Empty text nudge**: If model returned empty text, push nudge message, `continue`.
5. **Parsing**: `StreamParser` extracts text, thinking, status, next, tool_call chunks from the response.
6. **Tool call recovery**: If no tool calls found in parsed output, try `recoverToolCallFromText()`.
7. **Summarize turn**: Emit `model_call_end` phase with summary.
8. **No tool calls branch**:
   - Check if it's a premature repo explanation (nudge if so)
   - Check if final text is visible (if not, nudge)
   - Otherwise: set `finalText`, `break`
9. **Tool calls branch**:
   - `normalizeToolCall()` each call
   - `getMissingRequiredParams()` check
   - `onFileChangeReview` gate for write operations
   - Execute: `toolExecutor(call)` or `executeToolCall(call)`
   - Handle `set_output`, `set_messages`, `task_completed` specially
   - Collect all results into one user message (avoids consecutive same-role messages)
   - Check `consecutiveFailedToolOnlyTurns` — nudge if ≥ 2
   - If `taskCompleted`: set `finalText`, `break`

---

**Q158. Explain the file change review flow in detail.**

**A:**

```
Agent → str_replace call
↓
1. normalizeToolCall() — ensure "path", "old_string", "new_string" are present
2. getMissingRequiredParams() — if missing, skip with feedback
3. If write_file: cache original → originalFileContent.set(call.id, original)
4. Execute: handleStrReplace() or handleWriteFile()
5. If no error AND onFileChangeReview exists:
   feedback = await onFileChangeReview(call.id, filePath, oldStr, newStr)
   ↓
   feedback.decision === "keep":
     → add to allToolResults, emit tool_result phase, add to resultBlocks
   feedback.decision === "revert":
     → run str_replace in reverse (or restore write_file from cache)
     → resultBlocks: "User rejected this change and it has been reverted"
     → do NOT add to allToolResults
   feedback.decision === "feedback":
     → add to allToolResults (change IS kept)
     → resultBlocks: normal output + "\nUser feedback: {message}"
```

The TUI shows the diff via a diff renderer (using `cli/src/utils/diff.ts`), presents the 3 options, and returns the user's choice as the `FileChangeFeedback`.

---

**Q159. How does `set_messages` with "append" vs. "replace" affect conversation history?**

**A:**

```typescript
if (call.name === "set_messages") {
  const parsed = parseMessageArray(call.parameters["messages"]);
  const mode = call.parameters["mode"] === "append" ? "append" : "replace";
  if (parsed) {
    messages = mode === "append" ? [...messages, ...parsed] : [...parsed];
  }
}
```

- **`replace`** (default): Completely replaces the current conversation history with the provided messages. Used to inject a pre-built conversation (e.g., loading a saved session or resetting context).
- **`append`**: Adds the provided messages to the end of the current history. Used to inject context (e.g., "Here's the file content you asked for earlier") without losing the conversation.

This gives programmatic agents full control over the conversation state — they can rewrite history, inject assistant messages, or add user messages that the "user" never actually sent.

---

**Q160. Why does `stripNonResponseMarkup()` need to strip tags before showing output?**

**A:**

```typescript
function stripNonResponseMarkup(text: string): string {
  return text
    .replace(/<think\b[^>]*>[\s\S]*?<\/think>/gi, "")
    .replace(/<status\b[^>]*>[\s\S]*?<\/status>/gi, "")
    .replace(/<next\b[^>]*>[\s\S]*?<\/next>/gi, "")
    .replace(/<tool_call\b[^>]*>[\s\S]*?<\/tool_call>/gi, "")
    .replace(/<tool_result\b[^>]*>[\s\S]*?<\/tool_result>/gi, "")
    .trim();
}
```

The model's raw output contains:

- `<think>` internal reasoning — not for users
- `<status>` progress updates — already shown separately in the TUI
- `<next>` narration — already shown separately
- `<tool_call>` — tools that were executed
- `<tool_result>` — results that were injected

If not stripped, the "final response" shown to the user would contain a mix of internal XML markup, status updates, and tool invocations — confusing and noisy. `stripNonResponseMarkup()` extracts only the prose response the agent intended for the user.

---

## 18. Hypothetical / Design

**Q161. Adding a new LLM provider (e.g., Gemini) — what changes?**

**A:**

1. **Environment variables** (`.env.example`):
   ```
   GOOGLE_API_KEY=your_key_here
   GOOGLE_MODEL=gemini-1.5-pro
   ```
2. **Web API route** (`web/app/api/v1/completions/route.ts`): Add Gemini provider case — translate `Message[]` to Gemini API format, handle Gemini's streaming response format (different from OpenAI).
3. **SSE compatibility**: If Gemini returns SSE in a different format, the web route must normalize to the project's `WebStreamEvent` protocol (`{type: "delta", content}` etc.).
4. **Config** (`cli/src/utils/config.ts`): Add Gemini to supported providers.
5. **Model list** (`packages/shared/constants/models.ts`): Add Gemini model IDs.
6. **Streaming token format**: Gemini might send `reasoning_content` for thinking tokens — map to `{type: "reasoning"}`.
7. **`normalizeAgentMarkup()`**: If Gemini uses different XML tag names for thinking, add normalization rules.

The key insight: all provider-specific code lives in the web API route. The CLI and agent runtime are provider-agnostic — they just consume SSE events.

---

**Q162. Implementing agent "memory" across conversations.**

**A:**

1. **Short-term (within session)**: Already exists — `RunState.messages` is passed as `previousMessages` on subsequent turns.
2. **Long-term (across sessions)**:

   ```typescript
   // After each run, save messages to disk
   const sessionPath = `~/.santra/sessions/${projectHash}/${timestamp}.json`;
   fs.writeFileSync(sessionPath, JSON.stringify(state.messages));

   // Next session: load and summarize
   const previousSessions = loadRecentSessions(projectHash);
   const summary = await summarizeSessions(previousSessions);
   const memoryMessage: Message = { role: "system", content: `Previous context: ${summary}` };
   ```

3. **Semantic memory**: Embed key facts in a local vector database (e.g., LanceDB):
   ```
   "The auth module uses JWT tokens stored in httpOnly cookies"
   "The database uses Prisma with PostgreSQL"
   ```
   Before each run, retrieve relevant memories via similarity search and inject into context.

---

**Q163. Migrating from XML-based tools to OpenAI function calling JSON — what breaks?**

**A:** OpenAI format:

```json
{
  "type": "function",
  "function": {
    "name": "read_file",
    "arguments": "{\"path\": \"auth.ts\"}"
  }
}
```

**What breaks:**

1. **`StreamParser`**: Completely designed for XML tags. Would need rewrite for JSON function call objects.
2. **`buildToolInstructionsPrompt()`**: The XML examples (`<tool_call>`) would be replaced with OpenAI's format.
3. **`normalizeAgentMarkup()`**: No longer needed.
4. **`recoverToolCallFromText()`**: Recovery heuristics assume XML structure.
5. **All agent prompts**: References to `<tool_call>` format would be wrong.
6. **`singleTurn()`**: Would need to handle `tool_calls` array in the response instead of text parsing.

**What works:** Tool definitions, handlers, the registry, agent prompts (mostly). The parsing layer is the biggest change. The OpenAI format is actually more structured and reliable — migration would improve tool call success rates.

---

**Q164. Implementing a "rollback" feature for all changes from a failed run.**

**A:**

```typescript
// Before each run, record all write operations
const changeLog: { callId: string; filePath: string; original: string }[] = [];

// In executeToolCall for write_file/str_replace:
const original = await readFile(filePath, "utf-8").catch(() => null);
changeLog.push({ callId: call.id, filePath, original });

// After a failed run:
async function rollbackChanges(changeLog) {
  for (const { filePath, original } of [...changeLog].reverse()) {
    if (original === null) {
      await unlink(filePath); // File was created — delete it
    } else {
      await writeFile(filePath, original, "utf-8"); // Restore original
    }
  }
}
```

The tricky parts:

- Order of rollback matters (reverse the log).
- Some files may have been created (rollback = delete).
- Multi-file patch (`apply_patch`) needs `git revert` of the patch.
- If rollback itself fails, you need a rollback-of-rollback.

Better approach: Use `git stash` — `run_terminal_command("git stash")` before the run, `run_terminal_command("git stash pop")` on success, `run_terminal_command("git stash drop")` on rollback.

---

**Q165. Implementing rate limiting at the agent level.**

**A:**

1. **Per-turn token budget**: Track tokens used per turn and abort if exceeding a limit.
2. **Per-session limits**: Cap total tool calls per user session.
3. **Tool-specific limits**: Max 10 `run_terminal_command` calls per run (prevents abuse).
4. **Time-based limits**: If a run exceeds 5 minutes, emit a warning/abort.

Implementation:

```typescript
// In BaseAgent.run():
let totalTokensUsed = 0;
const TOKEN_LIMIT = 100_000;

// After each LLM call:
totalTokensUsed += estimateTokens(text);
if (totalTokensUsed > TOKEN_LIMIT) {
  return { messages, output: { type: "error", message: "Token limit exceeded" } };
}

// Tool call counter:
if (allToolResults.filter((r) => r.name === "run_terminal_command").length >= 10) {
  // Reject new run_terminal_command calls
}
```

---

**Q166. Replacing DuckDuckGo HTML scraping with a proper search API.**

**A:** Options:

1. **Bing Web Search API**: $8/1000 queries, reliable, structured JSON.
2. **SerpAPI**: Wraps Google, various providers, $50+/month.
3. **Brave Search API**: Privacy-focused, $3/1000 queries, good for developers.
4. **Tavily API**: Designed for AI agents, includes summarized results.

**Implementation change:**

```typescript
async function handleWebSearch(p) {
  const query = p["query"];
  const response = await fetch(`https://api.tavily.com/search`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.TAVILY_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query, max_results: 5, search_depth: "basic" }),
  });
  const data = await response.json();
  return JSON.stringify({ query, results: data.results, count: data.results.length });
}
```

**Trade-offs**: Adds API key requirement + cost. For a developer CLI, most users would prefer the free DuckDuckGo option with the option to configure a paid API.

---

**Q167. Adding multi-modal inputs (images, screenshots).**

**A:**

1. **Message format**: Extend `Message` type to support multi-part content:
   ```typescript
   type MessageContent = string | Array<{ type: "text"; text: string } | { type: "image_url"; image_url: { url: string } }>;
   type Message = { role: Role; content: MessageContent };
   ```
2. **New tool**: `take_screenshot` — captures a terminal/window screenshot and returns as base64.
3. **File input**: Support `read_image_file` that returns base64 of image files (`.png`, `.jpg`).
4. **Web API**: Modify `/api/v1/completions` to accept images in messages, forward to vision-capable LLM.
5. **Model filtering**: Only vision-capable models (Llama 3.2 Vision, GPT-4V, Gemini) should accept image messages.
6. **Use case**: "Review this screenshot of the error" — agent analyzes the screenshot to understand the bug.

---

**Q168. Adding persistent storage for conversation history, preferences, and analytics.**

**A:**

**Storage options:**

- **Local**: SQLite via `bun:sqlite` — zero setup, perfect for CLI.
- **Hosted**: PostgreSQL/Supabase for multi-device sync.

**Schema (SQLite):**

```sql
CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  project_path TEXT,
  created_at INTEGER,
  updated_at INTEGER
);

CREATE TABLE messages (
  id TEXT PRIMARY KEY,
  session_id TEXT REFERENCES sessions(id),
  role TEXT,
  content TEXT,
  created_at INTEGER
);

CREATE TABLE preferences (
  key TEXT PRIMARY KEY,
  value TEXT
);

CREATE TABLE analytics (
  id TEXT PRIMARY KEY,
  session_id TEXT,
  event_type TEXT,
  tool_name TEXT,
  duration_ms INTEGER,
  tokens_used INTEGER,
  created_at INTEGER
);
```

**Integration points:**

- After `Client.run()`: save messages to `messages` table.
- On startup: load last session's messages as `previousMessages`.
- Via `/setup` TUI screen: read/write preferences.
- Via `onPhase` callback: emit analytics events for each tool call.

---

## 16. HTML & CSS

**Q169. Why do we use the `doctype` declaration in HTML?**

**A:** The `<!DOCTYPE html>` declaration tells the browser which version of HTML the document is written in. Without it, browsers fall into "quirks mode" — they emulate old, non-standard rendering behaviour from the IE5/Netscape era. With the HTML5 doctype, browsers use "standards mode," which follows the W3C spec strictly. Key points:

- It is NOT an HTML tag; it's an instruction to the browser's rendering engine.
- It must be the very first line of the document, before `<html>`.
- Case-insensitive (`<!DOCTYPE html>`, `<!doctype HTML>` — both valid).

---

**Q170. What is the purpose and use of the `<head>` tag?**

**A:** The `<head>` element is a container for **metadata** — information about the document that is not displayed on the page itself. It typically contains:

- `<title>`: The browser tab title and SEO page title.
- `<meta charset="UTF-8">`: Character encoding declaration.
- `<meta name="viewport">`: Responsive layout configuration.
- `<link rel="stylesheet">`: External CSS files.
- `<script>` (deferred): JavaScript files.
- Open Graph / SEO tags.

The browser reads `<head>` before rendering any `<body>` content — so blocking resources like CSS should go here to prevent a flash of unstyled content (FOUC).

---

**Q171. What is the difference between semantic and non-semantic tags in HTML?**

**A:**

| Semantic                                                                       | Non-Semantic                       |
| ------------------------------------------------------------------------------ | ---------------------------------- |
| Conveys meaning about its content                                              | Says nothing about its content     |
| `<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<aside>`, `<footer>` | `<div>`, `<span>`                  |
| Improves accessibility (screen readers)                                        | Presentational only                |
| Helps SEO (search engines understand structure)                                | Invisible to crawlers semantically |

**Example:**

```html
<!-- Non-semantic -->
<div class="nav">...</div>

<!-- Semantic -->
<nav>...</nav>
```

Both render identically, but `<nav>` tells screen readers and search engines this is navigation content.

---

**Q172. If you create a random custom HTML element (e.g., `<sagar>`), what will its default display value be?**

**A:** `inline`. The HTML spec defines that unknown/custom elements are treated as **anonymous inline elements** by default — the same as `<span>`. To make it behave like a block element you'd write:

```css
sagar {
  display: block;
}
```

This is also the basis for Web Components — you define custom elements (`customElements.define('sagar-card', ...)`) and they start as inline until you style them.

---

**Q173. What are the use cases for meta character sets like UTF-8?**

**A:** `<meta charset="UTF-8">` declares the character encoding for the HTML document.

**Why UTF-8?**

- Covers all Unicode characters — every language, emoji, and special symbol.
- Backward-compatible with ASCII.
- The default encoding for the web (HTTP/1.1 default).

**What goes wrong without it?**

- Browsers may guess the encoding incorrectly (mojibake — garbled text like `â€œhello â€`).
- Certain characters (quotes, dashes, emoji) display as `?` or garbage.
- Security vulnerability: some multi-byte encodings can be exploited for XSS (UTF-7 attack).

---

**Q174. What is the difference between `inline` and `block` elements?**

**A:**

| `block`                                              | `inline`                                                      |
| ---------------------------------------------------- | ------------------------------------------------------------- |
| Takes full available width                           | Only as wide as its content                                   |
| Starts on a new line                                 | Flows within text                                             |
| Accepts `width`, `height`, `margin`, `padding` fully | Ignores `width`/`height`; vertical margin/padding may overlap |
| Examples: `<div>`, `<p>`, `<h1>`, `<section>`        | Examples: `<span>`, `<a>`, `<strong>`, `<em>`                 |

---

**Q175. Can you apply padding, margins, height, or width to inline elements?**

**A:** Partially:

- **Horizontal** `padding` and `margin` — ✅ work fine.
- **Vertical** `padding` — ✅ visually applies, but does **not** push surrounding lines apart (the element overflows its line box).
- **Vertical** `margin` — ❌ has no effect on surrounding content.
- **`width` / `height`** — ❌ ignored on `display: inline` elements.

To apply all box model properties, change the element to `display: inline-block` — it flows inline but respects full box model.

---

**Q176. What is the display property of images? What are replaced vs. non-replaced inline elements?**

**A:** Images (`<img>`) are `display: inline` by default — BUT they are **replaced elements**.

- **Replaced inline elements**: The element's content is replaced by an external resource (image, video, iframe). They DO respect `width` and `height`. Examples: `<img>`, `<video>`, `<input>`, `<iframe>`.
- **Non-replaced inline elements**: Content is part of the document flow (text nodes). They do NOT respect `width`/`height`. Examples: `<span>`, `<a>`, `<strong>`.

This is why `<img width="300">` works even though `<img>` is `display: inline`.

---

**Q177. Can you explain the CSS Box Model?**

**A:** Every element is a rectangular box with four layers (from inside out):

1. **Content** — where text/images render (`width` × `height`).
2. **Padding** — transparent space inside the border.
3. **Border** — the edge of the element.
4. **Margin** — transparent space outside the border, separating from siblings.

**`box-sizing` values:**

- `content-box` (default): `width`/`height` = content only. Padding + border add to total size.
- `border-box`: `width`/`height` includes content + padding + border. Most frameworks use `* { box-sizing: border-box }`.

---

**Q178. What are CSS Grid and Flexbox, and what is the difference between them?**

**A:**

| Flexbox                                  | Grid                                       |
| ---------------------------------------- | ------------------------------------------ |
| One-dimensional (row OR column)          | Two-dimensional (rows AND columns)         |
| Content-first (sizes based on content)   | Layout-first (define tracks, place items)  |
| Great for nav bars, card rows, centering | Great for full-page layouts, complex grids |
| `display: flex`                          | `display: grid`                            |

**Rule of thumb:** Use Flexbox for components (a button group, a navbar), use Grid for page layouts (a dashboard with sidebar, header, main content).

They are often combined: Grid for the page shell, Flexbox inside each grid cell.

---

**Q179. What is critical CSS?**

**A:** Critical CSS is the **minimal set of CSS rules needed to render the above-the-fold content** of a page. It is inlined in the `<head>` in a `<style>` tag so the browser can paint the visible page immediately — without waiting for external CSS files to download.

**Workflow:**

1. Extract CSS for viewport-visible elements using tools like `penthouse` or `critical`.
2. Inline it in `<head>`.
3. Load the full stylesheet asynchronously: `<link rel="stylesheet" media="print" onload="this.media='all'">`.

**Why it matters:** Render-blocking external CSS delays First Contentful Paint (FCP). Critical CSS removes that bottleneck.

---

**Q180. How do you handle making images responsive?**

**A:** Several approaches:

```css
/* 1. Fluid image — never exceeds container */
img {
  max-width: 100%;
  height: auto;
}

/* 2. object-fit for fixed-size containers */
img {
  width: 100%;
  height: 200px;
  object-fit: cover;
}
```

```html
<!-- 3. srcset for resolution switching -->
<img src="img-800.jpg" srcset="img-400.jpg 400w, img-800.jpg 800w, img-1600.jpg 1600w" sizes="(max-width: 600px) 100vw, 50vw" alt="..." />

<!-- 4. <picture> for art direction -->
<picture>
  <source media="(max-width: 600px)" srcset="mobile.jpg" />
  <img src="desktop.jpg" alt="..." />
</picture>
```

---

**Q181. What is the difference between CSS position values: `relative`, `absolute`, `fixed`, and `static`?**

**A:**

| Value      | Reference point                  | Stays in document flow? |
| ---------- | -------------------------------- | ----------------------- |
| `static`   | Normal flow (default)            | Yes                     |
| `relative` | Its own normal position          | Yes (space reserved)    |
| `absolute` | Nearest positioned ancestor      | No                      |
| `fixed`    | Viewport                         | No                      |
| `sticky`   | Normal flow → viewport on scroll | Yes (until threshold)   |

- `relative`: offset from where it would normally be — useful as a positioning parent.
- `absolute`: ripped from flow, positioned relative to nearest `position: relative/absolute/fixed` ancestor.
- `fixed`: always relative to the viewport — stays on screen during scroll (navbars, modals).

---

**Q182. What is the difference between `display: none` and `visibility: hidden`?**

**A:**

| `display: none`                  | `visibility: hidden`                  |
| -------------------------------- | ------------------------------------- |
| Element removed from layout      | Element still occupies space          |
| No space reserved                | Space is preserved (invisible "hole") |
| Not accessible to screen readers | Still in accessibility tree           |
| Children also hidden             | Children can be `visibility: visible` |
| Triggers reflow when toggled     | Only triggers repaint                 |

Use `display: none` to truly hide and remove. Use `visibility: hidden` when you want to maintain layout but hide content temporarily.

---

**Q183. What is `z-index` and why is it used?**

**A:** `z-index` controls the stacking order of **positioned** elements (anything with `position` other than `static`) along the z-axis (depth). Higher values appear in front.

**Key rules:**

- Only works on positioned elements.
- Creates a **stacking context** when combined with certain properties (`opacity < 1`, `transform`, `filter`, `will-change`).
- Stacking contexts are isolated — a child z-index is relative to its parent stacking context, not the root.

**Common pitfall:** Setting `z-index: 9999` doesn't guarantee being on top if the element is inside a stacking context with a lower z-index than a sibling context.

---

**Q184. Why and when do we use `em` in CSS?**

**A:** `em` is relative to the **font size of the current element** (or the parent if set on the element itself).

```css
.parent {
  font-size: 16px;
}
.child {
  font-size: 1.5em;
} /* 24px */
.child {
  padding: 1em;
} /* 24px (relative to child's own font-size) */
```

**When to use:**

- Component-relative spacing (buttons, cards) — padding/margin scales with font size.
- Media query breakpoints for text-heavy components.

**`rem` vs `em`:** `rem` is always relative to the root (`<html>`) font size — predictable, no compounding. Prefer `rem` for global spacing, `em` for component-internal scaling.

---

**Q185. What are reflow and repaint in a browser?**

**A:**

- **Reflow (Layout)**: The browser recalculates the geometry (position, size) of all or part of the DOM. Expensive — triggers a cascade through all affected descendants. Caused by: changing `width`, `height`, `margin`, `padding`, `font-size`, DOM insertions/deletions, `display` toggle.
- **Repaint**: The browser redraws pixels without recalculating layout. Cheaper. Caused by: changing `color`, `background-color`, `border-color`, `visibility`.

**Composite-only** changes (no reflow or repaint): `transform`, `opacity` — handled on the GPU compositing thread. Best for animations.

**Optimization:** Batch DOM reads/writes, use CSS `transform` for animations, avoid reading layout properties (`.offsetWidth`) inside animation loops.

---

**Q186. How does CSS specificity work?**

**A:** Specificity determines which rule wins when multiple rules match the same element. It's scored as `(a, b, c, d)`:

| Selector                                                        | Weight                        |
| --------------------------------------------------------------- | ----------------------------- |
| Inline style (`style="..."`)                                    | `1,0,0,0`                     |
| ID (`#id`)                                                      | `0,1,0,0`                     |
| Class (`.class`), attribute (`[attr]`), pseudo-class (`:hover`) | `0,0,1,0`                     |
| Element (`div`), pseudo-element (`::before`)                    | `0,0,0,1`                     |
| `!important`                                                    | Overrides all (use sparingly) |

Higher specificity always wins regardless of source order. If specificity is equal, the last declared rule wins.

---

## 17. JavaScript Fundamentals

**Q187. Where is the best place to link a JavaScript file in HTML, and why?**

**A:** Traditionally, scripts were placed at the bottom of `<body>` so they didn't block HTML parsing. Modern best practice is to use `<script defer>` in `<head>`:

```html
<head>
  <script src="app.js" defer></script>
</head>
```

- `defer`: Downloads in parallel with HTML parsing, executes after the document is fully parsed (in order). Best for most scripts.
- `async`: Downloads in parallel, executes immediately when downloaded (order not guaranteed). Best for independent scripts (analytics, ads).
- Bottom of `<body>`: Old fallback — works but doesn't start downloading until HTML is parsed.

---

**Q188. What is the difference between `async` and `defer` script attributes?**

**A:**

|                      | Download       | Execution             | Order          |
| -------------------- | -------------- | --------------------- | -------------- |
| `<script>` (default) | Blocks parsing | Immediately           | In order       |
| `<script async>`     | Parallel       | As soon as downloaded | Not guaranteed |
| `<script defer>`     | Parallel       | After HTML parsed     | In order       |

Use `async` for scripts with no dependencies (Google Analytics). Use `defer` for scripts that depend on the DOM or each other.

---

**Q189. What are the different primitive and non-primitive data types in JavaScript?**

**A:**

**Primitives** (immutable, stored by value):

- `string`, `number`, `bigint`, `boolean`, `undefined`, `null`, `symbol`

**Non-primitives** (mutable, stored by reference):

- `Object` (including `Array`, `Function`, `Date`, `Map`, `Set`, etc.)

```js
let a = 5;
let b = a;
b = 10;
console.log(a); // 5 — primitives copied by value

let obj1 = { x: 1 };
let obj2 = obj1;
obj2.x = 99;
console.log(obj1.x); // 99 — objects copied by reference
```

---

**Q190. What is the difference between `let`, `var`, and `const`?**

**A:**

|         | Scope    | Hoisting                         | Re-declarable | Re-assignable |
| ------- | -------- | -------------------------------- | ------------- | ------------- |
| `var`   | Function | Yes (initialized as `undefined`) | Yes           | Yes           |
| `let`   | Block    | Yes (TDZ — not initialized)      | No            | Yes           |
| `const` | Block    | Yes (TDZ)                        | No            | No            |

**Temporal Dead Zone (TDZ):** `let`/`const` are hoisted but accessing them before declaration throws `ReferenceError`.

```js
console.log(x); // undefined (var hoisted)
var x = 5;

console.log(y); // ReferenceError (TDZ)
let y = 5;
```

---

**Q191. What is the difference between `null`, `undefined`, and `NaN`?**

**A:**

- **`undefined`**: A variable has been declared but not assigned a value. Default return value of functions without `return`.
- **`null`**: Intentional absence of a value. Set explicitly by the programmer.
- **`NaN`** (Not a Number): Result of invalid numeric operations. `typeof NaN === "number"` (quirky but true). `NaN !== NaN` — use `Number.isNaN()` to check.

```js
typeof undefined; // "undefined"
typeof null; // "object" (legacy bug in JS)
typeof NaN; // "number"
NaN === NaN; // false
Number.isNaN(NaN); // true
```

---

**Q192. What does `typeof` return for a class, a function, and an array?**

**A:**

```js
typeof function () {}; // "function"
typeof class Foo {}; // "function" (classes are syntactic sugar over functions)
typeof []; // "object"
typeof {}; // "object"
typeof null; // "object" (historical bug)
```

To distinguish arrays from objects, use `Array.isArray([])` → `true`.

---

**Q193. What is variable hoisting in JavaScript?**

**A:** Hoisting is JavaScript's behaviour of moving declarations to the top of their scope during the compilation phase — before execution.

- `var` declarations are hoisted AND initialized to `undefined`.
- `function` declarations are hoisted completely (both declaration and body).
- `let`/`const` are hoisted but NOT initialized (TDZ).
- `function expressions` and `class` expressions are NOT hoisted.

```js
greet(); // "Hello" — function declaration hoisted
function greet() {
  console.log("Hello");
}

sayHi(); // TypeError: sayHi is not a function
var sayHi = function () {
  console.log("Hi");
};
```

---

**Q194. What are closures, and how do they work?**

**A:** A closure is a function that **remembers the variables from its outer lexical scope** even after that outer function has returned.

```js
function makeCounter() {
  let count = 0;
  return function () {
    count++;
    return count;
  };
}

const counter = makeCounter();
console.log(counter()); // 1
console.log(counter()); // 2
console.log(counter()); // 3
```

`makeCounter` has returned, but `count` is not garbage-collected because the inner function holds a reference to it. **Use cases:** data encapsulation, memoization, event handler factories, partial application.

---

**Q195. Explain the Event Loop, Call Stack, Microtask Queue, and Macrotask Queue.**

**A:** JavaScript is single-threaded. The Event Loop coordinates async execution:

1. **Call Stack**: Executes synchronous code (LIFO). When a function is called, it's pushed; when it returns, it's popped.
2. **Microtask Queue**: Holds callbacks from Promises (`.then`/`.catch`), `queueMicrotask`, `MutationObserver`. **Drained completely after every task, before rendering.**
3. **Macrotask Queue** (Task Queue): Holds callbacks from `setTimeout`, `setInterval`, I/O, `requestAnimationFrame`. **One task per event loop tick.**

**Order:** Sync code → Microtasks (all) → Render → Macrotask → Microtasks → ...

```js
console.log("1");
setTimeout(() => console.log("4"), 0); // macrotask
Promise.resolve().then(() => console.log("3")); // microtask
console.log("2");
// Output: 1, 2, 3, 4
```

---

**Q196. What will be the output of `setTimeout(fn, 0)`, and why?**

**A:** The callback runs **after** all synchronous code and pending microtasks, not immediately.

```js
console.log("A");
setTimeout(() => console.log("C"), 0);
Promise.resolve().then(() => console.log("B"));
console.log("D");
// Output: A, D, B, C
```

`setTimeout 0` schedules a macrotask. But microtasks (Promises) are always drained before the next macrotask runs. So Promise callbacks (`B`) execute before `setTimeout` callbacks (`C`).

---

**Q197. What is the difference between `setTimeout` and `setInterval`?**

**A:**

- **`setTimeout(fn, delay)`**: Calls `fn` **once** after `delay` milliseconds.
- **`setInterval(fn, delay)`**: Calls `fn` **repeatedly** every `delay` milliseconds until `clearInterval()` is called.

```js
// Equivalent recursive setTimeout (more reliable):
function repeat() {
  doWork();
  setTimeout(repeat, 1000); // next call only starts after doWork completes
}

// vs setInterval (can pile up if doWork is slow):
setInterval(doWork, 1000);
```

Prefer recursive `setTimeout` over `setInterval` when the work is asynchronous — it prevents callback overlap.

---

**Q198. What are Promises, and what is the difference between a promise and a callback?**

**A:** A **Promise** is an object representing the eventual completion or failure of an async operation.

```js
// Callback hell:
getUser(id, (err, user) => {
  getOrders(user.id, (err, orders) => {
    getProduct(orders[0].id, (err, product) => { ... });
  });
});

// Promise chain:
getUser(id)
  .then(user => getOrders(user.id))
  .then(orders => getProduct(orders[0].id))
  .then(product => ...)
  .catch(err => ...);
```

**Advantages of Promises:**

- Flat chaining vs. nested callbacks.
- Single `.catch()` handles all errors in the chain.
- Composable: `Promise.all`, `Promise.race`, `Promise.allSettled`.
- Integrates with `async/await` syntax.

---

**Q199. How does `await` work? Does it block the main JavaScript thread?**

**A:** `await` pauses the execution of the **current async function** and yields control back to the event loop — it does NOT block the main thread.

```js
async function fetchData() {
  console.log("fetching..."); // runs sync
  const data = await fetch(url); // pauses THIS function, event loop continues
  console.log("got data"); // resumes when fetch resolves
}

fetchData();
console.log("after call"); // runs BEFORE 'got data'
```

Under the hood, `await expr` is equivalent to `expr.then(value => { /* rest of function */ })`. The rest of the function is a microtask callback.

---

**Q200. What is event delegation and event bubbling?**

**A:**

**Event Bubbling:** When an event fires on an element, it propagates up through its ancestors to the root (`document`). So clicking a `<button>` inside a `<div>` triggers click handlers on both.

**Event Delegation:** Instead of adding listeners to each child element, add one listener to a common parent and use `event.target` to determine which child was clicked.

```js
// Without delegation — 1000 listeners for 1000 items:
items.forEach((item) => item.addEventListener("click", handler));

// With delegation — 1 listener:
list.addEventListener("click", (e) => {
  if (e.target.matches(".item")) {
    handler(e.target);
  }
});
```

**Benefits:** Works for dynamically added elements, uses less memory.

---

**Q201. What are the differences between a shallow copy and a deep copy?**

**A:**

- **Shallow copy**: Copies the top-level properties. Nested objects/arrays still share the same reference.
- **Deep copy**: Recursively copies all levels — completely independent.

```js
const original = { a: 1, b: { c: 2 } };

// Shallow copy:
const shallow = { ...original };
shallow.b.c = 99;
console.log(original.b.c); // 99 — shared reference!

// Deep copy:
const deep = structuredClone(original); // modern way
deep.b.c = 99;
console.log(original.b.c); // 2 — independent
```

`structuredClone()` (modern), `JSON.parse(JSON.stringify(obj))` (loses functions/undefined), or libraries like `lodash.cloneDeep`.

---

**Q202. What is the difference between `map` and `reduce`?**

**A:**

- **`map`**: Transforms each element → returns a new array of the same length.
- **`reduce`**: Accumulates all elements into a single output value of any type.

```js
const nums = [1, 2, 3, 4];

// map — transform each:
nums.map((n) => n * 2); // [2, 4, 6, 8]

// reduce — accumulate:
nums.reduce((acc, n) => acc + n, 0); // 10 (sum)

// reduce to build an object:
nums.reduce((acc, n) => ({ ...acc, [n]: n * n }), {});
// { 1: 1, 2: 4, 3: 9, 4: 16 }
```

---

**Q203. What are ES6 features including rest/spread operators?**

**A:** Key ES6+ features:

```js
// Arrow functions
const add = (a, b) => a + b;

// Destructuring
const { name, age } = person;
const [first, ...rest] = array;

// Spread — expand iterable
const merged = [...arr1, ...arr2];
const copy = { ...obj };

// Rest — collect remaining args
function sum(...nums) { return nums.reduce((a, b) => a + b, 0); }

// Template literals
const msg = `Hello, ${name}!`;

// Default parameters
function greet(name = 'World') { ... }

// Optional chaining
const city = user?.address?.city;

// Nullish coalescing
const val = input ?? 'default';

// Promise, async/await, Map, Set, Symbol, class, modules
```

---

**Q204. What is functional programming, and what are pure functions?**

**A:** Functional programming (FP) treats computation as evaluation of mathematical functions. Key concepts:

**Pure function:** Same input always produces the same output, with no side effects.

```js
// Pure:
const double = (n) => n * 2;

// Impure — depends on external state:
let factor = 2;
const scale = (n) => n * factor; // depends on mutable external var
```

**Currying:** Transform a multi-arg function into a chain of single-arg functions:

```js
const add = (a) => (b) => a + b;
const add5 = add(5);
add5(3); // 8
```

**Compose:** Combine functions right-to-left:

```js
const compose =
  (...fns) =>
  (x) =>
    fns.reduceRight((v, f) => f(v), x);
const transform = compose(double, add5); // double(add5(x))
```

---

**Q205. How does the `this` keyword work? What is the difference between `call`, `bind`, and `apply`?**

**A:** `this` refers to the object that is the current execution context. Its value depends on how a function is called:

```js
// Method call — this = the object
obj.method(); // this === obj

// Regular function call — this = global (or undefined in strict mode)
fn(); // this === window / undefined

// Arrow function — this = enclosing lexical scope (no own this)
const f = () => this; // inherits from where it's defined

// Explicit binding:
fn.call(obj, arg1, arg2); // sets this = obj, calls immediately with individual args
fn.apply(obj, [arg1, arg2]); // sets this = obj, calls immediately with array
const bound = fn.bind(obj); // returns a new function with this permanently bound
```

---

**Q206. What is prototypical inheritance?**

**A:** JavaScript objects have an internal `[[Prototype]]` link to another object. When you access a property, JS walks this chain until it finds the property or reaches `null`.

```js
function Animal(name) {
  this.name = name;
}
Animal.prototype.speak = function () {
  return `${this.name} speaks`;
};

const dog = new Animal("Rex");
dog.speak(); // "Rex speaks" — found on Animal.prototype

// ES6 class syntax (same mechanism underneath):
class Animal {
  constructor(name) {
    this.name = name;
  }
  speak() {
    return `${this.name} speaks`;
  }
}
class Dog extends Animal {
  speak() {
    return super.speak() + " (woof)";
  }
}
```

`Object.create(proto)` creates a new object with `proto` as its `[[Prototype]]`.

---

## 18. React & Frontend Frameworks

**Q207. What is React, and how is it different from other JavaScript frameworks?**

**A:** React is a **UI library** (not a full framework) for building component-based UIs using a declarative, virtual DOM approach.

| React                         | Angular                   | Vue                           |
| ----------------------------- | ------------------------- | ----------------------------- |
| Library (just the view layer) | Full MVC framework        | Progressive framework         |
| JSX                           | Templates + TypeScript    | Single-File Components        |
| Unidirectional data flow      | Two-way binding (ngModel) | Both options                  |
| Hooks for state/lifecycle     | Decorators, DI, RxJS      | Composition API / Options API |
| Smaller bundle                | Larger, opinionated       | Lighter than Angular          |

React is "unopinionated" — you choose your own router (React Router), state manager (Redux, Zustand), and data fetching (React Query, SWR).

---

**Q208. Explain the difference between the Virtual DOM and the Real DOM.**

**A:**

- **Real DOM**: The browser's actual document object model. Mutations are expensive — changing one element can trigger reflow/repaint of large subtrees.
- **Virtual DOM**: A lightweight JavaScript object representation of the DOM that React maintains in memory.

**React's process:**

1. On state change, React re-renders the component tree to a new virtual DOM.
2. The **diffing algorithm** compares old vs. new virtual DOM.
3. Only the minimal set of real DOM changes is applied (**reconciliation**).

This batches updates and avoids unnecessary real DOM mutations — improving performance over naïve direct DOM manipulation.

---

**Q209. What is reconciliation and the diffing algorithm?**

**A:** Reconciliation is React's process of syncing the virtual DOM to the real DOM efficiently.

**Diffing heuristics:**

1. **Type change**: If a component type changes (e.g., `<div>` → `<span>`), tear down the old tree and build a new one.
2. **Same type**: Update attributes/props in-place, recurse into children.
3. **Lists**: Use `key` props to identify elements. Without keys, React compares by index — leading to bugs when list order changes.

```jsx
// Wrong — using index as key causes bugs when reordering:
{
  items.map((item, i) => <Item key={i} {...item} />);
}

// Correct — use stable unique id:
{
  items.map((item) => <Item key={item.id} {...item} />);
}
```

---

**Q210. What are props and state in React?**

**A:**

- **Props**: Read-only data passed from parent to child. The child cannot modify props — it's unidirectional data flow. Props can be any JS value (primitives, functions, objects, even other components).
- **State**: Mutable data managed inside a component. When state changes, the component re-renders.

```jsx
function Counter({ initialCount }) {
  // initialCount is a prop
  const [count, setCount] = useState(initialCount); // count is state
  return <button onClick={() => setCount((c) => c + 1)}>{count}</button>;
}
```

State changes should always go through the setter (never mutate state directly).

---

**Q211. What is the difference between Class Components and Functional Components?**

**A:**

| Class Components                        | Functional Components                        |
| --------------------------------------- | -------------------------------------------- |
| `extends React.Component`               | Plain JS functions                           |
| `this.state`, `this.setState()`         | `useState`, `useReducer` hooks               |
| Lifecycle methods (`componentDidMount`) | `useEffect` hook                             |
| More verbose                            | Concise                                      |
| Supports error boundaries               | Error boundaries still need class components |

Since React 16.8 (2019), hooks allow functional components to do everything class components can. Functional components are the modern standard.

---

**Q212. Why were React Hooks introduced?**

**A:** Hooks solved several problems with class components:

1. **Reusing stateful logic**: Before hooks, sharing logic between components required HOCs or render props — complex, nested, "wrapper hell." Custom hooks let you extract and share stateful logic cleanly.
2. **Complex lifecycle methods**: Logic that belongs together (e.g., subscribe in `componentDidMount`, unsubscribe in `componentWillUnmount`) was split across methods. `useEffect` co-locates the setup and teardown.
3. **`this` binding confusion**: Classes require binding event handlers. Functions don't have `this` issues.
4. **Better tree shaking**: Functional components with hooks are easier for bundlers to optimize.

---

**Q213. Explain React lifecycle methods and their `useEffect` equivalents.**

**A:**

```jsx
// componentDidMount (run once after mount):
useEffect(() => {
  /* setup */
}, []);

// componentDidUpdate (run on specific dep changes):
useEffect(() => {
  /* reaction */
}, [dep1, dep2]);

// componentWillUnmount (cleanup):
useEffect(() => {
  const sub = subscribe();
  return () => sub.unsubscribe(); // cleanup function
}, []);

// Run on every render:
useEffect(() => {
  /* side effect */
}); // no deps array
```

The key insight: one `useEffect` can combine setup + cleanup that class components split across multiple lifecycle methods.

---

**Q214. What is the difference between `useMemo` and `useCallback`?**

**A:**

- **`useMemo`**: Memoizes a **computed value**. Re-runs only when dependencies change.
- **`useCallback`**: Memoizes a **function reference**. Returns the same function instance between renders unless deps change.

```jsx
// useMemo — cache expensive computation:
const sortedList = useMemo(() => items.sort(comparator), [items, comparator]);

// useCallback — stable function reference for child prop / useEffect dep:
const handleClick = useCallback(() => doSomething(id), [id]);
```

**Can they replace each other?** `useCallback(fn, deps)` is equivalent to `useMemo(() => fn, deps)`. But they express different intent — use `useMemo` for values, `useCallback` for functions.

---

**Q215. What are Refs (`useRef`) in React?**

**A:** `useRef` returns a mutable object `{ current: ... }` that persists across renders WITHOUT causing re-renders when changed.

**Use cases:**

```jsx
// 1. DOM element access:
const inputRef = useRef(null);
<input ref={inputRef} />
inputRef.current.focus();

// 2. Storing mutable values without triggering re-renders:
const timerRef = useRef(null);
timerRef.current = setInterval(...);

// 3. Storing previous values:
const prevCount = useRef(count);
useEffect(() => { prevCount.current = count; }, [count]);
```

Key difference from `useState`: updating `ref.current` does NOT trigger a re-render.

---

**Q216. What are Synthetic Events in React?**

**A:** React wraps native browser events in a **SyntheticEvent** — a cross-browser wrapper that normalizes event properties. It implements the W3C event spec, so you don't need to handle browser inconsistencies (e.g., IE's `event.which` vs standard `event.key`).

```jsx
function handleClick(e) {
  // e is a SyntheticEvent
  e.preventDefault(); // works cross-browser
  e.stopPropagation();
  console.log(e.target); // the DOM element
}
```

**React 17+**: Synthetic events are no longer pooled (no more `e.persist()` needed — a major historical footgun).

---

**Q217. What is React Fiber?**

**A:** React Fiber is the complete rewrite of React's reconciliation algorithm introduced in React 16.

**Why?** The old reconciler was recursive and synchronous — it couldn't be interrupted. For large trees, this caused frame drops (janky animations).

**Fiber's key features:**

- **Incremental rendering**: Break reconciliation work into chunks, pause/resume between frames.
- **Priority scheduling**: High-priority updates (user input) can interrupt low-priority updates (data loading).
- **Concurrency**: Enables React 18's `useTransition`, `useDeferredValue`, and `startTransition`.

Each React element gets a "fiber" — a unit of work that the scheduler can pause, abort, or reprioritize.

---

**Q218. What are Higher-Order Components (HOCs)?**

**A:** A HOC is a function that takes a component and returns a new enhanced component.

```jsx
// HOC pattern:
function withAuth(Component) {
  return function AuthenticatedComponent(props) {
    const { isAuthenticated } = useAuth();
    if (!isAuthenticated) return <Redirect to="/login" />;
    return <Component {...props} />;
  };
}

const ProtectedDashboard = withAuth(Dashboard);
```

HOCs were the pre-hooks way to share logic. Modern equivalent: custom hooks. HOCs are still useful for concerns that need to wrap JSX (error boundaries, code splitting boundaries).

---

**Q219. What is the difference between controlled and uncontrolled components?**

**A:**

- **Controlled**: Form value is stored in React state. The component controls the input. Single source of truth.
- **Uncontrolled**: Form value is stored in the DOM. React reads it via a ref when needed.

```jsx
// Controlled:
const [value, setValue] = useState("");
<input value={value} onChange={(e) => setValue(e.target.value)} />;

// Uncontrolled:
const inputRef = useRef();
<input ref={inputRef} defaultValue="initial" />;
// Read: inputRef.current.value
```

Controlled is recommended for most cases — you have full control, can validate on every keystroke, etc.

---

**Q220. Explain the Redux architecture: Actions, Reducers, Store, Dispatch.**

**A:**

```
User interaction → Dispatch(Action) → Reducer → New State → Re-render
```

- **Store**: Single object holding all app state. `const store = createStore(reducer)`.
- **Action**: Plain object describing what happened. `{ type: 'INCREMENT', payload: 1 }`.
- **Reducer**: Pure function `(state, action) => newState`. Never mutates state.
- **Dispatch**: Sends an action to the store. `store.dispatch({ type: 'INCREMENT' })`.
- **Selector**: Extracts data from the store. `useSelector(state => state.counter)`.

---

**Q221. Why use Redux when the Context API is available?**

**A:**

| Context API                                    | Redux                                      |
| ---------------------------------------------- | ------------------------------------------ |
| Built into React                               | External library                           |
| Good for low-frequency updates (theme, locale) | Optimized for high-frequency updates       |
| No middleware                                  | Middleware (thunk, saga, logger, devtools) |
| No time-travel debugging                       | Redux DevTools with full history           |
| Simple global state                            | Complex derived state, multiple slices     |

Context causes all consumers to re-render when any value changes (unless you memoize carefully). Redux subscriptions are selective — only components using specific state slices re-render.

---

**Q222. What is the purpose of middleware in Redux (like Thunk or Saga)?**

**A:** Redux reducers must be pure and synchronous. Middleware sits between `dispatch` and the reducer, enabling side effects.

**Redux Thunk**: Dispatch functions instead of plain objects. The function receives `dispatch` and `getState` — allowing async operations.

```js
const fetchUser = (id) => async (dispatch, getState) => {
  dispatch({ type: "LOADING" });
  const user = await api.getUser(id);
  dispatch({ type: "USER_LOADED", payload: user });
};
```

**Redux Saga**: Uses generator functions to manage complex async flows (race conditions, debouncing, cancellation).

---

**Q223. What is lazy loading and code splitting in React?**

**A:** Code splitting splits your bundle into smaller chunks loaded on demand — reducing initial load time.

```jsx
// React.lazy + Suspense:
const Dashboard = React.lazy(() => import("./Dashboard"));

function App() {
  return (
    <Suspense fallback={<Spinner />}>
      <Dashboard />
    </Suspense>
  );
}
```

The `Dashboard` chunk is only downloaded when a route/component is first rendered. Combined with React Router, each route gets its own chunk — users only load code for pages they visit.

---

**Q224. How do error boundaries work in React?**

**A:** Error boundaries are class components that catch JavaScript errors in their child tree during rendering and display a fallback UI.

```jsx
class ErrorBoundary extends React.Component {
  state = { hasError: false };

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    logError(error, info.componentStack);
  }

  render() {
    if (this.state.hasError) return <h1>Something went wrong.</h1>;
    return this.props.children;
  }
}
```

They do NOT catch errors in: event handlers, async code, SSR, or errors in the boundary itself. The `react-error-boundary` library provides a functional wrapper.

---

**Q225. What is the difference between SSR, CSR, SPA, and SSG?**

**A:**

|                                    | Initial Load        | Interactivity   | SEO       | Example                          |
| ---------------------------------- | ------------------- | --------------- | --------- | -------------------------------- |
| **CSR** (Client-Side Rendering)    | Slow (empty HTML)   | Fast after load | Poor      | Create React App                 |
| **SSR** (Server-Side Rendering)    | Fast (full HTML)    | Fast            | Excellent | Next.js `getServerSideProps`     |
| **SSG** (Static Site Generation)   | Fastest (pre-built) | Fast            | Excellent | Next.js `getStaticProps`, Gatsby |
| **SPA** (Single Page App)          | Slow first load     | Instant nav     | Poor      | Most CSR apps                    |
| **ISR** (Incremental Static Regen) | Fast (cached)       | Fast            | Excellent | Next.js with `revalidate`        |

---

**Q226. What are `getServerSideProps`, `getStaticProps`, and `getStaticPaths` in Next.js?**

**A:**

- **`getStaticProps`**: Runs at **build time** on the server. Returns data as props. Use for content that doesn't change often (blog posts, docs).
- **`getServerSideProps`**: Runs on **every request** on the server. Use for real-time data (dashboards, user-specific pages).
- **`getStaticPaths`**: Used with dynamic routes in SSG. Specifies which paths to pre-render at build time.

```js
// SSG with dynamic routes:
export async function getStaticPaths() {
  const posts = await getPosts();
  return { paths: posts.map((p) => ({ params: { id: p.id } })), fallback: "blocking" };
}

export async function getStaticProps({ params }) {
  const post = await getPost(params.id);
  return { props: { post }, revalidate: 60 }; // ISR
}
```

---

## 19. Node.js, Databases & Backend

**Q227. What is the difference between `process.nextTick`, `setImmediate`, and `setTimeout`?**

**A:** All three schedule async callbacks, but at different phases of the Node.js event loop:

```
sync code → process.nextTick queue → Promise microtasks
→ timers (setTimeout/setInterval)
→ I/O callbacks
→ setImmediate (check phase)
→ close callbacks
```

- **`process.nextTick`**: Runs before the next event loop iteration — after current sync code but before any I/O or timers. Highest priority. Can starve the event loop if called recursively.
- **`Promise.resolve().then`**: Microtask queue — same phase as `nextTick` but lower priority.
- **`setImmediate`**: Runs in the "check" phase — after I/O events. Always after I/O callbacks.
- **`setTimeout(fn, 0)`**: Timers phase — at least 0ms delay, but order vs `setImmediate` is non-deterministic outside I/O callbacks.

---

**Q228. How is the event loop in Node.js different from the browser?**

**A:**

| Browser                         | Node.js                                           |
| ------------------------------- | ------------------------------------------------- |
| Web APIs (DOM, fetch, timers)   | libuv (C++ thread pool for I/O)                   |
| `requestAnimationFrame`         | No equivalent                                     |
| Single macrotask queue          | Multiple phases (timers, I/O, poll, check, close) |
| `setImmediate` in some browsers | `setImmediate` official API                       |
| `process.nextTick` unavailable  | `process.nextTick` highest priority               |

Node.js uses **libuv** for async I/O — file system, networking, DNS operations run on a thread pool (default 4 threads). The event loop phases in Node.js are more explicit and granular than the browser's.

---

**Q229. What happens if you call `require()` multiple times for the same module?**

**A:** Node.js caches modules after the first `require`. Subsequent calls return the **cached exports object** — the module code does NOT re-execute.

```js
// counter.js:
let count = 0;
module.exports = { increment: () => ++count, get: () => count };

// main.js:
const a = require("./counter");
const b = require("./counter");
a.increment();
console.log(b.get()); // 1 — same object, same count
console.log(a === b); // true — same reference
```

This enables the singleton pattern — a database connection pool required in multiple files returns the same pool. To force a fresh module, delete `require.cache[require.resolve('./module')]`.

---

**Q230. What is the difference between the `cluster` module and `worker threads`?**

**A:**

| `cluster`                               | `worker_threads`                                        |
| --------------------------------------- | ------------------------------------------------------- |
| Multiple Node.js **processes**          | Multiple **threads** in one process                     |
| Separate memory space                   | Shared memory (`SharedArrayBuffer`)                     |
| Full CPU isolation                      | Lower overhead to spawn                                 |
| Used to scale HTTP servers across cores | Used for CPU-intensive tasks (image processing, crypto) |
| Crashes don't affect master             | Thread crash can affect process                         |
| IPC via message passing                 | `SharedArrayBuffer` + `Atomics`                         |

**Rule of thumb:** Use `cluster` to scale across CPU cores for network servers. Use `worker_threads` to offload CPU-intensive tasks without blocking the main event loop.

---

**Q231. How would you secure a JWT token in a Next.js/Node.js application?**

**A:**

1. **Never store in `localStorage`** — XSS-vulnerable. An injected script can steal it.
2. **Use `httpOnly` cookies** — not accessible via JavaScript. CSRF-mitigated with `SameSite=Strict` or CSRF tokens.
3. **Short expiry + refresh tokens**: Access token expires in 15 min. Refresh token stored in httpOnly cookie, rotated on each use.
4. **Sign with strong secret or RSA**: Prefer RS256 (asymmetric) for distributed systems — verify with public key, sign with private key.
5. **Validate claims**: Check `exp`, `iss`, `aud` on every request.
6. **HTTPS only**: `Secure` cookie flag + HSTS header.

```js
res.setHeader("Set-Cookie", `token=${jwt}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=900`);
```

---

**Q232. How do you prevent duplicate payments (idempotency)?**

**A:** Use an **idempotency key** — a unique ID the client generates per payment attempt. The server stores it in a database with the result.

```
Client sends:  POST /payments  +  Idempotency-Key: uuid-123

Server logic:
1. Look up uuid-123 in idempotency_keys table.
2. If found → return cached result (don't charge again).
3. If not found → process payment, store (uuid-123, result) atomically.
```

**Implementation details:**

- Store in a database with a unique constraint on the key.
- Use a transaction: insert key + process payment atomically.
- Expire old keys (e.g., 24 hours).
- Return `409 Conflict` or the original response for duplicate requests.

---

**Q233. How do you avoid race conditions on concurrent database updates?**

**A:** Several strategies:

1. **Optimistic locking**: Add a `version` column. Update only if version matches what you read. Retry on conflict.

```sql
UPDATE orders SET status='paid', version=version+1
WHERE id=? AND version=?;
-- If 0 rows affected → conflict, retry
```

2. **Pessimistic locking** (`SELECT FOR UPDATE`): Lock the row for the transaction duration.

```sql
BEGIN;
SELECT * FROM orders WHERE id=? FOR UPDATE; -- locks row
UPDATE orders SET status='paid' WHERE id=?;
COMMIT;
```

3. **Database constraints**: Unique constraints, CHECK constraints.
4. **Atomic operations**: `UPDATE stock SET quantity=quantity-1 WHERE quantity>0` — atomic decrement.

---

**Q234. How would you optimize a slow query in MongoDB?**

**A:**

1. **Use `explain()`**: `db.collection.find({...}).explain('executionStats')` — check if using an index or doing a collection scan (COLLSCAN).
2. **Add appropriate indexes**: Compound indexes for queries filtering on multiple fields. Index order matters.
3. **Avoid `$where`** and JavaScript expressions — can't use indexes.
4. **Projection**: Only return needed fields `{ name: 1, _id: 0 }` — reduces network transfer.
5. **Avoid large `$in` arrays**: Can be slow with many values.
6. **Use aggregation pipeline** instead of loading data into app for processing.
7. **Covered queries**: If all queried fields are in the index, MongoDB reads from index only — no document fetch.
8. **Limit + sort with index**: Ensure `sort` field is indexed, otherwise MongoDB loads everything into memory to sort.

---

## 20. Web Storage & Architecture

**Q235. What is the difference between Local Storage, Session Storage, and Cookies?**

**A:**

|                        | Local Storage | Session Storage | Cookies                     |
| ---------------------- | ------------- | --------------- | --------------------------- |
| Capacity               | ~5-10 MB      | ~5 MB           | ~4 KB                       |
| Persistence            | Forever       | Tab session     | Expiry date (or session)    |
| Accessible from JS     | Yes           | Yes             | Yes (unless httpOnly)       |
| Sent with requests     | No            | No              | Yes (automatically)         |
| Accessible server-side | No            | No              | Yes                         |
| Same-origin only       | Yes           | Yes             | Can share across subdomains |

---

**Q236. Which storage method is most secure for tokens?**

**A:** **`httpOnly` cookies** are most secure for authentication tokens because:

1. JavaScript cannot read them → immune to XSS attacks.
2. The browser automatically sends them with requests → seamless auth.
3. With `Secure` flag → only sent over HTTPS.
4. With `SameSite=Strict` → CSRF protection.

`localStorage` is XSS-vulnerable — any malicious script on your domain can read and exfiltrate the token. `sessionStorage` has the same XSS problem.

---

## 21. Coding Challenges & Polyfills

**Q237. Implement a concurrency-limited async executor: execute an array of async functions with limit `n`.**

**A:**

```js
async function runWithConcurrency(tasks, limit) {
  const results = [];
  const executing = new Set();

  for (const task of tasks) {
    const p = Promise.resolve()
      .then(() => task())
      .then((result) => {
        executing.delete(p);
        return result;
      });
    executing.add(p);
    results.push(p);

    if (executing.size >= limit) {
      await Promise.race(executing);
    }
  }

  return Promise.all(results);
}
```

---

**Q238. Implement a function that retries an async API call up to 3 times with exponential backoff.**

**A:**

```js
async function retry(fn, maxRetries = 3, baseDelay = 100) {
  let lastError;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt < maxRetries) {
        const delay = baseDelay * Math.pow(2, attempt); // 100, 200, 400ms
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }
  throw lastError;
}

// Usage:
const data = await retry(() => fetch("/api/data").then((r) => r.json()));
```

---

**Q239. Implement a custom `Promise.all`.**

**A:**

```js
function myPromiseAll(promises) {
  return new Promise((resolve, reject) => {
    if (promises.length === 0) return resolve([]);

    const results = new Array(promises.length);
    let resolved = 0;

    promises.forEach((promise, i) => {
      Promise.resolve(promise)
        .then((value) => {
          results[i] = value;
          resolved++;
          if (resolved === promises.length) resolve(results);
        })
        .catch(reject); // first rejection short-circuits
    });
  });
}
```

---

**Q240. Implement a deep clone function.**

**A:**

```js
function deepClone(value) {
  // Handle null and non-objects
  if (value === null || typeof value !== "object") return value;

  // Handle Date
  if (value instanceof Date) return new Date(value.getTime());

  // Handle Array
  if (Array.isArray(value)) return value.map(deepClone);

  // Handle plain object
  const clone = {};
  for (const key in value) {
    if (Object.prototype.hasOwnProperty.call(value, key)) {
      clone[key] = deepClone(value[key]);
    }
  }
  return clone;
}
```

Modern alternative: `structuredClone(value)` handles most cases natively.

---

**Q241. Implement a `throttle` function.**

**A:** Throttle limits how often a function can be called — at most once per `limit` ms.

```js
function throttle(fn, limit) {
  let lastCall = 0;
  return function (...args) {
    const now = Date.now();
    if (now - lastCall >= limit) {
      lastCall = now;
      return fn.apply(this, args);
    }
  };
}

// Usage — scroll handler fires at most every 200ms:
window.addEventListener("scroll", throttle(handleScroll, 200));
```

---

**Q242. Create a custom `useDebounce` hook.**

**A:**

```js
import { useState, useEffect } from "react";

function useDebounce(value, delay) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => clearTimeout(timer); // cleanup on value/delay change
  }, [value, delay]);

  return debouncedValue;
}

// Usage:
function Search() {
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebounce(query, 300);

  useEffect(() => {
    if (debouncedQuery) fetchResults(debouncedQuery);
  }, [debouncedQuery]);
}
```

---

**Q243. Create a function that supports infinite currying: `sum(1)(2)(3)()`.**

**A:**

```js
function sum(a) {
  let total = a;
  function inner(b) {
    if (b === undefined) return total; // called with no args — return result
    total += b;
    return inner; // return itself for chaining
  }
  return inner;
}

console.log(sum(1)(2)(3)()); // 6
console.log(sum(5)(10)()); // 15
```

---

**Q244. Create a rate limiter class.**

**A:**

```js
class RateLimiter {
  constructor(limit, windowMs) {
    this.limit = limit; // max requests per window
    this.windowMs = windowMs; // window in milliseconds
    this.requests = new Map(); // clientId → timestamps[]
  }

  isAllowed(clientId) {
    const now = Date.now();
    const windowStart = now - this.windowMs;

    if (!this.requests.has(clientId)) {
      this.requests.set(clientId, []);
    }

    // Remove timestamps outside the current window
    const timestamps = this.requests.get(clientId).filter((t) => t > windowStart);
    this.requests.set(clientId, timestamps);

    if (timestamps.length < this.limit) {
      timestamps.push(now);
      return true; // allowed
    }
    return false; // rate limited
  }
}

const limiter = new RateLimiter(10, 60_000); // 10 req/min
```

---

**Q245. Build an in-memory cache with TTL expiration.**

**A:**

```js
class TTLCache {
  constructor() {
    this.cache = new Map(); // key → { value, expiresAt }
  }

  set(key, value, ttlMs) {
    this.cache.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
    });
  }

  get(key) {
    const entry = this.cache.get(key);
    if (!entry) return undefined;
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key); // lazy eviction
      return undefined;
    }
    return entry.value;
  }

  delete(key) {
    this.cache.delete(key);
  }
}

const cache = new TTLCache();
cache.set("user:1", { name: "Sagar" }, 5000); // expires in 5s
cache.get("user:1"); // { name: 'Sagar' }
```

---

**Q246. Construct an LRU (Least Recently Used) cache.**

**A:**

```js
class LRUCache {
  constructor(capacity) {
    this.capacity = capacity;
    this.map = new Map(); // preserves insertion order
  }

  get(key) {
    if (!this.map.has(key)) return -1;
    const value = this.map.get(key);
    // Move to end (most recently used):
    this.map.delete(key);
    this.map.set(key, value);
    return value;
  }

  put(key, value) {
    if (this.map.has(key)) this.map.delete(key);
    this.map.set(key, value);
    if (this.map.size > this.capacity) {
      // Delete the first (least recently used) entry:
      const lruKey = this.map.keys().next().value;
      this.map.delete(lruKey);
    }
  }
}

const lru = new LRUCache(3);
lru.put("a", 1);
lru.put("b", 2);
lru.put("c", 3);
lru.get("a"); // moves 'a' to MRU
lru.put("d", 4); // evicts 'b' (LRU)
```

---

**Q247. Create a job scheduler to run jobs at specified intervals.**

**A:**

```js
class JobScheduler {
  constructor() {
    this.jobs = new Map(); // id → timerId
  }

  schedule(id, fn, intervalMs) {
    if (this.jobs.has(id)) this.cancel(id); // prevent duplicate
    const timerId = setInterval(fn, intervalMs);
    this.jobs.set(id, timerId);
    return id;
  }

  scheduleOnce(id, fn, delayMs) {
    const timerId = setTimeout(() => {
      fn();
      this.jobs.delete(id);
    }, delayMs);
    this.jobs.set(id, timerId);
    return id;
  }

  cancel(id) {
    clearTimeout(this.jobs.get(id));
    clearInterval(this.jobs.get(id));
    this.jobs.delete(id);
  }

  cancelAll() {
    this.jobs.forEach((_, id) => this.cancel(id));
  }
}
```

---

**Q248. Deduplicate concurrent API calls so repeat requests return a cached promise.**

**A:**

```js
class RequestDeduplicator {
  constructor() {
    this.pending = new Map(); // key → Promise
  }

  async fetch(key, fetchFn) {
    if (this.pending.has(key)) {
      return this.pending.get(key); // return same promise to all callers
    }

    const promise = fetchFn().finally(() => {
      this.pending.delete(key); // cleanup after settle
    });

    this.pending.set(key, promise);
    return promise;
  }
}

const dedup = new RequestDeduplicator();

// All three calls trigger only ONE network request:
dedup.fetch("user:1", () => fetch("/api/users/1").then((r) => r.json()));
dedup.fetch("user:1", () => fetch("/api/users/1").then((r) => r.json()));
dedup.fetch("user:1", () => fetch("/api/users/1").then((r) => r.json()));
```

---

**Q249. Implement cursor-based pagination for large datasets.**

**A:**

```js
// Instead of offset-based (page 1, 2, 3 — breaks with inserts):
// SELECT * FROM posts ORDER BY id LIMIT 20 OFFSET 40;

// Cursor-based:
// SELECT * FROM posts WHERE id > :cursor ORDER BY id LIMIT 20;

// Node.js/Express example:
app.get("/api/posts", async (req, res) => {
  const limit = parseInt(req.query.limit) || 20;
  const cursor = req.query.cursor; // last seen id

  const where = cursor ? { id: { $gt: cursor } } : {};
  const posts = await Post.find(where)
    .sort({ id: 1 })
    .limit(limit + 1);

  const hasNextPage = posts.length > limit;
  if (hasNextPage) posts.pop();

  res.json({
    data: posts,
    nextCursor: hasNextPage ? posts.at(-1).id : null,
    hasNextPage,
  });
});
```

**Advantages over offset:** No duplicate/missing items on insert, O(1) index scan vs O(n) offset scan.

---

**Q250. Write a polyfill for `Array.prototype.map`.**

**A:**

```js
Array.prototype.myMap = function (callback, thisArg) {
  if (typeof callback !== "function") {
    throw new TypeError(callback + " is not a function");
  }

  const result = new Array(this.length);
  for (let i = 0; i < this.length; i++) {
    if (i in this) {
      // skip sparse array holes
      result[i] = callback.call(thisArg, this[i], i, this);
    }
  }
  return result;
};

[1, 2, 3].myMap((x) => x * 2); // [2, 4, 6]
```

---

**Q251. Write a polyfill for `Array.prototype.filter`.**

**A:**

```js
Array.prototype.myFilter = function (callback, thisArg) {
  if (typeof callback !== "function") throw new TypeError();
  const result = [];
  for (let i = 0; i < this.length; i++) {
    if (i in this && callback.call(thisArg, this[i], i, this)) {
      result.push(this[i]);
    }
  }
  return result;
};
```

---

**Q252. Write a polyfill for `Array.prototype.reduce`.**

**A:**

```js
Array.prototype.myReduce = function (callback, initialValue) {
  if (typeof callback !== "function") throw new TypeError();

  let acc, startIdx;
  if (arguments.length >= 2) {
    acc = initialValue;
    startIdx = 0;
  } else {
    if (this.length === 0) throw new TypeError("Reduce of empty array with no initial value");
    acc = this[0];
    startIdx = 1;
  }

  for (let i = startIdx; i < this.length; i++) {
    if (i in this) acc = callback(acc, this[i], i, this);
  }
  return acc;
};
```

---

**Q253. Flatten a deeply nested array.**

**A:**

```js
// Recursive:
function flatten(arr) {
  return arr.reduce((acc, item) => (Array.isArray(item) ? acc.concat(flatten(item)) : [...acc, item]), []);
}

// Iterative with stack:
function flattenStack(arr) {
  const result = [];
  const stack = [...arr];
  while (stack.length) {
    const item = stack.pop();
    if (Array.isArray(item)) stack.push(...item);
    else result.unshift(item);
  }
  return result;
}

// Native (specify depth or Infinity):
[1, [2, [3, [4]]]].flat(Infinity); // [1, 2, 3, 4]
```

---

**Q254. Remove duplicate values from an array without using `Set`.**

**A:**

```js
// Using indexOf:
function unique(arr) {
  return arr.filter((item, index) => arr.indexOf(item) === index);
}

// Using an object as hash map:
function uniqueHash(arr) {
  const seen = Object.create(null);
  return arr.filter((item) => {
    const key = typeof item + JSON.stringify(item);
    if (seen[key]) return false;
    seen[key] = true;
    return true;
  });
}

unique([1, 2, 2, 3, 1, 4]); // [1, 2, 3, 4]
```

---

**Q255. Write a function to find the largest word in a paragraph.**

**A:**

```js
function largestWord(str) {
  return str
    .trim()
    .split(/\s+/)
    .reduce((largest, word) => (word.length > largest.length ? word : largest), "");
}

largestWord("The quick brown fox jumped"); // 'jumped'
```

---

**Q256. Write a function to check if a string is a palindrome.**

**A:**

```js
// Simple:
function isPalindrome(str) {
  const cleaned = str.toLowerCase().replace(/[^a-z0-9]/g, "");
  return cleaned === cleaned.split("").reverse().join("");
}

// Two-pointer (O(n), O(1) space):
function isPalindromeTwoPointer(str) {
  const cleaned = str.toLowerCase().replace(/[^a-z0-9]/g, "");
  let left = 0,
    right = cleaned.length - 1;
  while (left < right) {
    if (cleaned[left] !== cleaned[right]) return false;
    left++;
    right--;
  }
  return true;
}

isPalindrome("A man, a plan, a canal: Panama"); // true
```

---

## 22. JavaScript Exact Output & Trick Questions

**Q257. What is the output of `[] == []`?**

**A:** `false`.

Each `[]` creates a **new array object** in memory. `==` on two objects compares references, not values. Since they are two distinct objects, the comparison is `false`.

```js
[] == []   // false  — different references
[] === []  // false  — same reason

// But:
const a = [];
a == a     // true  — same reference
```

---

**Q258. What is the output of `'' == ''`?**

**A:** `true`.

Empty strings are **primitives**. `==` on two primitives of the same type compares values directly (no coercion needed). Both are the same value `''`, so the result is `true`.

```js
"" == ""; // true
"" === ""; // true
"" == false; // true  — loose equality coerces both to 0
"" === false; // false — strict, different types
```

---

**Q259. What happens when you do `{} + {}`?**

**A:** It depends on the context — this is a famous JavaScript gotcha.

```js
// In a statement position (first {} treated as empty block, not object):
{
}
+{}(
  // NaN   (in browser console/script)
  // Parser sees: empty block + (+{}) = +"[object Object]" = NaN

  // As an expression (both are objects):
  {} + {},
); // "[object Object][object Object]"
// Both objects coerce to string "[object Object]" and are concatenated
```

**Why?** The `+` operator first tries numeric coercion. `{}.toString()` = `"[object Object]"`, and `Number("[object Object]")` = `NaN`. When `{}` is the first token in a statement, it's parsed as an empty block, not an object literal — that's the trap.

---

**Q260. What is the output of `1 + -1` and `'a' - 'b' + 2`?**

**A:**

```js
1 + -1; // 0  — numeric addition, -1 is unary minus applied to 1

"a" - "b"; // NaN  — '-' has no string special case, tries numeric: Number('a')=NaN
NaN + 2; // NaN  — NaN is contagious

// Full expression:
"a" - "b" + 2; // NaN
```

Contrast with `+` which coerces to string if either operand is a string:

```js
"a" + "b" + 2; // "ab2"  — string concatenation
2 + "a" + "b"; // "2ab"
```

---

**Q261. What is the difference between `count + 1` and `++count` inside a closure?**

**A:**

```js
let count = 0;

// count + 1 — does NOT mutate count:
const fn1 = () => count + 1;
fn1(); // 1
fn1(); // 1  — count is still 0

// ++count — mutates count (pre-increment):
const fn2 = () => ++count;
fn2(); // 1
fn2(); // 2  — count is now 2

// count++ — mutates but returns OLD value (post-increment):
let n = 5;
console.log(n++); // 5  (returns then increments)
console.log(n); // 6
console.log(++n); // 7  (increments then returns)
```

**Closure trap:** Because closures capture the _variable_ (not the value), `++count` inside a closure mutates the shared variable across all closures that reference it.

---

**Q262. What is the output of `[...'hello']`?**

**A:** `['h', 'e', 'l', 'l', 'o']`

The spread operator (`...`) works on any **iterable**. Strings are iterable — they iterate over Unicode code points (not UTF-16 code units), so it correctly handles emoji and multi-byte characters:

```js
[...'hello']     // ['h', 'e', 'l', 'l', 'o']
[...'hi 👋']     // ['h', 'i', ' ', '👋']  — emoji as one element

// Equivalent to:
'hello'.split('') // ['h', 'e', 'l', 'l', 'o']
// BUT split('') breaks emoji: 'hi 👋'.split('') = ['h','i',' ','\uD83D','\uDC4B']
```

---

**Q263. What is the Temporal Dead Zone (TDZ)?**

**A:** The TDZ is the period between the start of a block scope and the point where a `let` or `const` variable is declared and initialized. Accessing the variable during this period throws a `ReferenceError`.

```js
{
  // TDZ for x starts here
  console.log(x); // ReferenceError: Cannot access 'x' before initialization
  let x = 5; // TDZ ends — x is initialized
  console.log(x); // 5
}
```

**Why does TDZ exist?** `let`/`const` ARE hoisted (the engine knows about them), but deliberately left uninitialized to catch bugs. `var` is also hoisted but initialized to `undefined` — masking bugs. TDZ enforces a strict "declare before use" discipline.

---

**Q264. What is the Critical Rendering Path, and how does it affect script/style placement?**

**A:** The **Critical Rendering Path** (CRP) is the sequence of steps the browser takes to convert HTML, CSS, and JS into pixels:

```
HTML → DOM
CSS  → CSSOM
DOM + CSSOM → Render Tree → Layout → Paint → Composite
```

**Rules that come from understanding the CRP:**

1. **CSS blocks rendering** — The browser won't paint until CSSOM is built. Put `<link rel="stylesheet">` in `<head>` so CSS loads early.
2. **JavaScript blocks HTML parsing** (by default) — A `<script>` without `defer`/`async` causes the parser to pause, download, and execute JS before continuing. This is why scripts used to go at end of `<body>`.
3. **JS also blocks CSSOM** — JS can query styles, so the browser also waits for CSSOM before executing synchronous JS. This means slow CSS delays JS too.

**Best practices from CRP:**

- CSS in `<head>`, JS with `defer` in `<head>`.
- Inline critical CSS for above-the-fold content.
- Minimize render-blocking resources.

---

## 23. Advanced Framework Comparisons

**Q265. React vs Angular vs Vue — which would you choose and why?**

**A:** The right answer depends on project context, but here's the trade-off matrix:

| Criteria             | React               | Angular                | Vue          |
| -------------------- | ------------------- | ---------------------- | ------------ |
| **Learning curve**   | Moderate            | Steep                  | Gentle       |
| **Opinionation**     | Minimal (just UI)   | Fully opinionated      | Moderate     |
| **Performance**      | Excellent (Fiber)   | Good                   | Excellent    |
| **Team size**        | Any                 | Large enterprise       | Small–medium |
| **TypeScript**       | Optional            | First-class (required) | Optional     |
| **Ecosystem**        | Massive             | Large                  | Smaller      |
| **Two-way binding**  | No (one-way)        | Yes (ngModel)          | Both options |
| **State management** | Redux/Zustand/Jotai | NgRx/services          | Pinia/Vuex   |

**Choose React** when: You want flexibility, hire from a large talent pool, or build diverse product types. Best for startups and product companies.

**Choose Angular** when: Building large enterprise apps with strict structure, needing dependency injection, or the team already uses it.

**Choose Vue** when: Rapid prototyping, smaller team, migrating from jQuery-era apps (progressive adoption), or Southeast Asian market (Vue is dominant there).

---

**Q266. Next.js vs Gatsby vs plain React — when do you choose each?**

**A:**

|                  | Plain React (CRA/Vite)  | Next.js                | Gatsby                       |
| ---------------- | ----------------------- | ---------------------- | ---------------------------- |
| **Rendering**    | CSR only                | CSR, SSR, SSG, ISR     | SSG primarily                |
| **SEO**          | Poor                    | Excellent              | Excellent                    |
| **Dynamic data** | Client fetch            | SSR/ISR                | Build-time + client          |
| **Use case**     | Dashboards, SPAs        | Full-stack web apps    | Blogs, marketing sites       |
| **API routes**   | Separate backend needed | Built-in `/api` routes | Limited                      |
| **Build time**   | Fast                    | Fast                   | Can be slow (1000s of pages) |

**Choose plain React** for authenticated dashboards where SEO doesn't matter (e.g., admin panels, internal tools).

**Choose Next.js** for most public-facing web apps — it covers all rendering modes and includes API routes, making it a full-stack framework.

**Choose Gatsby** for content-heavy sites (blogs, docs, marketing) where content changes infrequently and ultra-fast static delivery is the priority.

---

**Q267. When exactly do `constructor` and `getDerivedStateFromProps` run in class component lifecycle?**

**A:**

**Mounting order:**

```
constructor()
  ↓
static getDerivedStateFromProps(props, state)
  ↓
render()
  ↓
componentDidMount()
```

**Updating order (on props or setState change):**

```
static getDerivedStateFromProps(props, state)  ← runs before EVERY render
  ↓
shouldComponentUpdate(nextProps, nextState)
  ↓
render()
  ↓
getSnapshotBeforeUpdate(prevProps, prevState)
  ↓
componentDidUpdate(prevProps, prevState, snapshot)
```

**Key points:**

- `constructor`: Runs once. Initialize state and bind methods here. **Never call `setState` here.**
- `getDerivedStateFromProps`: **Static** (no `this`). Runs before _every_ render — both mounting and updating. Rarely needed; `componentDidUpdate` or hooks are usually better.

---

**Q268. What is `shouldComponentUpdate` and how does it relate to Pure Components?**

**A:** `shouldComponentUpdate(nextProps, nextState)` is a lifecycle method that lets you **prevent unnecessary re-renders** by returning `false` when props/state haven't meaningfully changed.

```jsx
class MyComponent extends React.Component {
  shouldComponentUpdate(nextProps, nextState) {
    // Only re-render if the count changed:
    return nextProps.count !== this.props.count;
  }
  render() {
    return <div>{this.props.count}</div>;
  }
}
```

**`React.PureComponent`** is a class component that automatically implements `shouldComponentUpdate` with a **shallow comparison** of all props and state:

```jsx
class MyComponent extends React.PureComponent {
  // shouldComponentUpdate is auto-implemented with shallow comparison
  render() {
    return <div>{this.props.count}</div>;
  }
}
```

**Shallow comparison** means it checks `prevProps.obj === nextProps.obj` (reference equality for objects/arrays) — NOT deep equality. So mutating an object directly won't trigger re-render even with PureComponent.

**Functional equivalent:** `React.memo(Component)` — wraps a functional component with the same shallow-compare behaviour.

---

**Q269. How does DOM manipulation relate to uncontrolled components using `useRef`?**

**A:** Uncontrolled components let the **DOM be the source of truth** for form values — you read them via `useRef` when needed (e.g., on submit), rather than syncing to React state on every keystroke.

```jsx
function Form() {
  const nameRef = useRef(null);

  function handleSubmit(e) {
    e.preventDefault();
    // Direct DOM access — no React state involved:
    console.log(nameRef.current.value);
  }

  return (
    <form onSubmit={handleSubmit}>
      <input ref={nameRef} defaultValue="Initial" />
      <button type="submit">Submit</button>
    </form>
  );
}
```

**When to use uncontrolled:**

- File inputs (`<input type="file">`) — always uncontrolled (React can't set file values).
- Integrating with non-React DOM libraries (e.g., legacy jQuery plugins).
- Performance-sensitive forms with many fields where re-rendering on every keystroke is costly.

**Key DOM methods accessible via ref:** `.value`, `.focus()`, `.blur()`, `.scrollIntoView()`, `.getBoundingClientRect()`.

---

## 24. Node.js Follow-up Questions

**Q270. What happens if you forget `.catch()` on a Promise in Node.js? What is `unhandledRejection`?**

**A:** In older Node.js versions, an unhandled Promise rejection would print a warning and potentially crash the process. In **Node.js 15+**, an unhandled Promise rejection **crashes the process by default** (exit code 1).

**Global handler:**

```js
process.on("unhandledRejection", (reason, promise) => {
  console.error("Unhandled Rejection at:", promise, "reason:", reason);
  // Optional: clean up and exit gracefully
  process.exit(1);
});
```

**Best practices:**

1. Always `.catch()` every Promise chain.
2. Use `async/await` with `try/catch` — easier to not miss errors.
3. Add a global `unhandledRejection` handler in your app entry point for safety.
4. In Express: use `express-async-errors` or wrap async handlers to forward errors to `next(err)`.

```js
// Always handle both:
fetchData()
  .then(process)
  .catch((err) => console.error(err)); // don't forget this!

// Or with async/await:
try {
  const data = await fetchData();
  process(data);
} catch (err) {
  console.error(err);
}
```

---

**Q271. How do you delete or clear the `require` cache to reload a module?**

**A:** Node.js caches modules in `require.cache` — an object keyed by the resolved file path.

```js
// Delete a single module from cache:
delete require.cache[require.resolve("./myModule")];
const fresh = require("./myModule"); // re-executes the module

// Clear ALL modules from cache (dangerous — use with caution):
Object.keys(require.cache).forEach((key) => delete require.cache[key]);
```

**Use cases:**

- **Hot reloading** in development: watch for file changes and delete the cache entry to pick up edits without restarting the server.
- **Test isolation**: clear module cache between tests to reset singleton state.
- **Config reloading**: reload a config file that changed on disk.

**Caveats:**

- Clearing shared modules (like database connections) can cause resource leaks — the old connection pool loses its reference but stays alive.
- In ESM (`import`), there is **no equivalent** — ES module cache is intentionally not exposed. Use dynamic `import()` with cache busting query strings (`import('./mod.js?' + Date.now())`).

---

## 25. Data Structures & Algorithms Patterns

**Q272. Sliding Window pattern — when and how to use it.**

**A:** The Sliding Window technique maintains a subset (window) of array/string elements and slides it across to avoid redundant re-computation. Reduces O(n²) brute-force to O(n).

**Fixed-size window — Maximum sum subarray of size k:**

```js
function maxSum(arr, k) {
  let windowSum = arr.slice(0, k).reduce((a, b) => a + b, 0);
  let maxSum = windowSum;

  for (let i = k; i < arr.length; i++) {
    windowSum += arr[i] - arr[i - k]; // slide: add new, remove old
    maxSum = Math.max(maxSum, windowSum);
  }
  return maxSum;
}
maxSum([2, 1, 5, 1, 3, 2], 3); // 9 (subarray [5,1,3])
```

**Variable-size window — Longest substring without repeating characters:**

```js
function lengthOfLongestSubstring(s) {
  const seen = new Map();
  let left = 0,
    max = 0;

  for (let right = 0; right < s.length; right++) {
    if (seen.has(s[right]) && seen.get(s[right]) >= left) {
      left = seen.get(s[right]) + 1; // shrink window
    }
    seen.set(s[right], right);
    max = Math.max(max, right - left + 1);
  }
  return max;
}
```

**When to use:** Contiguous subarray/substring problems asking for max, min, or count with a constraint.

---

**Q273. Two Pointers pattern — when and how to use it.**

**A:** Two Pointers use two indices moving toward each other (or in the same direction) to find pairs or reduce search space, converting O(n²) to O(n).

**Opposite-direction — Two Sum in sorted array:**

```js
function twoSum(nums, target) {
  let left = 0,
    right = nums.length - 1;

  while (left < right) {
    const sum = nums[left] + nums[right];
    if (sum === target) return [left, right];
    if (sum < target)
      left++; // need bigger sum
    else right--; // need smaller sum
  }
  return [];
}
```

**Same-direction — Remove duplicates from sorted array in-place:**

```js
function removeDuplicates(nums) {
  let slow = 0;
  for (let fast = 1; fast < nums.length; fast++) {
    if (nums[fast] !== nums[slow]) {
      slow++;
      nums[slow] = nums[fast];
    }
  }
  return slow + 1; // new length
}
```

**When to use:** Sorted arrays, palindrome checks, finding pairs/triplets with a sum constraint, partitioning problems.

---

**Q274. DFS and BFS — implementation and when to use each.**

**A:**

**BFS (Breadth-First Search) — level by level using a queue:**

```js
function bfs(root) {
  if (!root) return [];
  const result = [],
    queue = [root];

  while (queue.length) {
    const level = [];
    const size = queue.length; // process one level at a time

    for (let i = 0; i < size; i++) {
      const node = queue.shift();
      level.push(node.val);
      if (node.left) queue.push(node.left);
      if (node.right) queue.push(node.right);
    }
    result.push(level);
  }
  return result; // [[1], [2,3], [4,5,6,7]]
}
```

**DFS (Depth-First Search) — recurse deep first:**

```js
// Preorder: root → left → right
function dfs(node, result = []) {
  if (!node) return result;
  result.push(node.val); // visit
  dfs(node.left, result);
  dfs(node.right, result);
  return result;
}

// Graph DFS with visited set (avoids infinite loops):
function dfsGraph(graph, start, visited = new Set()) {
  visited.add(start);
  for (const neighbor of graph[start]) {
    if (!visited.has(neighbor)) dfsGraph(graph, neighbor, visited);
  }
}
```

**When to use:**

- **BFS**: Shortest path in unweighted graphs, level-order traversal, finding nearest neighbor.
- **DFS**: Detecting cycles, topological sort, finding all paths, solving mazes, tree traversal orders.

---

**Q275. Disjoint Set Union (Union-Find) — implementation and use cases.**

**A:** Union-Find tracks which elements belong to the same connected component. Supports two operations in near O(1) amortized time with path compression + union by rank.

**Implementation:**

```js
class UnionFind {
  constructor(n) {
    this.parent = Array.from({ length: n }, (_, i) => i); // each is its own parent
    this.rank = new Array(n).fill(0);
  }

  find(x) {
    // Path compression — flatten tree
    if (this.parent[x] !== x) {
      this.parent[x] = this.find(this.parent[x]);
    }
    return this.parent[x];
  }

  union(x, y) {
    const px = this.find(x),
      py = this.find(y);
    if (px === py) return false; // already connected

    // Union by rank — attach smaller tree under larger
    if (this.rank[px] < this.rank[py]) this.parent[px] = py;
    else if (this.rank[px] > this.rank[py]) this.parent[py] = px;
    else {
      this.parent[py] = px;
      this.rank[px]++;
    }

    return true;
  }

  connected(x, y) {
    return this.find(x) === this.find(y);
  }
}
```

**Use cases:**

- Detecting cycles in undirected graphs.
- Number of connected components.
- Kruskal's Minimum Spanning Tree algorithm.
- LeetCode: "Number of Provinces", "Redundant Connection", "Accounts Merge".

---

**Q276. Dynamic Programming — core patterns and when to use DP.**

**A:** Dynamic Programming solves problems by breaking them into overlapping subproblems and storing results to avoid recomputation.

**When to use DP:**

- Optimal substructure: optimal solution built from optimal sub-solutions.
- Overlapping subproblems: same subproblems recur.

**Top-down (Memoization) — Fibonacci:**

```js
function fib(n, memo = {}) {
  if (n <= 1) return n;
  if (memo[n]) return memo[n];
  return (memo[n] = fib(n - 1, memo) + fib(n - 2, memo));
}
```

**Bottom-up (Tabulation) — 0/1 Knapsack:**

```js
function knapsack(weights, values, capacity) {
  const n = weights.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(capacity + 1).fill(0));

  for (let i = 1; i <= n; i++) {
    for (let w = 0; w <= capacity; w++) {
      dp[i][w] = dp[i - 1][w]; // don't take item i
      if (weights[i - 1] <= w) {
        dp[i][w] = Math.max(dp[i][w], values[i - 1] + dp[i - 1][w - weights[i - 1]]);
      }
    }
  }
  return dp[n][capacity];
}
```

**Classic DP problems:** Longest Common Subsequence, Coin Change, Climbing Stairs, Longest Increasing Subsequence, Edit Distance.

---

**Q277. Binary Search — template and variations.**

**A:** Binary Search finds a target in a **sorted** array in O(log n).

**Standard template:**

```js
function binarySearch(nums, target) {
  let left = 0,
    right = nums.length - 1;

  while (left <= right) {
    const mid = left + Math.floor((right - left) / 2); // avoids integer overflow
    if (nums[mid] === target) return mid;
    if (nums[mid] < target) left = mid + 1;
    else right = mid - 1;
  }
  return -1; // not found
}
```

**Find first/last position (left/right boundary):**

```js
function firstPosition(nums, target) {
  let left = 0,
    right = nums.length - 1,
    result = -1;
  while (left <= right) {
    const mid = left + Math.floor((right - left) / 2);
    if (nums[mid] === target) {
      result = mid;
      right = mid - 1;
    } // keep going left
    else if (nums[mid] < target) left = mid + 1;
    else right = mid - 1;
  }
  return result;
}
```

**Binary search on answer space** (e.g., "minimum maximum"): Apply binary search over the _answer range_ and use a feasibility function — common in advanced problems like "Koko Eating Bananas" or "Capacity to Ship Packages."

---

## 26. System Design for Junior–Mid Engineers

**Q278. How do you define functional and non-functional requirements for a system?**

**A:**

**Functional Requirements** — _what_ the system does (features, behaviours):

- Users can sign up, log in, post content.
- System sends email notifications within 5 minutes of an event.
- API returns paginated results with cursor-based pagination.

**Non-Functional Requirements** — _how well_ the system does it (quality attributes):

| NFR              | Example                                                |
| ---------------- | ------------------------------------------------------ |
| **Scalability**  | Handle 100k DAU, 10x during peak                       |
| **Availability** | 99.9% uptime (≤8.7h downtime/year)                     |
| **Latency**      | P99 API response < 200ms                               |
| **Consistency**  | Strong consistency for payments; eventual OK for feeds |
| **Durability**   | Zero data loss for orders                              |
| **Security**     | OWASP Top 10, GDPR compliance                          |

**How to derive them in an interview:**

1. Estimate scale: DAU → requests/second → storage/day.
2. Identify SLAs: what's acceptable downtime/latency for this business?
3. Identify failure domains: what MUST NOT fail vs. what can degrade gracefully?

---

**Q279. Why would you choose Redis over Memcached?**

**A:**

| Feature           | Redis                                              | Memcached      |
| ----------------- | -------------------------------------------------- | -------------- |
| Data structures   | Strings, Lists, Sets, Sorted Sets, Hashes, Streams | Strings only   |
| Persistence       | Yes (RDB snapshots + AOF log)                      | No             |
| Pub/Sub           | Yes                                                | No             |
| Transactions      | Yes (`MULTI`/`EXEC`)                               | No             |
| Lua scripting     | Yes                                                | No             |
| Cluster mode      | Yes (Redis Cluster)                                | Yes            |
| Memory efficiency | Slightly higher overhead                           | Lower overhead |
| Replication       | Primary-replica                                    | No built-in    |

**Choose Redis when:**

- You need complex data structures (leaderboards with Sorted Sets, queues with Lists, rate limiting with counters).
- You need persistence — cache data must survive restarts.
- You need Pub/Sub messaging.
- You're implementing distributed locks (`SET key value NX PX 30000`).
- Building rate limiters, session stores, or real-time features.

**Choose Memcached when:**

- Pure, simple key-value caching with maximum throughput.
- Multi-threaded performance is critical (Memcached is multi-threaded; Redis is single-threaded per core in older versions).
- You don't need persistence, data structures, or pub/sub.

**Failure domain consideration:** Redis with AOF persistence survives process crashes. Memcached loses all data on restart — not suitable for anything that can't be cheaply reconstructed from the database.

---

**Q280. Where and how do you implement Message Queues in backend architecture?**

**A:** Message queues decouple producers from consumers, enabling async processing and absorbing traffic spikes.

**When to use:**

- Long-running tasks that shouldn't block the HTTP response (email sending, PDF generation, image processing).
- Fan-out: one event → multiple consumers (order placed → notify warehouse, email user, update analytics).
- Retry logic: failed jobs are re-queued without losing the request.
- Rate smoothing: queue absorbs 10k/s spike; workers process at 1k/s.

**Architecture:**

```
HTTP Request → API Server → Queue (RabbitMQ / SQS / Redis BullMQ)
                                ↓
                         Worker Pool (N workers)
                                ↓
                        Database / Email / External API
```

**Popular options:**
| Tool | Best for |
|---|---|
| **BullMQ** (Redis-backed) | Node.js apps, simple setup |
| **RabbitMQ** | Complex routing, AMQP protocol, DLQ support |
| **AWS SQS** | Managed, serverless, infinite scale |
| **Kafka** | High-throughput event streaming, replayable logs |

**Key patterns:**

- **Dead Letter Queue (DLQ)**: Failed jobs after N retries go to a DLQ for inspection.
- **Idempotent consumers**: Workers should safely process the same message twice (at-least-once delivery).
- **Visibility timeout** (SQS): Job is hidden from other workers while being processed; if not deleted within timeout, re-queued.

---

**Q281. What are Streams in backend architecture, and when do you use them over queues?**

**A:**

**Streams** (e.g., Apache Kafka, AWS Kinesis, Redis Streams) are append-only, ordered logs that consumers read at their own pace. Unlike queues (where a message is consumed and deleted), stream messages are **retained** and can be **replayed**.

**Streams vs Queues:**

|                  | Message Queue                     | Stream                                |
| ---------------- | --------------------------------- | ------------------------------------- |
| Message delivery | Once (then deleted)               | Retained, replayable                  |
| Consumer groups  | Competing consumers (one gets it) | Each group gets all messages          |
| Order guarantee  | Within queue                      | Per partition                         |
| Use case         | Task dispatch                     | Event sourcing, audit logs, analytics |
| Example tools    | RabbitMQ, SQS                     | Kafka, Kinesis, Redis Streams         |

**When to use Streams:**

- **Event sourcing**: Reconstruct state by replaying all events.
- **Multiple independent consumers** need the same events (warehouse + analytics + email all react to "order_placed").
- **Audit logging**: Immutable record of all changes.
- **Real-time analytics**: Count events, compute aggregates over time windows.

---

**Q282. Where and how do you implement a CDN in your architecture?**

**A:** A Content Delivery Network (CDN) caches content at **edge nodes** geographically close to users, reducing latency and origin server load.

**What to put on CDN:**

- Static assets: JS bundles, CSS, images, fonts (`/static/*`).
- Static HTML pages (SSG output from Next.js/Gatsby).
- Media files: videos, audio, large downloads.
- API responses (with appropriate `Cache-Control` headers) — less common.

**Architecture:**

```
User (India) → CDN Edge (Mumbai) → Cache HIT → Response
                                 → Cache MISS → Origin Server (US) → Cache → Response
```

**Cache-Control patterns:**

```
Cache-Control: public, max-age=31536000, immutable    # JS/CSS with content hash
Cache-Control: public, max-age=3600, stale-while-revalidate=86400  # API responses
Cache-Control: no-store  # private user data — NEVER cache
```

**CDN Invalidation strategies:**

- **Content-hash filenames**: `app.a3f2b1.js` — when content changes, filename changes, no cache invalidation needed. Best approach.
- **Cache-Control TTL**: Short TTL for frequently changing content.
- **Manual purge**: Trigger via CDN API on deploy (e.g., Cloudflare Cache Purge API).

**Popular CDNs:** Cloudflare, AWS CloudFront, Fastly, Akamai, Vercel Edge Network.

---

**Q283. How do you estimate scale in a system design interview (back-of-envelope calculation)?**

**A:** Scale estimation demonstrates you understand the numbers that drive architecture decisions.

**Common starting estimates:**

```
DAU (Daily Active Users): given or assumed (e.g., 10M)
Requests/second:
  → 10M DAU × 10 actions/day = 100M req/day
  → 100M / 86,400 sec ≈ 1,160 RPS average
  → Peak = 3–5× average ≈ 5,000 RPS

Storage (for a social feed):
  → 10M DAU, 10% post daily = 1M posts/day
  → Each post: 1KB text + 500KB image avg = ~500KB/post
  → 1M × 500KB = 500GB/day = ~180TB/year

Bandwidth:
  → Read-heavy app: 100× reads per write
  → 100M posts read/day × 500KB = 50TB/day outbound → Use CDN!
```

**Key numbers to memorize:**
| Operation | Latency |
|---|---|
| L1 cache | ~1 ns |
| RAM access | ~100 ns |
| SSD read | ~100 μs |
| Network (same region) | ~1 ms |
| HDD seek | ~10 ms |
| Cross-continent round trip | ~150 ms |

---

**Q284. How do you design for high availability (HA) and handle failure domains?**

**A:** High Availability means the system remains operational despite component failures. Key principles:

**1. Eliminate Single Points of Failure (SPOF):**

- Run multiple instances of every service behind a load balancer.
- Use managed database services with automatic failover (RDS Multi-AZ, MongoDB Atlas).
- Deploy across multiple Availability Zones (AZs).

**2. Define failure domains:**

- What fails independently? (AZ, region, vendor)
- What's the blast radius? (one user, all users, data corruption)

**3. Graceful degradation:**

- If recommendations service is down → show default content, don't 500.
- Circuit breaker pattern: stop calling a failing downstream service to prevent cascade.

**4. Health checks and auto-recovery:**

```
Load Balancer → health check /health every 5s
             → mark unhealthy after 3 failures
             → remove from pool, alert on-call
             → auto-restart with container orchestration (ECS, K8s)
```

**5. Chaos Engineering:** Intentionally inject failures (kill instances, delay networks) to verify the system handles them gracefully.

**Availability math:**

```
99.9%  = 8.7h downtime/year  (3 nines)
99.99% = 52 min downtime/year (4 nines)
99.999% = 5 min downtime/year (5 nines)

Two 99.9% services in sequence: 0.999 × 0.999 = 99.8% → availability compounds downward
```

---

**Q285. What is the difference between horizontal and vertical scaling, and when do you use each?**

**A:**

|                       | Vertical Scaling (Scale Up)                | Horizontal Scaling (Scale Out)         |
| --------------------- | ------------------------------------------ | -------------------------------------- |
| **Approach**          | Bigger machine (more CPU/RAM)              | More machines                          |
| **Limit**             | Physical hardware ceiling                  | Virtually unlimited                    |
| **Cost**              | Exponential (large machines are expensive) | Linear                                 |
| **Complexity**        | Simple — no code changes                   | Complex — distributed systems problems |
| **Downtime**          | Required to resize                         | None (add nodes to pool)               |
| **Stateful services** | Easy                                       | Hard (need shared state)               |
| **Examples**          | Database primary (initial), Redis          | Web servers, microservices, workers    |

**When to use each:**

- **Start vertical**: Simpler, no distributed systems complexity. Works until you hit the machine ceiling or cost inflection.
- **Go horizontal when**: Traffic exceeds what one machine handles, need zero-downtime deploys, or need geo-distribution.

**Horizontal scaling requirements:**

- Stateless services (no local session state — use Redis/database for sessions).
- Shared storage (S3/GCS for uploads, not local disk).
- Distributed caching.
- Database connection pooling (each instance can't open 200 DB connections).

---

_End of 285 Questions & Answers — Santra CLI Interview Guide_

---

# React Interview Questions & Answers

> Click :star: if you like the project. Pull Requests are highly appreciated. Follow me [@SudheerJonna](https://twitter.com/SudheerJonna) for technical updates.

---

<div>
<p align="center">
  <a href="https://www.greatfrontend.com/questions/react-interview-questions?utm_source=github&utm_medium=referral&utm_campaign=sudheerj-react&fpr=sudheerj&gnrs=sudheerj">
    <img src="./images/collab/greatfrontend-react.gif" alt="GreatFrontEnd React Interview Questions" width="100%">
  </a>
</p>
</div>

> Practice 280+ JavaScript coding interview questions in-browser. Built by ex-FAANG interviewers. No AI-generated fluff. No fake reviews. [Try GreatFrontEnd →](https://www.greatfrontend.com/questions/react-interview-questions?utm_source=github&utm_medium=referral&utm_campaign=sudheerj-react&fpr=sudheerj&gnrs=sudheerj) 💡

<div>
<p align="center">
  <a href="https://zerotomastery.io/?utm_source=github&utm_medium=sponsor&utm_campaign=reactjs-interview-questions">
    <img src="./images/collab/ztm.gif" alt="ZTM Logo" width="100%">
  </a>
</p>
</div>

> I recommend this [React course](https://zerotomastery.io/courses/learn-react/?utm_source=github&utm_medium=sponsor&utm_campaign=reactjs-interview-questions) to become top 10% at React and [this coding interview bootcamp](https://zerotomastery.io/courses/learn-data-structures-and-algorithms/?utm_source=github&utm_medium=sponsor&utm_campaign=reactjs-interview-questions) to ace your coding interview and actually get hired.

---

<div>
<p align="center">
  <a href="https://resumeloom.com/?ref=FZ818184">
    <img src="./images/collab/resumeloom1.png" alt="Resume Loom" width="100%" height="">
  </a>
</p>
</div>

---

**Note:** This repository is specific to ReactJS. Please check [JavaScript Interview Questions](https://github.com/sudheerj/javascript-interview-questions) for core JavaScript questions and [Data Structures and Algorithms](https://github.com/sudheerj/datastructures-algorithms) for DSA-related questions or problems.

### Table of Contents

<details open>
<summary>
Hide/Show table of contents
</summary>

| No. | Questions                                                                                                                                                                                                                  |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|     | **Core React**                                                                                                                                                                                                             |
| 1   | [What is React?](#what-is-react)                                                                                                                                                                                           |
| 2   | [What is the history behind React’s evolution?](#what-is-the-history-behind-react-evolution)                                                                                                                               |
| 3   | [What are the major features of React?](#what-are-the-major-features-of-react)                                                                                                                                             |
| 4   | [What is JSX?](#what-is-jsx)                                                                                                                                                                                               |
| 5   | [What is the difference between an Element and a Component?](#what-is-the-difference-between-an-element-and-a-component)                                                                                                   |
| 6   | [How do you create components in React?](#how-to-create-components-in-react)                                                                                                                                               |
| 7   | [When should you use a Class Component over a Function Component?](#when-to-use-a-class-component-over-a-function-component)                                                                                               |
| 8   | [What are Pure Components?](#what-are-pure-components)                                                                                                                                                                     |
| 9   | [What is state in React?](#what-is-state-in-react)                                                                                                                                                                         |
| 10  | [What are props in React?](#what-are-props-in-react)                                                                                                                                                                       |
| 11  | [What is the difference between state and props?](#what-is-the-difference-between-state-and-props)                                                                                                                         |
| 12  | [What is the difference between HTML and React event handling?](#what-is-the-difference-between-html-and-react-event-handling)                                                                                             |
| 13  | [What are synthetic events in React?](#what-are-synthetic-events-in-react)                                                                                                                                                 |
| 14  | [What are inline conditional expressions?](#what-are-inline-conditional-expressions)                                                                                                                                       |
| 15  | [What is the "key" prop and what is its benefit when used in arrays of elements?](#what-is-key-prop-and-what-is-the-benefit-of-using-it-in-arrays-of-elements)                                                             |
| 16  | [What is the Virtual DOM?](#what-is-virtual-dom)                                                                                                                                                                           |
| 17  | [How does the Virtual DOM work?](#how-virtual-dom-works)                                                                                                                                                                   |
| 18  | [What is the difference between Shadow DOM and Virtual DOM?](#what-is-the-difference-between-shadow-dom-and-virtual-dom)                                                                                                   |
| 19  | [What is React Fiber?](#what-is-react-fiber)                                                                                                                                                                               |
| 20  | [What is the main goal of React Fiber?](#what-is-the-main-goal-of-react-fiber)                                                                                                                                             |
| 21  | [What are controlled components?](#what-are-controlled-components)                                                                                                                                                         |
| 22  | [What are uncontrolled components?](#what-are-uncontrolled-components)                                                                                                                                                     |
| 23  | [What is the difference between createElement and cloneElement?](#what-is-the-difference-between-createelement-and-cloneelement)                                                                                           |
| 24  | [What is Lifting State Up in React?](#what-is-lifting-state-up-in-react)                                                                                                                                                   |
| 25  | [What are Higher-Order Components?](#what-are-higher-order-components)                                                                                                                                                     |
| 26  | [What is the children prop?](#what-is-children-prop)                                                                                                                                                                       |
| 27  | [How do you write comments in React?](#how-to-write-comments-in-react)                                                                                                                                                     |
| 28  | [What is reconciliation?](#what-is-reconciliation)                                                                                                                                                                         |
| 29  | [Does the lazy function support named exports?](#does-the-lazy-function-support-named-exports)                                                                                                                             |
| 30  | [Why does React use className instead of the class attribute?](#why-react-uses-classname-over-class-attribute)                                                                                                             |
| 31  | [What are Fragments?](#what-are-fragments)                                                                                                                                                                                 |
| 32  | [Why are Fragments better than container divs?](#why-fragments-are-better-than-container-divs)                                                                                                                             |
| 33  | [What are portals in React?](#what-are-portals-in-react)                                                                                                                                                                   |
| 34  | [What are stateless components?](#what-are-stateless-components)                                                                                                                                                           |
| 35  | [What are stateful components?](#what-are-stateful-components)                                                                                                                                                             |
| 36  | [How do you apply validation to props in React?](#how-to-apply-validation-on-props-in-react)                                                                                                                               |
| 37  | [What are the advantages of React?](#what-are-the-advantages-of-react)                                                                                                                                                     |
| 38  | [What are the limitations of React?](#what-are-the-limitations-of-react)                                                                                                                                                   |
| 39  | [What are the recommended ways for static type checking?](#what-are-the-recommended-ways-for-static-type-checking)                                                                                                         |
| 40  | [What is the use of the react-dom package?](#what-is-the-use-of-react-dom-package)                                                                                                                                         |
| 41  | [What is ReactDOMServer?](#what-is-reactdomserver)                                                                                                                                                                         |
| 42  | [How do you use innerHTML in React?](#how-to-use-innerhtml-in-react)                                                                                                                                                       |
| 43  | [How do you apply styles in React?](#how-to-use-styles-in-react)                                                                                                                                                           |
| 44  | [How are events different in React?](#how-events-are-different-in-react)                                                                                                                                                   |
| 45  | [What is the impact of using indexes as keys?](#what-is-the-impact-of-indexes-as-keys)                                                                                                                                     |
| 46  | [How do you conditionally render components?](#how-do-you-conditionally-render-components)                                                                                                                                 |
| 47  | [Why do we need to be careful when spreading props on DOM elements?](#why-we-need-to-be-careful-when-spreading-props-on-dom-elements)                                                                                      |
| 48  | [How do you memoize a component?](#how-do-you-memoize-a-component)                                                                                                                                                         |
| 49  | [How do you implement Server-Side Rendering (SSR)?](#how-you-implement-server-side-rendering-or-ssr)                                                                                                                       |
| 50  | [How do you enable production mode in React?](#how-to-enable-production-mode-in-react)                                                                                                                                     |
| 51  | [Do Hooks replace render props and higher-order components?](#do-hooks-replace-render-props-and-higher-order-components)                                                                                                   |
| 52  | [What is a switching component?](#what-is-a-switching-component)                                                                                                                                                           |
| 53  | [What are React Mixins?](#what-are-react-mixins)                                                                                                                                                                           |
| 54  | [What are the pointer events supported in React?](#what-are-the-pointer-events-supported-in-react)                                                                                                                         |
| 55  | [Why should component names start with a capital letter?](#why-should-component-names-start-with-capital-letter)                                                                                                           |
| 56  | [Are custom DOM attributes supported in React v16?](#are-custom-dom-attributes-supported-in-react-v16)                                                                                                                     |
| 57  | [How do you loop inside JSX?](#how-to-loop-inside-jsx)                                                                                                                                                                     |
| 58  | [How do you access props within attribute quotes?](#how-do-you-access-props-in-attribute-quotes)                                                                                                                           |
| 59  | [What is a React PropType array with shape?](#what-is-react-proptype-array-with-shape)                                                                                                                                     |
| 60  | [How do you conditionally apply class attributes?](#how-to-conditionally-apply-class-attributes)                                                                                                                           |
| 61  | [What is the difference between React and ReactDOM?](#what-is-the-difference-between-react-and-reactdom)                                                                                                                   |
| 62  | [Why is ReactDOM separated from React?](#why-reactdom-is-separated-from-react)                                                                                                                                             |
| 63  | [How do you use the React label element?](#how-to-use-react-label-element)                                                                                                                                                 |
| 64  | [How do you combine multiple inline style objects?](#how-to-combine-multiple-inline-style-objects)                                                                                                                         |
| 65  | [How do you re-render the view when the browser is resized?](#how-to-re-render-the-view-when-the-browser-is-resized)                                                                                                       |
| 66  | [How do you pretty-print JSON with React?](#how-to-pretty-print-json-with-react)                                                                                                                                           |
| 67  | [Why can’t you update props in React?](#why-you-cant-update-props-in-react)                                                                                                                                                |
| 68  | [How do you focus an input element on page load?](#how-to-focus-an-input-element-on-page-load)                                                                                                                             |
| 69  | [How can you find the version of React at runtime in the browser?](#how-can-we-find-the-version-of-react-at-runtime-in-the-browser)                                                                                        |
| 70  | [How do you add Google Analytics for React Router?](#how-to-add-google-analytics-for-react-router)                                                                                                                         |
| 71  | [How do you apply vendor prefixes to inline styles in React?](#how-do-you-apply-vendor-prefixes-to-inline-styles-in-react)                                                                                                 |
| 72  | [How do you import and export components using React and ES6?](#how-to-import-and-export-components-using-react-and-es6)                                                                                                   |
| 73  | [What are the exceptions to React component naming?](#what-are-the-exceptions-on-react-component-naming)                                                                                                                   |
| 74  | [Is it possible to use async/await in plain React?](#is-it-possible-to-use-asyncawait-in-plain-react)                                                                                                                      |
| 75  | [What are common folder structures for React?](#what-are-the-common-folder-structures-for-react)                                                                                                                           |
| 76  | [What are popular packages for animation?](#what-are-the-popular-packages-for-animation)                                                                                                                                   |
| 77  | [What are the benefits of style modules?](#what-is-the-benefit-of-styles-modules)                                                                                                                                          |
| 78  | [What are popular React-specific linters?](#what-are-the-popular-react-specific-linters)                                                                                                                                   |
|     | **React Router**                                                                                                                                                                                                           |
| 79  | [What is React Router?](#what-is-react-router)                                                                                                                                                                             |
| 80  | [How is React Router different from the history library?](#how-react-router-is-different-from-history-library)                                                                                                             |
| 81  | [What are the <Router> components of React Router v6?](#what-are-the-router-components-of-react-router-v6)                                                                                                                 |
| 82  | [What is the purpose of the push and replace methods of history?](#what-is-the-purpose-of-push-and-replace-methods-of-history)                                                                                             |
| 83  | [How do you programmatically navigate using React Router v4?](#how-do-you-programmatically-navigate-using-react-router-v4)                                                                                                 |
| 84  | [How do you get query parameters in React Router v4?](#how-to-get-query-parameters-in-react-router-v4)                                                                                                                     |
| 85  | [Why do you get a "Router may have only one child element" warning?](#why-you-get-router-may-have-only-one-child-element-warning)                                                                                          |
| 86  | [How do you pass params to the history.push method in React Router v4?](#how-to-pass-params-to-historypush-method-in-react-router-v4)                                                                                      |
| 87  | [How do you implement a default or NotFound page?](#how-to-implement-default-or-notfound-page)                                                                                                                             |
| 88  | [How do you get history in React Router v4?](#how-to-get-history-on-react-router-v4)                                                                                                                                       |
| 89  | [How do you perform an automatic redirect after login?](#how-to-perform-automatic-redirect-after-login)                                                                                                                    |
|     | **React Internationalization**                                                                                                                                                                                             |
| 90  | [What is React Intl?](#what-is-react-intl)                                                                                                                                                                                 |
| 91  | [What are the main features of React Intl?](#what-are-the-main-features-of-react-intl)                                                                                                                                     |
| 92  | [What are the two ways of formatting in React Intl?](#what-are-the-two-ways-of-formatting-in-react-intl)                                                                                                                   |
| 93  | [How do you use FormattedMessage as a placeholder with React Intl?](#how-to-use-formattedmessage-as-placeholder-using-react-intl)                                                                                          |
| 94  | [How do you access the current locale with React Intl?](#how-to-access-current-locale-with-react-intl)                                                                                                                     |
| 95  | [How do you format a date using React Intl?](#how-to-format-date-using-react-intl)                                                                                                                                         |
|     | **React Testing**                                                                                                                                                                                                          |
| 96  | [What is the Shallow Renderer in React testing?](#what-is-shallow-renderer-in-react-testing)                                                                                                                               |
| 97  | [What is the TestRenderer package in React?](#what-is-testrenderer-package-in-react)                                                                                                                                       |
| 98  | [What is the purpose of the ReactTestUtils package?](#what-is-the-purpose-of-reacttestutils-package)                                                                                                                       |
| 99  | [What is Jest?](#what-is-jest)                                                                                                                                                                                             |
| 100 | [What are the advantages of Jest over Jasmine?](#what-are-the-advantages-of-jest-over-jasmine)                                                                                                                             |
| 101 | [Can you give a simple example of a Jest test case?](#give-a-simple-example-of-jest-test-case)                                                                                                                             |
|     | **React Redux**                                                                                                                                                                                                            |
| 102 | [What is Flux?](#what-is-flux)                                                                                                                                                                                             |
| 103 | [What is Redux?](#what-is-redux)                                                                                                                                                                                           |
| 104 | [What are the core principles of Redux?](#what-are-the-core-principles-of-redux)                                                                                                                                           |
| 105 | [What are the downsides of Redux compared to Flux?](#what-are-the-downsides-of-redux-compared-to-flux)                                                                                                                     |
| 106 | [What is the difference between mapStateToProps() and mapDispatchToProps()?](#what-is-the-difference-between-mapstatetoprops-and-mapdispatchtoprops)                                                                       |
| 107 | [Can you dispatch an action in a reducer?](#can-i-dispatch-an-action-in-reducer)                                                                                                                                           |
| 108 | [How do you access the Redux store outside a component?](#how-to-access-redux-store-outside-a-component)                                                                                                                   |
| 109 | [What are the drawbacks of the MVW pattern?](#what-are-the-drawbacks-of-mvw-pattern)                                                                                                                                       |
| 110 | [Are there any similarities between Redux and RxJS?](#are-there-any-similarities-between-redux-and-rxjs)                                                                                                                   |
| 111 | [How do you reset state in Redux?](#how-to-reset-state-in-redux)                                                                                                                                                           |
| 112 | [What is the difference between React Context and React Redux?](#what-is-the-difference-between-react-context-and-react-redux)                                                                                             |
| 113 | [Why are Redux state functions called reducers?](#why-are-redux-state-functions-called-reducers)                                                                                                                           |
| 114 | [How do you make an AJAX request in Redux?](#how-to-make-ajax-request-in-redux)                                                                                                                                            |
| 115 | [Should you keep all component states in the Redux store?](#should-i-keep-all-components-state-in-redux-store)                                                                                                             |
| 116 | [What is the proper way to access the Redux store?](#what-is-the-proper-way-to-access-redux-store)                                                                                                                         |
| 117 | [What is the difference between a component and a container in React Redux?](#what-is-the-difference-between-component-and-container-in-react-redux)                                                                       |
| 118 | [What is the purpose of constants in Redux?](#what-is-the-purpose-of-the-constants-in-redux)                                                                                                                               |
| 119 | [What are the different ways to write mapDispatchToProps()?](#what-are-the-different-ways-to-write-mapdispatchtoprops)                                                                                                     |
| 120 | [What is the use of the ownProps parameter in mapStateToProps() and mapDispatchToProps()?](#what-is-the-use-of-the-ownprops-parameter-in-mapstatetoprops-and-mapdispatchtoprops)                                           |
| 121 | [How do you structure Redux top-level directories?](#how-to-structure-redux-top-level-directories)                                                                                                                         |
| 122 | [What is Redux Saga?](#what-is-redux-saga)                                                                                                                                                                                 |
| 123 | [What is the mental model of Redux Saga?](#what-is-the-mental-model-of-redux-saga)                                                                                                                                         |
| 124 | [What are the differences between call and put in Redux Saga?](#what-are-the-differences-between-call-and-put-in-redux-saga)                                                                                               |
| 125 | [What is Redux Thunk?](#what-is-redux-thunk)                                                                                                                                                                               |
| 126 | [What are the differences between Redux Saga and Redux Thunk?](#what-are-the-differences-between-redux-saga-and-redux-thunk)                                                                                               |
| 127 | [What is Redux DevTools?](#what-is-redux-devtools)                                                                                                                                                                         |
| 128 | [What are the features of Redux DevTools?](#what-are-the-features-of-redux-devtools)                                                                                                                                       |
| 129 | [What are Redux selectors and why should you use them?](#what-are-redux-selectors-and-why-use-them)                                                                                                                        |
| 130 | [What is Redux Form?](#what-is-redux-form)                                                                                                                                                                                 |
| 131 | [What are the main features of Redux Form?](#what-are-the-main-features-of-redux-form)                                                                                                                                     |
| 132 | [How do you add multiple middlewares to Redux?](#how-to-add-multiple-middlewares-to-redux)                                                                                                                                 |
| 133 | [How do you set the initial state in Redux?](#how-to-set-initial-state-in-redux)                                                                                                                                           |
| 134 | [How is Relay different from Redux?](#how-relay-is-different-from-redux)                                                                                                                                                   |
| 135 | [What is an action in Redux?](#what-is-an-action-in-redux)                                                                                                                                                                 |
|     | **React Native**                                                                                                                                                                                                           |
| 136 | [What is the difference between React Native and React?](#what-is-the-difference-between-react-native-and-react)                                                                                                           |
| 137 | [How do you test React Native apps?](#how-to-test-react-native-apps)                                                                                                                                                       |
| 138 | [How do you log in React Native?](#how-to-do-logging-in-react-native)                                                                                                                                                      |
| 139 | [How do you debug React Native apps?](#how-to-debug-your-react-native)                                                                                                                                                     |
|     | **React Supported Libraries and Integration**                                                                                                                                                                              |
| 140 | [What is Reselect and how does it work?](#what-is-reselect-and-how-it-works)                                                                                                                                               |
| 141 | [What is Flow?](#what-is-flow)                                                                                                                                                                                             |
| 142 | [What is the difference between Flow and PropTypes?](#what-is-the-difference-between-flow-and-proptypes)                                                                                                                   |
| 143 | [How do you use Font Awesome icons in React?](#how-to-use-font-awesome-icons-in-react)                                                                                                                                     |
| 144 | [What is React DevTools?](#what-is-react-dev-tools)                                                                                                                                                                        |
| 145 | [Why does DevTools not load in Chrome for local files?](#why-is-devtools-not-loading-in-chrome-for-local-files)                                                                                                            |
| 146 | [How do you use Polymer in React?](#how-to-use-polymer-in-react)                                                                                                                                                           |
| 147 | [What are the advantages of React over Vue.js?](#what-are-the-advantages-of-react-over-vuejs)                                                                                                                              |
| 148 | [What is the difference between React and Angular?](#what-is-the-difference-between-react-and-angular)                                                                                                                     |
| 149 | [Why is the React tab not showing up in DevTools?](#why-react-tab-is-not-showing-up-in-devtools)                                                                                                                           |
| 150 | [What are styled-components?](#what-are-styled-components)                                                                                                                                                                 |
| 151 | [Can you give an example of styled-components?](#give-an-example-of-styled-components)                                                                                                                                     |
| 152 | [What is Relay?](#what-is-relay)                                                                                                                                                                                           |
|     | **Miscellaneous**                                                                                                                                                                                                          |
| 153 | [What are the main features of the Reselect library?](#what-are-the-main-features-of-reselect-library)                                                                                                                     |
| 154 | [Can you give an example of Reselect usage?](#give-an-example-of-reselect-usage)                                                                                                                                           |
| 155 | [Can Redux only be used with React?](#can-redux-only-be-used-with-react)                                                                                                                                                   |
| 156 | [Do you need a specific build tool to use Redux?](#do-you-need-to-have-a-particular-build-tool-to-use-redux)                                                                                                               |
| 157 | [How do Redux Form initial values get updated from state?](#how-redux-form-initialvalues-get-updated-from-state)                                                                                                           |
| 158 | [How do React PropTypes allow different types for one prop?](#how-react-proptypes-allow-different-types-for-one-prop)                                                                                                      |
| 159 | [Can you import an SVG file as a React component?](#can-i-import-an-svg-file-as-react-component)                                                                                                                           |
| 160 | [What is render hijacking in React?](#what-is-render-hijacking-in-react)                                                                                                                                                   |
| 161 | [How do you pass numbers to a React component?](#how-to-pass-numbers-to-react-component)                                                                                                                                   |
| 162 | [Do you need to keep all state in Redux? Should you ever use React’s internal state?](#do-i-need-to-keep-all-my-state-into-redux-should-i-ever-use-react-internal-state)                                                   |
| 163 | [What is the purpose of registerServiceWorker in React?](#what-is-the-purpose-of-registerserviceworker-in-react)                                                                                                           |
| 164 | [What is the React.memo function?](#what-is-react-memo-function)                                                                                                                                                           |
| 165 | [What is the React.lazy function?](#what-is-react-lazy-function)                                                                                                                                                           |
| 166 | [How do you prevent unnecessary updates using setState?](#how-to-prevent-unnecessary-updates-using-setstate)                                                                                                               |
| 167 | [How do you render arrays, strings, and numbers in React v16?](#how-do-you-render-array-strings-and-numbers-in-react-16-version)                                                                                           |
| 168 | [What are Hooks?](#what-are-hooks)                                                                                                                                                                                         |
| 169 | [What rules must be followed for Hooks?](#what-rules-need-to-be-followed-for-hooks)                                                                                                                                        |
| 170 | [How do you ensure Hooks follow the rules in your project?](#how-to-ensure-hooks-followed-the-rules-in-your-project)                                                                                                       |
| 171 | [What are the differences between Flux and Redux?](#what-are-the-differences-between-flux-and-redux)                                                                                                                       |
| 172 | [What are the benefits of React Router v4?](#what-are-the-benefits-of-react-router-v4)                                                                                                                                     |
| 173 | [Can you describe the componentDidCatch lifecycle method signature?](#can-you-describe-about-componentdidcatch-lifecycle-method-signature)                                                                                 |
| 174 | [In which scenarios do error boundaries not catch errors?](#in-which-scenarios-do-error-boundaries-not-catch-errors)                                                                                                       |
| 175 | [What is the behavior of uncaught errors in React v16?](#what-is-the-behavior-of-uncaught-errors-in-react-16)                                                                                                              |
| 176 | [What is the proper placement for error boundaries?](#what-is-the-proper-placement-for-error-boundaries)                                                                                                                   |
| 177 | [What is the benefit of a component stack trace from an error boundary?](#what-is-the-benefit-of-component-stack-trace-from-error-boundary)                                                                                |
| 178 | [What are default props?](#what-are-default-props)                                                                                                                                                                         |
| 179 | [What is the purpose of the displayName class property?](#what-is-the-purpose-of-displayname-class-property)                                                                                                               |
| 180 | [What is the browser support for React applications?](#what-is-the-browser-support-for-react-applications)                                                                                                                 |
| 181 | [What is code-splitting?](#what-is-code-splitting)                                                                                                                                                                         |
| 182 | [What are keyed Fragments?](#what-are-keyed-fragments)                                                                                                                                                                     |
| 183 | [Does React support all HTML attributes?](#does-react-support-all-html-attributes)                                                                                                                                         |
| 184 | [When do component props default to true?](#when-component-props-defaults-to-true)                                                                                                                                         |
| 185 | [What is Next.js and what are its major features?](#what-is-nextjs-and-major-features-of-it)                                                                                                                               |
| 186 | [How do you pass an event handler to a component?](#how-do-you-pass-an-event-handler-to-a-component)                                                                                                                       |
| 187 | [How do you prevent a function from being called multiple times?](#how-to-prevent-a-function-from-being-called-multiple-times)                                                                                             |
| 188 | [How does JSX prevent injection attacks?](#how-jsx-prevents-injection-attacks)                                                                                                                                             |
| 189 | [How do you update rendered elements?](#how-do-you-update-rendered-elements)                                                                                                                                               |
| 190 | [How do you indicate that props are read-only?](#how-do-you-say-that-props-are-read-only)                                                                                                                                  |
| 191 | [What are the conditions for safely using an index as a key?](#what-are-the-conditions-to-safely-use-the-index-as-a-key)                                                                                                   |
| 192 | [Do keys need to be globally unique?](#is-it-keys-should-be-globally-unique)                                                                                                                                               |
| 193 | [What is the popular choice for form handling?](#what-is-the-popular-choice-for-form-handling)                                                                                                                             |
| 194 | [What are the advantages of Formik over the Redux Form library?](#what-are-the-advantages-of-formik-over-redux-form-library)                                                                                               |
| 195 | [Why are you not required to use inheritance?](#why-do-you-not-required-to-use-inheritance)                                                                                                                                |
| 196 | [Can you use web components in a React application?](#can-i-use-web-components-in-react-application)                                                                                                                       |
| 197 | [What is a dynamic import?](#what-is-dynamic-import)                                                                                                                                                                       |
| 198 | [What are loadable components?](#what-are-loadable-components)                                                                                                                                                             |
| 199 | [What is a Suspense component?](#what-is-suspense-component)                                                                                                                                                               |
| 200 | [What is route-based code splitting?](#what-is-route-based-code-splitting)                                                                                                                                                 |
| 201 | [What is the purpose of the default value in Context?](#what-is-the-purpose-of-default-value-in-context)                                                                                                                   |
| 202 | [What is the diffing algorithm?](#what-is-diffing-algorithm)                                                                                                                                                               |
| 203 | [What rules are covered by the diffing algorithm?](#what-are-the-rules-covered-by-diffing-algorithm)                                                                                                                       |
| 204 | [When do you need to use refs?](#when-do-you-need-to-use-refs)                                                                                                                                                             |
| 205 | [Must a prop be named "render" for render props?](#is-it-prop-must-be-named-as-render-for-render-props)                                                                                                                    |
| 206 | [What are the problems with using render props with Pure Components?](#what-are-the-problems-of-using-render-props-with-pure-components)                                                                                   |
| 207 | [What is the windowing technique?](#what-is-windowing-technique)                                                                                                                                                           |
| 208 | [How do you print falsy values in JSX?](#how-do-you-print-falsy-values-in-jsx)                                                                                                                                             |
| 209 | [What is the typical use case for portals?](#what-is-the-typical-use-case-of-portals)                                                                                                                                      |
| 210 | [How do you set a default value for an uncontrolled component?](#how-do-you-set-default-value-for-uncontrolled-component)                                                                                                  |
| 211 | [What is your favorite React stack?](#what-is-your-favorite-react-stack)                                                                                                                                                   |
| 212 | [What is the difference between the real DOM and the Virtual DOM?](#what-is-the-difference-between-real-dom-and-virtual-dom)                                                                                               |
| 213 | [How do you add Bootstrap to a React application?](#how-to-add-bootstrap-to-a-react-application)                                                                                                                           |
| 214 | [Can you list the top websites or applications using React as a front-end framework?](#can-you-list-down-top-websites-or-applications-using-react-as-front-end-framework)                                                  |
| 215 | [Is it recommended to use the CSS-in-JS technique in React?](#is-it-recommended-to-use-css-in-js-technique-in-react)                                                                                                       |
| 216 | [Do you need to rewrite all class components with Hooks?](#do-i-need-to-rewrite-all-my-class-components-with-hooks)                                                                                                        |
| 217 | [How do you fetch data with React Hooks?](#how-to-fetch-data-with-react-hooks)                                                                                                                                             |
| 218 | [Do Hooks cover all use cases for classes?](#is-hooks-cover-all-use-cases-for-classes)                                                                                                                                     |
| 219 | [What is the stable release for Hooks support?](#what-is-the-stable-release-for-hooks-support)                                                                                                                             |
| 220 | [Why do we use array destructuring (square bracket notation) in useState?](#why-do-we-use-array-destructuring-square-brackets-notation-in-usestate)                                                                        |
| 221 | [What sources were used for introducing Hooks?](#what-are-the-sources-used-for-introducing-hooks)                                                                                                                          |
| 222 | [How do you access the imperative API of web components?](#how-do-you-access-imperative-api-of-web-components)                                                                                                             |
| 223 | [What is Formik?](#what-is-formik)                                                                                                                                                                                         |
| 224 | [What are typical middleware choices for handling asynchronous calls in Redux?](#what-are-typical-middleware-choices-for-handling-asynchronous-calls-in-redux)                                                             |
| 225 | [Do browsers understand JSX code?](#do-browsers-understand-jsx-code)                                                                                                                                                       |
| 226 | [Can you describe data flow in React?](#describe-about-data-flow-in-react)                                                                                                                                                 |
| 227 | [What is MobX?](#what-is-mobx)                                                                                                                                                                                             |
| 228 | [What are the differences between Redux and MobX?](#what-are-the-differences-between-redux-and-mobx)                                                                                                                       |
| 229 | [Should you learn ES6 before learning ReactJS?](#should-i-learn-es6-before-learning-reactjs)                                                                                                                               |
| 230 | [What is concurrent rendering?](#what-is-concurrent-rendering)                                                                                                                                                             |
| 231 | [What is the difference between async mode and concurrent mode?](#what-is-the-difference-between-async-mode-and-concurrent-mode)                                                                                           |
| 232 | [Can you use JavaScript URLs in React v16.9?](#can-i-use-javascript-urls-in-react169)                                                                                                                                      |
| 233 | [What is the purpose of the ESLint plugin for Hooks?](#what-is-the-purpose-of-eslint-plugin-for-hooks)                                                                                                                     |
| 234 | [What is the difference between imperative and declarative programming in React?](#what-is-the-difference-between-imperative-and-declarative-in-react)                                                                     |
| 235 | [What are the benefits of using TypeScript with ReactJS?](#what-are-the-benefits-of-using-typescript-with-reactjs)                                                                                                         |
| 236 | [How do you ensure a user remains authenticated on page refresh while using Context API state management?](#how-do-you-make-sure-that-user-remains-authenticated-on-page-refresh-while-using-context-api-state-management) |
| 237 | [What are the benefits of the new JSX transform?](#what-are-the-benefits-of-new-jsx-transform)                                                                                                                             |
| 238 | [How is the new JSX transform different from the old transform?](#how-is-the-new-jsx-transform-different-from-old-transform)                                                                                               |
| 239 | [What are React Server Components?](#what-are-react-server-components)                                                                                                                                                     |
| 240 | [What is prop drilling?](#what-is-prop-drilling)                                                                                                                                                                           |
| 241 | [What is the difference between the useState and useRef Hooks?](#what-is-the-difference-between-usestate-and-useref-hook)                                                                                                  |
| 242 | [What is a wrapper component?](#what-is-a-wrapper-component)                                                                                                                                                               |
| 243 | [What are the differences between the useEffect and useLayoutEffect Hooks?](#what-are-the-differences-between-useeffect-and-uselayouteffect-hooks)                                                                         |
| 244 | [What are the differences between functional and class components?](#what-are-the-differences-between-functional-and-class-components)                                                                                     |
| 245 | [What is Strict Mode in React?](#what-is-strict-mode-in-react)                                                                                                                                                             |
| 246 | [What is the benefit of Strict Mode?](#what-is-the-benefit-of-strict-mode)                                                                                                                                                 |
| 247 | [Why does Strict Mode render twice in React?](#why-does-strict-mode-render-twice-in-react)                                                                                                                                 |
| 248 | [What are the rules of JSX?](#what-are-the-rules-of-jsx)                                                                                                                                                                   |
| 249 | [What is the reason multiple JSX tags must be wrapped?](#what-is-the-reason-behind-multiple-jsx-tags-to-be-wrapped)                                                                                                        |
| 250 | [How do you prevent mutating array variables?](#how-do-you-prevent-mutating-array-variables)                                                                                                                               |
| 251 | [What are capture phase events?](#what-are-capture-phase-events)                                                                                                                                                           |
| 252 | [How does React update the screen in an application?](#how-does-react-updates-screen-in-an-application)                                                                                                                    |
| 253 | [How does React batch multiple state updates?](#how-does-react-batch-multiple-state-updates)                                                                                                                               |
| 254 | [Is it possible to prevent automatic batching?](#is-it-possible-to-prevent-automatic-batching)                                                                                                                             |
| 255 | [What is React hydration?](#what-is-react-hydration)                                                                                                                                                                       |
| 256 | [How do you update objects inside state?](#how-do-you-update-objects-inside-state)                                                                                                                                         |
| 257 | [How do you update nested objects inside state?](#How-do-you-update-nested-objects-inside-state)                                                                                                                           |
| 258 | [How do you update arrays inside state?](#how-do-you-update-arrays-inside-state)                                                                                                                                           |
| 259 | [How do you use the Immer library for state updates?](#how-do-you-use-immer-library-for-state-updates)                                                                                                                     |
| 260 | [What are the benefits of preventing direct state mutations?](#what-are-the-benefits-of-preventing-the-direct-state-mutations)                                                                                             |
| 261 | [What are the preferred and non-preferred array operations for updating state?](#what-are-the-preferred-and-non-preferred-array-operations-for-updating-the-state)                                                         |
| 262 | [What will happen when defining nested function components?](#what-will-happen-by-defining-nested-function-components)                                                                                                     |
| 263 | [Can I use keys for non-list items?](#can-i-use-keys-for-non-list-items)                                                                                                                                                   |
| 264 | [What are the guidelines to follow for writing reducers?](#what-are-the-guidelines-to-be-followed-for-writing-reducers)                                                                                                    |
|     | **Hooks**                                                                                                                                                                                                                  |
| 265 | [What is useReducer hook? Can you describe its usage?](#what-is-use-reducer-hook-can-you-describe-its-usage)                                                                                                               |
| 266 | [How do you compare useState and useReducer?](#how-do-you-compare-use-state-and-use-reducer)                                                                                                                               |
| 267 | [How does Context work with the useContext hook?](#how-does-context-works-using-usecontext-hook)                                                                                                                           |
| 268 | [What are the use cases of the useContext hook?](#what-are-the-use-cases-of-usecontext-hook)                                                                                                                               |
| 269 | [When should you use client and server components?](#when-to-use-client-and-server-components)                                                                                                                             |
| 270 | [What are the differences between the Page Router and App Router in Next.js?](#what-are-the-differences-between-page-router-and-app-router-in-nextjs)                                                                      |
| 271 | [Can you describe the useMemo() Hook?](#can-you-describe-the-usememo-hook)                                                                                                                                                 |
| 272 | [Can Hooks be used in class components?](#can-hooks-be-used-in-class-components)                                                                                                                                           |
| 273 | [What is an updater function? Should an updater function be used in all cases?](#what-is-an-updater-function-should-an-updater-function-be-used-in-all-cases)                                                              |
| 274 | [Can useState take a function as an initial value?](#can-usestate-take-a-function-as-an-initial-value)                                                                                                                     |
| 275 | [What types of values can useState hold?](#what-types-of-values-can-usestate-hold)                                                                                                                                         |
| 276 | [What happens if you call useState conditionally?](#what-happens-if-you-call-usestate-conditionally)                                                                                                                       |
| 277 | [Is useState Synchronous or Asynchronous?](#is-usestate-synchronous-or-asynchronous)                                                                                                                                       |
| 278 | [Can you explain how useState works internally?](#can-you-explain-how-usestate-works-internally)                                                                                                                           |
| 279 | [What is useReducer? Why do you use useReducer?](#what-is-usereducer-why-do-you-use-usereducer)                                                                                                                            |
| 280 | [How does useReducer work? Explain with an example](#how-does-usereducer-works-explain-with-an-example)                                                                                                                    |
| 281 | [Can you combine useReducer with useContext?](#can-you-combine-usereducer-with-usecontext)                                                                                                                                 |
| 282 | [Can you dispatch multiple actions in a row with useReducer?](#can-you-dispatch-multiple-actions-in-a-row-with-usereducer)                                                                                                 |
| 283 | [Is dispatch from useReducer asynchronous and does it update state immediately?](#is-dispatch-from-usereducer-asynchronous-and-does-it-update-state-immediately)                                                           |
| 284 | [How does useContext work? Explain with an example](#how-does-usecontext-works-explain-with-an-example)                                                                                                                    |
| 285 | [Can you use multiple Contexts in one component?](#can-you-use-multiple-contexts-in-one-component)                                                                                                                         |
| 286 | [What's a common pitfall when using useContext with objects?](#whats-a-common-pitfall-when-using-usecontext-with-objects)                                                                                                  |
| 287 | [What would the context value be for no matching provider?](#what-would-the-context-value-be-for-no-matching-provider)                                                                                                     |
| 288 | [How do reactive dependencies in the useEffect dependency array affect its execution behavior?](#how-do-reactive-dependencies-in-the-useeffect-dependency-array-affect-its-execution-behavior)                             |
| 289 | [When and how often does React invoke the setup and cleanup functions inside a useEffect hook?](#when-and-how-often-does-react-invoke-the-setup-and-cleanup-functions-inside-a-useeffect-hook)                             |
| 290 | [What happens if you return a Promise from useEffect?](#what-happens-if-you-return-a-promise-from-useeffect)                                                                                                               |
| 291 | [Can you have multiple useEffect hooks in a single component?](#can-you-have-multiple-useeffect-hooks-in-a-single-component)                                                                                               |
| 292 | [How to prevent infinite loops with useEffect?](#how-to-prevent-infinite-loops-with-useeffect)                                                                                                                             |
| 293 | [What are the use cases of useLayoutEffect?](#what-are-the-usecases-of-uselayouteffect)                                                                                                                                    |
| 294 | [How does useLayoutEffect work during server-side rendering (SSR)?](#how-does-uselayouteffect-work-during-server-side-rendering-ssr)                                                                                       |
| 295 | [What happens if you use useLayoutEffect for non-layout logic?](#what-happens-if-you-use-uselayouteffect-for-non-layout-logic)                                                                                             |
| 296 | [How does useLayoutEffect cause layout thrashing?](#how-does-uselayouteffect-cause-layout-thrashing)                                                                                                                       |
| 297 | [How do you use useRef to access a DOM element in React? Give an example](#how-do-you-use-useref-to-access-a-dom-element-in-react-give-an-example)                                                                         |
| 298 | [Can you use useRef to persist values across renders?](#can-you-use-useref-to-persist-values-across-renders)                                                                                                               |
| 299 | [Can useRef be used to store previous values?](#can-useref-be-used-to-store-previous-values)                                                                                                                               |
| 300 | [Is it possible to access a ref in the render method?](#is-it-possible-to-access-a-ref-in-the-render-method)                                                                                                               |
| 301 | [What are the common use cases of useRef hook?](#what-are-the-common-usecases-of-useref-hook)                                                                                                                              |
| 302 | [What is useImperativeHandle Hook? Give an example](#what-is-useimperativehandle-hook-give-an-example)                                                                                                                     |
| 303 | [When should you use useImperativeHandle?](#when-should-you-use-useimperativehandle)                                                                                                                                       |
| 304 | [Is it possible to use useImperativeHandle without forwardRef?](#is-that-possible-to-use-useimperativehandle-without-forwardref)                                                                                           |
| 305 | [How is useMemo different from useCallback?](#how-is-usememo-different-from-usecallback)                                                                                                                                   |
| 306 | [Does useMemo prevent re-rendering of child components?](#does-usememo-prevent-re-rendering-of-child-components)                                                                                                           |
| 307 | [What is useCallback and why is it used?](#what-is-usecallback-and-why-is-it-used)                                                                                                                                         |
| 308 | [What are Custom React Hooks, and how can you develop one?](#what-are-custom-react-hooks-and-how-can-you-develop-one)                                                                                                      |
| 309 | [How does React Fiber work? Explain in detail](#how-does-react-fiber-works-explain-in-detail)                                                                                                                              |
| 310 | [What is the useId hook and when should you use it?](#what-is-the-useid-hook-and-when-should-you-use-it)                                                                                                                   |
| 311 | [What is the useDeferredValue hook?](#what-is-the-usedeferredvalue-hook)                                                                                                                                                   |
| 312 | [What is the useTransition hook and how does it differ from useDeferredValue?](#what-is-the-usetransition-hook-and-how-does-it-differ-from-usedeferredvalue)                                                               |
| 313 | [What is the useSyncExternalStore hook?](#what-is-the-usesyncexternalstore-hook)                                                                                                                                           |
| 314 | [What is the useInsertionEffect hook?](#what-is-the-useinsertioneffect-hook)                                                                                                                                               |
| 315 | [How do you share state logic between components using custom hooks?](#how-do-you-share-state-logic-between-components-using-custom-hooks)                                                                                 |
| 316 | [What is the useDebugValue hook?](#what-is-the-usedebugvalue-hook)                                                                                                                                                         |
| 317 | [How do you handle cleanup in useEffect?](#how-do-you-handle-cleanup-in-useeffect)                                                                                                                                         |
| 318 | [What are the differences between useEffect and useEvent (experimental)?](#what-are-the-differences-between-useeffect-and-useevent-experimental)                                                                           |
| 319 | [What are the best practices for using React Hooks?](#what-are-the-best-practices-for-using-react-hooks)                                                                                                                   |

</details>

### Table of Contents

<details open>
<summary>
Hide/Show table of contents
</summary>

| No. | Questions                                                                                                                                                                                  |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
|     | **Old Q&A**                                                                                                                                                                                |
| 1   | [Why should we not update the state directly?](#why-should-we-not-update-the-state-directly)                                                                                               |
| 2   | [What is the purpose of callback function as an argument of setState()?](#what-is-the-purpose-of-callback-function-as-an-argument-of-setstate)                                             |
| 3   | [How to bind methods or event handlers in JSX callbacks?](#how-to-bind-methods-or-event-handlers-in-jsx-callbacks)                                                                         |
| 4   | [How to pass a parameter to an event handler or callback?](#how-to-pass-a-parameter-to-an-event-handler-or-callback)                                                                       |
| 5   | [What is the use of refs?](#what-is-the-use-of-refs)                                                                                                                                       |
| 6   | [How to create refs?](#how-to-create-refs)                                                                                                                                                 |
| 7   | [What are forward refs?](#what-are-forward-refs)                                                                                                                                           |
| 8   | [Which is preferred option with in callback refs and findDOMNode()?](#which-is-preferred-option-with-in-callback-refs-and-finddomnode)                                                     |
| 9   | [Why are String Refs legacy?](#why-are-string-refs-legacy)                                                                                                                                 |
| 10  | [What are the different phases of component lifecycle?](#what-are-the-different-phases-of-component-lifecycle)                                                                             |
| 11  | [What are the lifecycle methods of React?](#what-are-the-lifecycle-methods-of-react)                                                                                                       |
| 12  | [How to create props proxy for HOC component?](#how-to-create-props-proxy-for-hoc-component)                                                                                               |
| 13  | [What is context?](#what-is-context)                                                                                                                                                       |
| 14  | [What is the purpose of using super constructor with props argument?](#what-is-the-purpose-of-using-super-constructor-with-props-argument)                                                 |
| 15  | [How to set state with a dynamic key name?](#how-to-set-state-with-a-dynamic-key-name)                                                                                                     |
| 16  | [What would be the common mistake of function being called every time the component renders?](#what-would-be-the-common-mistake-of-function-being-called-every-time-the-component-renders) |
| 17  | [What are error boundaries in React v16](#what-are-error-boundaries-in-react-v16)                                                                                                          |
| 18  | [How are error boundaries handled in React v15?](#how-are-error-boundaries-handled-in-react-v15)                                                                                           |
| 19  | [What is the purpose of render method of react-dom?](#what-is-the-purpose-of-render-method-of-react-dom)                                                                                   |
| 20  | [What will happen if you use setState in constructor?](#what-will-happen-if-you-use-setstate-in-constructor)                                                                               |
| 21  | [Is it good to use setState() in componentWillMount() method?](#is-it-good-to-use-setstate-in-componentwillmount-method)                                                                   |
| 22  | [What will happen if you use props in initial state?](#what-will-happen-if-you-use-props-in-initial-state)                                                                                 |
| 23  | [How you use decorators in React?](#how-you-use-decorators-in-react)                                                                                                                       |
| 24  | [What is CRA and its benefits?](#what-is-cra-and-its-benefits)                                                                                                                             |
| 25  | [What is the lifecycle methods order in mounting?](#what-is-the-lifecycle-methods-order-in-mounting)                                                                                       |
| 26  | [What are the lifecycle methods going to be deprecated in React v16?](#what-are-the-lifecycle-methods-going-to-be-deprecated-in-react-v16)                                                 |
| 27  | [What is the purpose of getDerivedStateFromProps() lifecycle method?](#what-is-the-purpose-of-getderivedstatefromprops-lifecycle-method)                                                   |
| 28  | [What is the purpose of getSnapshotBeforeUpdate() lifecycle method?](#what-is-the-purpose-of-getsnapshotbeforeupdate-lifecycle-method)                                                     |
| 29  | [What is the recommended way for naming components?](#what-is-the-recommended-way-for-naming-components)                                                                                   |
| 30  | [What is the recommended ordering of methods in component class?](#what-is-the-recommended-ordering-of-methods-in-component-class)                                                         |
| 31  | [Why we need to pass a function to setState()?](#why-we-need-to-pass-a-function-to-setstate)                                                                                               |
| 32  | [Why is isMounted() an anti-pattern and what is the proper solution?](#why-is-ismounted-an-anti-pattern-and-what-is-the-proper-solution)                                                   |
| 33  | [What is the difference between constructor and getInitialState?](#what-is-the-difference-between-constructor-and-getinitialstate)                                                         |
| 34  | [Can you force a component to re-render without calling setState?](#can-you-force-a-component-to-re-render-without-calling-setstate)                                                       |
| 35  | [What is the difference between super() and super(props) in React using ES6 classes?](#what-is-the-difference-between-super-and-superprops-in-react-using-es6-classes)                     |
| 36  | [What is the difference between setState and replaceState methods?](#what-is-the-difference-between-setstate-and-replacestate-methods)                                                     |
| 37  | [How to listen to state changes?](#how-to-listen-to-state-changes)                                                                                                                         |
| 38  | [What is the recommended approach of removing an array element in react state?](#what-is-the-recommended-approach-of-removing-an-array-element-in-react-state)                             |
| 39  | [Is it possible to use React without rendering HTML?](#is-it-possible-to-use-react-without-rendering-html)                                                                                 |
| 40  | [What are the possible ways of updating objects in state?](#what-are-the-possible-ways-of-updating-objects-in-state)                                                                       |
| 41  | [What are the approaches to include polyfills in your create-react-app?](#what-are-the-approaches-to-include-polyfills-in-your-create-react-app)                                           |
| 42  | [How to use https instead of http in create-react-app?](#how-to-use-https-instead-of-http-in-create-react-app)                                                                             |
| 43  | [How to avoid using relative path imports in create-react-app?](#how-to-avoid-using-relative-path-imports-in-create-react-app)                                                             |
| 44  | [How to update a component every second?](#how-to-update-a-component-every-second)                                                                                                         |
| 45  | [Why is a component constructor called only once?](#why-is-a-component-constructor-called-only-once)                                                                                       |
| 46  | [How to define constants in React?](#how-to-define-constants-in-react)                                                                                                                     |
| 47  | [How to programmatically trigger click event in React?](#how-to-programmatically-trigger-click-event-in-react)                                                                             |
| 48  | [How to make AJAX call and In which component lifecycle methods should I make an AJAX call?](#how-to-make-ajax-call-and-in-which-component-lifecycle-methods-should-i-make-an-ajax-call)   |
| 49  | [What are render props?](#what-are-render-props)                                                                                                                                           |
| 50  | [How to dispatch an action on load?](#how-to-dispatch-an-action-on-load)                                                                                                                   |
| 51  | [How to use connect from React Redux?](#how-to-use-connect-from-react-redux)                                                                                                               |
| 52  | [Whats the purpose of at symbol in the redux connect decorator?](#whats-the-purpose-of-at-symbol-in-the-redux-connect-decorator)                                                           |
| 53  | [How to use TypeScript in create-react-app application?](#how-to-use-typescript-in-create-react-app-application)                                                                           |
| 54  | [Does the statics object work with ES6 classes in React?](#does-the-statics-object-work-with-es6-classes-in-react)                                                                         |
| 55  | [Why are inline ref callbacks or functions not recommended?](#why-are-inline-ref-callbacks-or-functions-not-recommended)                                                                   |
| 56  | [What are HOC factory implementations?](#what-are-hoc-factory-implementations)                                                                                                             |
| 57  | [How to use class field declarations syntax in React classes?](#how-to-use-class-field-declarations-syntax-in-react-classes)                                                               |
| 58  | [Why do you not need error boundaries for event handlers?](#why-do-you-not-need-error-boundaries-for-event-handlers)                                                                       |
| 59  | [What is the difference between try catch block and error boundaries?](#what-is-the-difference-between-try-catch-block-and-error-boundaries)                                               |
| 60  | [What is the required method to be defined for a class component?](#what-is-the-required-method-to-be-defined-for-a-class-component)                                                       |
| 61  | [What are the possible return types of render method?](#what-are-the-possible-return-types-of-render-method)                                                                               |
| 62  | [What is the main purpose of constructor?](#what-is-the-main-purpose-of-constructor)                                                                                                       |
| 63  | [Is it mandatory to define constructor for React component?](#is-it-mandatory-to-define-constructor-for-react-component)                                                                   |
| 64  | [Why should not call setState in componentWillUnmount?](#why-should-not-call-setstate-in-componentwillunmount)                                                                             |
| 65  | [What is the purpose of getDerivedStateFromError?](#what-is-the-purpose-of-getderivedstatefromerror)                                                                                       |
| 66  | [What is the methods order when component re-rendered?](#what-is-the-methods-order-when-component-re-rendered)                                                                             |
| 67  | [What are the methods invoked during error handling?](#what-are-the-methods-invoked-during-error-handling)                                                                                 |
| 68  | [What is the purpose of unmountComponentAtNode method?](#what-is-the-purpose-of-unmountcomponentatnode-method)                                                                             |
| 69  | [What are the limitations with HOCs?](#what-are-the-limitations-with-hocs)                                                                                                                 |
| 70  | [How to debug forwardRefs in DevTools?](#how-to-debug-forwardrefs-in-devtools)                                                                                                             |
| 71  | [Is it good to use arrow functions in render methods?](#is-it-good-to-use-arrow-functions-in-render-methods)                                                                               |
| 72  | [How do you say that state updates are merged?](#how-do-you-say-that-state-updates-are-merged)                                                                                             |
| 73  | [How do you pass arguments to an event handler?](#how-do-you-pass-arguments-to-an-event-handler)                                                                                           |
| 74  | [How to prevent component from rendering?](#how-to-prevent-component-from-rendering)                                                                                                       |
| 75  | [Give an example on How to use context?](#give-an-example-on-how-to-use-context)                                                                                                           |
| 76  | [How do you use contextType?](#how-do-you-use-contexttype)                                                                                                                                 |
| 77  | [What is a consumer?](#what-is-a-consumer)                                                                                                                                                 |
| 78  | [How do you solve performance corner cases while using context?](#how-do-you-solve-performance-corner-cases-while-using-context)                                                           |
| 79  | [What is the purpose of forward ref in HOCs?](#what-is-the-purpose-of-forward-ref-in-hocs)                                                                                                 |
| 80  | [Is it ref argument available for all functions or class components?](#is-it-ref-argument-available-for-all-functions-or-class-components)                                                 |
| 81  | [Why do you need additional care for component libraries while using forward refs?](#why-do-you-need-additional-care-for-component-libraries-while-using-forward-refs)                     |
| 82  | [How to create react class components without ES6?](#how-to-create-react-class-components-without-es6)                                                                                     |
| 83  | [Is it possible to use react without JSX?](#is-it-possible-to-use-react-without-jsx)                                                                                                       |
| 84  | [How do you create HOC using render props?](#how-do-you-create-hoc-using-render-props)                                                                                                     |
| 85  | [What is react scripts?](#what-is-react-scripts)                                                                                                                                           |
| 86  | [What are the features of create react app?](#what-are-the-features-of-create-react-app)                                                                                                   |
| 87  | [What is the purpose of renderToNodeStream method?](#what-is-the-purpose-of-rendertonodestream-method)                                                                                     |
| 88  | [How do you get redux scaffolding using create-react-app?](#how-do-you-get-redux-scaffolding-using-create-react-app)                                                                       |
| 89  | [What is state mutation and how to prevent it?](#what-is-state-mutation-and-how-to-prevent-it)                                                                                             |

</details>

## Core React

1.  ### What is React?

    React (aka React.js or ReactJS) is an **open-source front-end JavaScript library** for building user interfaces based on components. It's used for handling the view layer in web and mobile applications, and allows developers to create reusable UI components and manage the state of those components efficiently.

    React was created by [Jordan Walke](https://github.com/jordwalke), a software engineer at Facebook (now Meta). It was first deployed on Facebook's News Feed in 2011 and on Instagram in 2012. The library was open-sourced in May 2013 and has since become one of the most popular JavaScript libraries for building modern user interfaces.

    **[⬆ Back to Top](#table-of-contents)**

2.  ### What is the history behind React evolution?

    The history of ReactJS started in 2010 with the creation of **XHP**. XHP is a PHP extension which improved the syntax of the language such that XML document fragments become valid PHP expressions and the primary purpose was used to create custom and reusable HTML elements.

    The main principle of this extension was to make front-end code easier to understand and to help avoid cross-site scripting attacks. The project was successful to prevent the malicious content submitted by the scrubbing user.

    But there was a different problem with XHP in which dynamic web applications require many roundtrips to the server, and XHP did not solve this problem. Also, the whole UI was re-rendered for small change in the application. Later, the initial prototype of React is created with the name **FaxJ** by Jordan inspired from XHP. Finally after sometime React has been introduced as a new library into JavaScript world.

    <details>
        <summary><b>See deep-dive answer</b></summary>
        The evolution of React has a fascinating history that spans over a decade:

    **2010-2011: The Origins**
    - The journey began with **XHP**, a PHP extension created at Facebook that allowed HTML components to be used in PHP code
    - XHP improved front-end code readability and helped prevent cross-site scripting (XSS) attacks
    - However, XHP had limitations with dynamic web applications, requiring frequent server roundtrips and complete UI re-renders for small changes

    **2011-2012: Early Development**
    - Jordan Walke created the first prototype called **FaxJS** (later renamed to React), inspired by XHP's component model
    - The key innovation was bringing XHP's component model to JavaScript with performance improvements
    - React introduced the Virtual DOM concept to solve the performance issues of full page re-renders
    - First deployed internally on Facebook's News Feed in 2011 and Instagram in 2012

    **2013: Public Release**
    - React was officially open-sourced at JSConf US in May 2013
    - Initial public reception was mixed, with some developers skeptical about the JSX syntax and the approach of mixing markup with JavaScript

    **2014-2015: Growing Adoption**
    - React Native was announced in 2015, extending React's paradigm to mobile app development
    - The ecosystem began to grow with tools like Redux for state management
    - Companies beyond Facebook began adopting React for production applications

    **2016-2018: Maturation**
    - React 16 ("Fiber") was released in 2017 with a complete rewrite of the core architecture
    - Introduction of new features like Error Boundaries, Portals, and improved server-side rendering
    - React 16.3 introduced the Context API for easier state management

    **2019-Present: Modern React**
    - React Hooks were introduced in React 16.8 (February 2019), revolutionizing state management in functional components
    - React 17 (October 2020) focused on making React upgrades easier
    - React 18 (March 2022) introduced concurrent rendering and automatic batching
    - React continues to evolve with Server Components, the new React compiler (React Forget), and other performance improvements
    </details>

    **Note:** JSX, React's syntax extension, was indeed inspired by XHP's approach of embedding XML-like syntax in code.

    **[⬆ Back to Top](#table-of-contents)**

3.  ### What are the major features of React?

    React offers a powerful set of features that have made it one of the most popular JavaScript libraries for building user interfaces:

    **Core Features:**
    - **Component-Based Architecture**: React applications are built using components - independent, reusable pieces of code that return HTML via a render function. This modular approach enables better code organization, reusability, and maintenance.

    - **Virtual DOM**: React creates an in-memory data structure cache, computes the resulting differences, and efficiently updates only the changed parts in the browser DOM. This approach significantly improves performance compared to direct DOM manipulation.

    - **JSX (JavaScript XML)**: A syntax extension that allows writing HTML-like code in JavaScript. JSX makes the code more readable and expressive while providing the full power of JavaScript.

    - **Unidirectional Data Flow**: React follows a one-way data binding model where data flows from parent to child components. This makes the code more predictable and easier to debug.

    - **Declarative UI**: React allows you to describe what your UI should look like for a given state, and it handles the DOM updates when the underlying data changes.

    **Advanced Features:**
    - **React Hooks**: Introduced in React 16.8, hooks allow using state and other React features in functional components without writing classes.

    - **Context API**: Provides a way to share values between components without explicitly passing props through every level of the component tree.

    - **Error Boundaries**: Components that catch JavaScript errors anywhere in their child component tree and display fallback UI instead of crashing.

    - **Server-Side Rendering (SSR)**: Enables rendering React components on the server before sending HTML to the client, improving performance and SEO.

    - **Concurrent Mode**: A set of new features (in development) that help React apps stay responsive and gracefully adjust to the user's device capabilities and network speed.

    - **React Server Components**: A new feature that allows components to be rendered entirely on the server, reducing bundle size and improving performance.

    - **Suspense**: A feature that lets your components "wait" for something before rendering, supporting code-splitting and data fetching with cleaner code.

    These features collectively make React powerful for building everything from small widgets to complex, large-scale web applications.

    **[⬆ Back to Top](#table-of-contents)**

4.  ### What is JSX?

    _JSX_ stands for _JavaScript XML_ and it is an XML-like syntax extension to ECMAScript. Basically it just provides the syntactic sugar for the `React.createElement(type, props, ...children)` function, giving us expressiveness of JavaScript along with HTML like template syntax.

    In the example below, the text inside `<h1>` tag is returned as JavaScript function to the render function.

    ```jsx harmony
    export default function App() {
      return <h1 className="greeting">{"Hello, this is a JSX Code!"}</h1>;
    }
    ```

    If you don't use JSX syntax then the respective JavaScript code should be written as below,

    ```javascript
    import { createElement } from "react";

    export default function App() {
      return createElement("h1", { className: "greeting" }, "Hello, this is a JSX Code!");
    }
    ```

     <details><summary><b>See Class</b></summary>
     <p>

    ```jsx harmony
    class App extends React.Component {
      render() {
        return <h1 className="greeting">{"Hello, this is a JSX Code!"}</h1>;
      }
    }
    ```

     </p>
     </details>

    **Note:** JSX is stricter than HTML

    **[⬆ Back to Top](#table-of-contents)**

5.  ### What is the difference between an Element and a Component?

    **Element:**
    - A React **Element** is a plain JavaScript object that describes what you want to see on the UI. It represents a DOM node or a component at a specific point in time.
    - Elements are immutable: once created, you cannot change their properties. Instead, you create new elements to reflect updates.
    - Elements can be nested within other elements through their `props`.
    - Creating an element is a fast, lightweight operation—it does **not** create any actual DOM nodes or render anything to the screen directly.

      **Example (without JSX):**

      ```js
      const element = React.createElement("button", { id: "login-btn" }, "Login");
      ```

      **Equivalent JSX syntax:**

      ```jsx
      <button id="login-btn">Login</button>
      ```

      **The object returned by `React.createElement`:**

      ```js
      {
        type: 'button',
        props: {
          id: 'login-btn',
          children: 'Login'
        }
      }
      ```

      Elements are then passed to the React DOM renderer (e.g., `ReactDOM.render()`), which translates them to actual DOM nodes.

      ***

    **Component:**
    - A **Component** is a function or class that returns an element (or a tree of elements) to describe part of the UI. Components can accept inputs (called **props**) and manage their own state (in case of class or function components with hooks).
    - Components allow you to split the UI into independent, reusable pieces, each isolated and composable.
    - You can define a component using a function or a class:

      **Example (Function Component with JSX):**

      ```jsx
      const Button = ({ handleLogin }) => (
        <button id="login-btn" onClick={handleLogin}>
          Login
        </button>
      );
      ```

      When JSX is compiled, it's transformed into a tree of `React.createElement` calls:

      ```js
      const Button = ({ handleLogin }) => React.createElement("button", { id: "login-btn", onClick: handleLogin }, "Login");
      ```

      ***

    **In summary:**
    - **Elements** are the smallest building blocks in React—objects that describe what you want to see.
    - **Components** are functions or classes that return elements and encapsulate logic, structure, and behavior for parts of your UI.

    > Think of **elements** as the instructions for creating UI, and **components** as reusable blueprints that combine logic and structure to generate those instructions.

    **[⬆ Back to Top](#table-of-contents)**

6.  ### How to create components in React?

    Components are the building blocks of creating User Interfaces(UI) in React. There are two possible ways to create a component.
    1. **Function Components:** This is the simplest way to create a component. Those are pure JavaScript functions that accept props object as the one and only one parameter and return React elements to render the output:

       ```jsx harmony
       function Greeting({ message }) {
         return <h1>{`Hello, ${message}`}</h1>;
       }
       ```

    2. **Class Components:** You can also use ES6 class to define a component. The above function component can be written as a class component:

       ```jsx harmony
       class Greeting extends React.Component {
         render() {
           return <h1>{`Hello, ${this.props.message}`}</h1>;
         }
       }
       ```

    **[⬆ Back to Top](#table-of-contents)**

7.  ### When to use a Class Component over a Function Component?

    After the addition of Hooks(i.e. React 16.8 onwards) it is always recommended to use Function components over Class components in React. Because you could use state, lifecycle methods and other features that were only available in class component present in function component too.

    But even there are two reasons to use Class components over Function components.
    1. If you need a React functionality whose Function component equivalent is not present yet, like Error Boundaries.
    2. In older versions, If the component needs _state or lifecycle methods_ then you need to use class component.

    So the summary to this question is as follows:

    **Use Function Components:**
    - If you don't need state or lifecycle methods, and your component is purely presentational.
    - For simplicity, readability, and modern code practices, especially with the use of React Hooks for state and side effects.

    **Use Class Components:**
    - If you need to manage state or use lifecycle methods.
    - In scenarios where backward compatibility or integration with older code is necessary.

    **Note:** You can also use reusable [react error boundary](https://github.com/bvaughn/react-error-boundary) third-party component without writing any class. i.e, No need to use class components for Error boundaries.

    The usage of Error boundaries from the above library is quite straight forward.

    > **_Note when using react-error-boundary:_** ErrorBoundary is a client component. You can only pass props to it that are serializable or use it in files that have a `"use client";` directive.

    ```jsx
    "use client";

    import { ErrorBoundary } from "react-error-boundary";

    <ErrorBoundary fallback={<div>Something went wrong</div>}>
      <ExampleApplication />
    </ErrorBoundary>;
    ```

    **[⬆ Back to Top](#table-of-contents)**

8.  ### What are Pure Components?

    Pure components are the components which render the same output for the same state and props. In function components, you can achieve these pure components through memoized `React.memo()` API wrapping around the component. This API prevents unnecessary re-renders by comparing the previous props and new props using shallow comparison. So it will be helpful for performance optimizations.

    But at the same time, it won't compare the previous state with the current state because function component itself prevents the unnecessary rendering by default when you set the same state again.

    The syntactic representation of memoized components looks like below,

    ```jsx
    const MemoizedComponent = memo(SomeComponent, arePropsEqual?);
    ```

    Below is the example of how child component(i.e., EmployeeProfile) prevents re-renders for the same props passed by parent component(i.e.,EmployeeRegForm).

    ```jsx
    import { memo, useState } from "react";

    const EmployeeProfile = memo(function EmployeeProfile({ name, email }) {
      return (
        <>
          <p>Name:{name}</p>
          <p>Email: {email}</p>
        </>
      );
    });
    export default function EmployeeRegForm() {
      const [name, setName] = useState("");
      const [email, setEmail] = useState("");
      return (
        <>
          <label>
            Name: <input value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label>
            Email: <input value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <hr />
          <EmployeeProfile name={name} />
        </>
      );
    }
    ```

    In the above code, the email prop has not been passed to child component. So there won't be any re-renders for email prop change.

    In class components, the components extending _`React.PureComponent`_ instead of _`React.Component`_ become the pure components. When props or state changes, _PureComponent_ will do a shallow comparison on both props and state by invoking `shouldComponentUpdate()` lifecycle method.

    **Note:** `React.memo()` is a higher-order component.

    **[⬆ Back to Top](#table-of-contents)**

9.  ### What is state in React?

    _State_ of a component is an object that holds some information that may change over the lifetime of the component. The important point is whenever the state object changes, the component re-renders. It is always recommended to make our state as simple as possible and minimize the number of stateful components.

    ![state](images/state.jpg)

    Let's take an example of **User** component with `message` state. Here, **useState** hook has been used to add state to the User component and it returns an array with current state and function to update it.

    ```jsx harmony
    import { useState } from "react";

    function User() {
      const [message, setMessage] = useState("Welcome to React world");

      return (
        <div>
          <h1>{message}</h1>
        </div>
      );
    }
    ```

    Whenever React calls your component or access `useState` hook, it gives you a snapshot of the state for that particular render.

    <details><summary><b>See Class</b></summary>
    <p>

    ```jsx harmony
    import React from "react";
    class User extends React.Component {
      constructor(props) {
        super(props);

        this.state = {
          message: "Welcome to React world",
        };
      }

      render() {
        return (
          <div>
            <h1>{this.state.message}</h1>
          </div>
        );
      }
    }
    ```

    </p>
    </details>

    State is similar to props, but it is private and fully controlled by the component ,i.e., it is not accessible to any other component till the owner component decides to pass it.

    **[⬆ Back to Top](#table-of-contents)**

10. ### What are props in React?

    _Props_ are inputs to components. They are single values or objects containing a set of values that are passed to components on creation similar to HTML-tag attributes. Here, the data is passed down from a parent component to a child component.

    The primary purpose of props in React is to provide following component functionality:
    1. Pass custom data to your component.
    2. Trigger state changes.
    3. Use via `this.props.reactProp` inside component's `render()` method.

    For example, let us create an element with `reactProp` property:

    ```jsx harmony
    <Element reactProp={"1"} />
    ```

    This `reactProp` (or whatever you came up with) attribute name then becomes a property attached to React's native props object which originally already exists on all components created using React library.

    ```jsx harmony
    props.reactProp;
    ```

    For example, the usage of props in function component looks like below:

    ```jsx
    import React from "react";
    import ReactDOM from "react-dom";

    const ChildComponent = (props) => {
      return (
        <div>
          <p>{props.name}</p>
          <p>{props.age}</p>
          <p>{props.gender}</p>
        </div>
      );
    };

    const ParentComponent = () => {
      return (
        <div>
          <ChildComponent name="John" age="30" gender="male" />
          <ChildComponent name="Mary" age="25" geneder="female" />
        </div>
      );
    };
    ```

The properties from props object can be accessed directly using destructing feature from ES6 (ECMAScript 2015). It is also possible to fallback to default value when the prop value is not specified. The above child component can be simplified like below.

```jsx harmony
const ChildComponent = ({ name, age, gender = "male" }) => {
  return (
    <div>
      <p>{name}</p>
      <p>{age}</p>
      <p>{gender}</p>
    </div>
  );
};
```

**Note:** The default value won't be used if you pass `null` or `0` value. i.e, default value is only used if the prop value is missed or `undefined` value has been passed.

  <details><summary><b>See Class</b></summary>
     The Props accessed in Class Based Component as below

```jsx
import React from "react";
import ReactDOM from "react-dom";

class ChildComponent extends React.Component {
  render() {
    return (
      <div>
        <p>{this.props.name}</p>
        <p>{this.props.age}</p>
        <p>{this.props.gender}</p>
      </div>
    );
  }
}

class ParentComponent extends React.Component {
  render() {
    return (
      <div>
        <ChildComponent name="John" age="30" gender="male" />
        <ChildComponent name="Mary" age="25" gender="female" />
      </div>
    );
  }
}
```

  </details>

**[⬆ Back to Top](#table-of-contents)**

11. ### What is the difference between state and props?

    In React, both **state** and **props** are plain JavaScript objects, but they serve different purposes and have distinct behaviors:

    ### State
    - **Definition:**  
      State is a data structure that is managed within a component. It represents information that can change over the lifetime of the component.
    - **Mutability:**  
      State is mutable, meaning it can be changed using the setter function (`setState` in class components or the updater function from `useState` in functional components).
    - **Scope:**  
      State is local to the component where it is defined. Only that component can modify its own state.
    - **Usage:**  
      State is typically used for data that needs to change in response to user actions, network responses, or other dynamic events.
    - **Re-rendering:**  
      Updating the state triggers a re-render of the component and its descendants.

    ### Props
    - **Definition:**  
      Props (short for “properties”) are inputs to a component, provided by its parent component.
    - **Mutability:**  
      Props are read-only. A component cannot modify its own props; they are immutable from the component’s perspective.
    - **Scope:**  
      Props are used to pass data and event handlers down the component tree, enabling parent components to configure or communicate with their children.
    - **Usage:**  
      Props are commonly used to make components reusable and configurable. They allow the same component to be rendered with different data or behavior.
    - **Analogy:**  
      Think of props as arguments to a function, whereas state is like variables declared inside the function.

    ### Summary Table

    | Feature    | State                              | Props                              |
    | ---------- | ---------------------------------- | ---------------------------------- |
    | Managed by | The component itself               | Parent component                   |
    | Mutable    | Yes                                | No (read-only)                     |
    | Scope      | Local to the component             | Passed from parent to child        |
    | Usage      | Manage dynamic data and UI changes | Configure and customize component  |
    | Update     | Using setState/useState            | Cannot be updated by the component |

    ***

    **[⬆ Back to Top](#table-of-contents)**

12. ### What is the difference between HTML and React event handling?

    Below are some of the main differences between HTML and React event handling,
    1. In HTML, the event name usually represents in _lowercase_ as a convention:

       ```html
       <button onclick="activateLasers()"></button>
       ```

       Whereas in React it follows _camelCase_ convention:

       ```jsx harmony
       <button onClick={activateLasers}>
       ```

    2. In HTML, you can return `false` to prevent default behavior:

       ```html
       <a href="#" onclick='console.log("The link was clicked."); return false;' />
       ```

       Whereas in React you must call `preventDefault()` explicitly:

       ```javascript
       function handleClick(event) {
         event.preventDefault();
         console.log("The link was clicked.");
       }
       ```

    3. In HTML, you need to invoke the function by appending `()`
       Whereas in react you should not append `()` with the function name. (refer "activateLasers" function in the first point for example)

    **[⬆ Back to Top](#table-of-contents)**

13. ### What are synthetic events in React?

    `SyntheticEvent` is a cross-browser wrapper around the browser's native event. Its API is same as the browser's native event, including `stopPropagation()` and `preventDefault()`, except the events work identically across all browsers. The native events can be accessed directly from synthetic events using `nativeEvent` attribute.

    Let's take an example of `BookStore` title search component with the ability to get all native event properties

    ```js
    function BookStore() {
      function handleTitleChange(e) {
        console.log("The new title is:", e.target.value);
        console.log("Synthetic event:", e); // React SyntheticEvent
        console.log("Native event:", e.nativeEvent); // Browser native event
        e.stopPropagation();
        e.preventDefault();
      }

      return <input name="title" onChange={handleTitleChange} />;
    }
    ```

    List of common synthetic events are:
    - `onClick`
    - `onChange`
    - `onSubmit`
    - `onKeyDown`, `onKeyUp`
    - `onFocus`, `onBlur`
    - `onMouseEnter`, `onMouseLeave`
    - `onTouchStart`, `onTouchEnd`

    **[⬆ Back to Top](#table-of-contents)**

14. ### What are inline conditional expressions?

    You can use either _if statements_ or _ternary expressions_ which are available in JS(and JSX in React) to conditionally execute or render expressions. Apart from these approaches, you can also embed any expressions in JSX by wrapping them in curly braces and then followed by JS logical operator `&&`. It is helpful to render elements conditionally within a single line and commonly used for concise logic, especially in JSX rendering.

    ```jsx harmony
    <h1>Hello!</h1>;
    {
      messages.length > 0 && !isLogin ? <h2>You have {messages.length} unread messages.</h2> : <h2>You don't have unread messages.</h2>;
    }
    ```

    **[⬆ Back to Top](#table-of-contents)**

15. ### What is "key" prop and what is the benefit of using it in arrays of elements?

    A `key` is a special attribute you **should** include when mapping over arrays to render data. _Key_ prop helps React identify which items have changed, are added, or are removed.

    Keys should be unique among its siblings. Most often we use ID from our data as _key_:

    ```jsx harmony
    const todoItems = todos.map((todo) => <li key={todo.id}>{todo.text}</li>);
    ```

    When you don't have stable IDs for rendered items, you may use the item _index_ as a _key_ as a last resort:

    ```jsx harmony
    const todoItems = todos.map((todo, index) => <li key={index}>{todo.text}</li>);
    ```

    **Benefits of key:**
    - Enables React to **efficiently update and re-render** components.
    - Prevents unnecessary re-renders by **reusing** components when possible.
    - Helps **maintain internal state** of list items correctly.

    **Note:**
    1. Using _indexes_ for _keys_ is **not recommended** if the order of items may change. This can negatively impact performance and may cause issues with component state.
    2. If you extract list item as separate component then apply _keys_ on list component instead of `li` tag.
    3. There will be a warning message in the console if the `key` prop is not present on list items.
    4. The key attribute accepts either string or number and internally convert it as string type.
    5. Don't generate the key on the fly something like `key={Math.random()}`. Because the keys will never match up between re-renders and DOM created everytime.

    **[⬆ Back to Top](#table-of-contents)**

16. ### What is Virtual DOM?

    The _Virtual DOM_ (VDOM) is a lightweight, in-memory representation of _Real DOM_ used by libraries like React to optimize UI rendering. The representation of a UI is kept in memory and synced with the "real" DOM. It's a step that happens between the render function being called and the displaying of elements on the screen. This entire process is called _reconciliation_.

    **[⬆ Back to Top](#table-of-contents)**

17. ### How Virtual DOM works?

    The _Virtual DOM_ works in five simple steps.

    **1. Initial Render**  
     When a UI component renders for the first time, it returns JSX. React uses this structure to create a Virtual DOM tree, which is a lightweight copy of the actual DOM. This Virtual DOM is then used to build and render the Real DOM in the browser.

    **2. State or Props Change**  
     When the component's state or props change, React creates a new Virtual DOM reflecting the updated UI. However, it doesn't immediately update the Real DOM; instead, it works in memory to prepare for an efficient update.

    ![vdom](images/vdom1.png)

    **3. Diffing Algorithm**  
     React then compares the new Virtual DOM with the previous one using a process called diffing. It determines what has changed between the two versions and identifies the minimal set of updates needed.

    ![vdom2](images/vdom2.png)

    **4. Reconciliation**  
     Based on the diffing results, React decides which parts of the Real DOM should be updated. It avoids re-rendering the entire DOM and instead updates only the elements that actually changed.

    ![vdom3](images/vdom3.png)

    **5. Efficient DOM Updates**  
     This entire process—working with the Virtual DOM, diffing, and selective updating—makes the UI rendering much faster and more efficient than manipulating the Real DOM directly.

    **[⬆ Back to Top](#table-of-contents)**

18. ### What is the difference between Shadow DOM and Virtual DOM?

    The _Shadow DOM_ is a browser technology designed primarily for scoping variables and CSS in _web components_. The _Virtual DOM_ is a concept implemented by libraries in JavaScript on top of browser APIs.

    The key differences in a table format shown below:

    | Feature       | Shadow DOM                       | Virtual DOM                        |
    | ------------- | -------------------------------- | ---------------------------------- |
    | Purpose       | Encapsulation for Web Components | Efficient UI rendering             |
    | Managed by    | Browser                          | JS frameworks (e.g., React)        |
    | DOM Type      | Part of real DOM (scoped)        | In-memory representation           |
    | Encapsulation | Yes                              | No                                 |
    | Use Case      | Web Components, scoped styling   | UI diffing and minimal DOM updates |

    **[⬆ Back to Top](#table-of-contents)**

19. ### What is React Fiber?

    **React Fiber** is the **new reconciliation engine** in React, introduced in React 16. It’s a complete rewrite of React’s core algorithm(old stack-based algorithm) for rendering and updating the UI. Fiber enhances React’s ability to handle **asynchronous rendering**, **prioritized updates**(assign priority to different types of updates), and **interruption**(ability to pause, abort, or reuse work) of rendering work, enabling smoother and more responsive user interfaces.

    **[⬆ Back to Top](#table-of-contents)**

20. ### What is the main goal of React Fiber?

    The goal of _React Fiber_ is to increase its suitability for areas like animation, layout, and gestures. Its headline feature is **incremental rendering**: the ability to split rendering work into chunks and spread it out over multiple frames.

    Its main goals are:
    - **Incremental Rendering** – Breaks work into chunks for smoother updates.
    - **Interruptible Rendering** – Pauses and resumes rendering to keep the UI responsive.
    - **Prioritization** – Handles high-priority updates (e.g. animations) before low-priority ones.
    - **Concurrency Support** – Enables working on multiple UI versions simultaneously.
    - **Better Error Handling** – Supports component-level error boundaries.
    - **Suspense Support** – Allows waiting for async data before rendering.
    - **Improved DevTools** – Enables better debugging and performance tracking.

    **[⬆ Back to Top](#table-of-contents)**

21. ### What are controlled components?

    A **controlled component** is a React component that **fully manages the form element's state**(e.g, elements like `<input>`, `<textarea>`, or `<select>`)) using React's internal state mechanism. i.e, The component does not manage its own internal state — instead, React acts as the single source of truth for form data.

    The controlled components will be implemented using the below steps,
    1. Initialize the state using `useState` hooks in function components or inside constructor for class components.
    2. Set the value of the form element to the respective state variable.
    3. Create an event handler(`onChange`) to handle the user input changes through `useState`'s updater function or `setState` from class component.
    4. Attach the above event handler to form element's change or click events

    **Note:** React re-renders the component every time the input value changes.

For example, the name input field updates the username using `handleChange` event handler as below,

```javascript
import React, { useState } from "react";

function UserProfile() {
  const [username, setUsername] = useState("");

  const handleChange = (e) => {
    setUsername(e.target.value);
  };

  return (
    <form>
      <label>
        Name:
        <input type="text" value={username} onChange={handleChange} />
      </label>
    </form>
  );
}
```

In these components, DOM does not hold the actual data instead React does.

**Benefits:**

- Easy to implement **validation**, **conditional formatting**, or **live feedback**.
- Full control over form data.
- Easier to test and debug because the data is centralized in the component’s state.

**[⬆ Back to Top](#table-of-contents)**

22. ### What are uncontrolled components?

    The **Uncontrolled components** are form elements (like `<input>`, `<textarea>`, or `<select>`) that **manage their own state internally** via the **DOM**, rather than through React state.
    You can query the DOM using a `ref` to find its current value when you need it. This is a bit more like traditional HTML.

    The uncontrolled components will be implemented using the below steps,
    1. Create a ref using `useRef` react hook in function component or `React.createRef()` in class based component.
    2. Attach this `ref` to the form element.
    3. The form element value can be accessed directly through `ref` in event handlers or `componentDidMount` for class components

    In the below UserProfile component, the `username` input is accessed using ref.

    ```jsx harmony
    import React, { useRef } from "react";

    function UserProfile() {
      const usernameRef = useRef(null);

      const handleSubmit = (event) => {
        event.preventDefault();
        console.log("The submitted username is: " + usernameRef.current.value);
      };

      return (
        <form onSubmit={handleSubmit}>
          <label>
            Username:
            <input type="text" ref={usernameRef} />
          </label>
          <button type="submit">Submit</button>
        </form>
      );
    }
    ```

    **Note:** Here, DOM is in charge of the value. React only accesses the value when needed (via `ref`).

    **Benefits:**
    - **Less boilerplate** — no need for `useState` and `onChange`.
    - Useful for **quick form setups** or when integrating with **non-React code**.
    - Slightly better **performance** in very large forms (fewer re-renders).

    In most cases, it's recommend to use controlled components to implement forms. In a controlled component, form data is handled by a React component. The alternative is uncontrolled components, where form data is handled by the DOM itself.

    <details><summary><b>See Class</b></summary>
    <p>

    ```jsx harmony
    class UserProfile extends React.Component {
      constructor(props) {
        super(props);
        this.handleSubmit = this.handleSubmit.bind(this);
        this.input = React.createRef();
      }

      handleSubmit(event) {
        alert("A name was submitted: " + this.input.current.value);
        event.preventDefault();
      }

      render() {
        return (
          <form onSubmit={this.handleSubmit}>
            <label>
              {"Name:"}
              <input type="text" ref={this.input} />
            </label>
            <input type="submit" value="Submit" />
          </form>
        );
      }
    }
    ```

    </p>
    </details>

**[⬆ Back to Top](#table-of-contents)**

23. ### What is the difference between createElement and cloneElement?

    Both `React.createElement` and `React.cloneElement` are used to work with React elements, but they serve different purposes.

    #### **createElement:**

    Creates a new React element from scratch. JSX elements will be transpiled to `React.createElement()` functions to create React elements which are going to be used for the object representation of UI.
    **Syntax:**

    ```jsx
    React.createElement(type, props, ...children);
    ```

    **Example:**

    ```jsx
    React.createElement("button", { className: "btn" }, "Click Me");
    ```

    #### **cloneElement:**

    The `cloneElement` method is used to clone an existing React element and optionally adds or overrides props.

    **Syntax:**

    ```jsx
    React.cloneElement(element, newProps, ...children);
    ```

    **Example:**

    ```jsx
    const button = <button className="btn">Click Me</button>;
    const cloned = React.cloneElement(button, { className: "btn-primary" });
    // Result: <button className="btn-primary">Click Me</button>
    ```

    **[⬆ Back to Top](#table-of-contents)**

24. ### What is Lifting State Up in React?

    When several components need to share the same changing data then it is recommended to _lift the shared state up_ to their closest common ancestor. That means if two child components share the same data from its parent, then move the state to parent instead of maintaining local state in both of the child components.

    **[⬆ Back to Top](#table-of-contents)**

25. ### What are Higher-Order Components?

    A _higher-order component_ (_HOC_) is a function that takes a component and returns a new enhanced component with additional props, behavior, or data. It’s a design pattern based on React’s compositional nature, allowing you to reuse logic across multiple components without modifying their internals.

    We consider HOCs **pure components** because they don’t mutate or copy behavior from the original component—they simply **wrap it**, enhance it, and pass through the necessary props. The wrapped component remains decoupled and reusable.

    ```javascript
    const EnhancedComponent = higherOrderComponent(WrappedComponent);
    ```

    Let's take an example of a `withAuth` higher-order component (HOC) in React. This HOC will check if a user is authenticated and either render the wrapped component if authenticated or redirect (or show a message) if not.

    **withAuth HOC Example:**

    ```jsx
    import React from "react";
    import { Navigate } from "react-router-dom"; // For redirection (assuming React Router v6)

    const isAuthenticated = () => {
      // e.g., check for a valid token in localStorage or context
      return !!localStorage.getItem("authToken");
    };

    function withAuth(WrappedComponent) {
      return function AuthenticatedComponent(props) {
        if (!isAuthenticated()) {
          // User is NOT authenticated, redirect to login page
          return <Navigate to="/login" replace />;
        }

        // User is authenticated, render the wrapped component
        return <WrappedComponent {...props} />;
      };
    }

    export default withAuth;
    ```

    **Usage**

    ```jsx
    import React from "react";
    import withAuth from "./withAuth";

    function Dashboard() {
      return <h1>Welcome to the Dashboard!</h1>;
    }

    // Wrap Dashboard with withAuth HOC
    export default withAuth(Dashboard);
    ```

    HOC can be used for many use cases:
    1. Code reuse, logic and bootstrap abstraction (e.g., fetching data, permissions, theming).
    2. Render hijacking (e.g., conditional rendering or layout changes).
    3. State abstraction and manipulation(e.g., handling form logic).
    4. Props manipulation(e.g., injecting additional props or filtering them).

    Some of the real-world examples of HOCs in react eco-system:
    1. connect() from react-redux
    2. withRouter() from React Router v5
    3. withTranslation() from react-i18next
    4. withApollo() from Apollo client
    5. withFormik from Formik library
    6. withTheme from styled components

    **[⬆ Back to Top](#table-of-contents)**

26. ### What is children prop?

    The `children` prop is a special prop in React used to pass elements between the opening and closing tags of a component. It is commonly used in layout and wrapper componnents.

    A simple usage of children prop looks as below,

    ```jsx harmony
    function MyDiv({ children }){
        return (
          <div>
            {children}
          </div>;
        );
    }

    export default function Greeting() {
      return (
        <MyDiv>
          <span>{"Hello"}</span>
          <span>{"World"}</span>
        </MyDiv>
      );
    }
    ```

    Here, everything inside `<MyDiv>...</MyDiv>` is passed as children to the custom div component.

    The children can be text, JSX elements, fragments, arrays and functions(for advance use case like render props).

    <details><summary><b>See Class</b></summary>
    <p>

    ```jsx harmony
    const MyDiv = React.createClass({
      render: function () {
        return <div>{this.props.children}</div>;
      },
    });

    ReactDOM.render(
      <MyDiv>
        <span>{"Hello"}</span>
        <span>{"World"}</span>
      </MyDiv>,
      node,
    );
    ```

    </p>
    </details>

    **Note:** There are several methods available in the legacy React API to work with this prop. These include `React.Children.map`, `React.Children.forEach`, `React.Children.count`, `React.Children.only`, `React.Children.toArray`.

    **[⬆ Back to Top](#table-of-contents)**

27. ### How to write comments in React?

    The comments in React/JSX are similar to JavaScript Multiline comments but are wrapped in curly braces.

    **Single-line comments:**

    ```jsx harmony
    <div>
      {/* Single-line comments(In vanilla JavaScript, the single-line comments are represented by double slash(//)) */}
      {`Welcome ${user}, let's play React`}
    </div>
    ```

    **Multi-line comments:**

    ```jsx harmony
    <div>
      {/* Multi-line comments for more than
       one line */}
      {`Welcome ${user}, let's play React`}
    </div>
    ```

    You can use `//` and `/* */` in JS logic, hooks, and functions.

    **[⬆ Back to Top](#table-of-contents)**

28. ### What is reconciliation?

    `Reconciliation` is the process through which React updates the Browser DOM and makes React work faster. React use a `diffing algorithm` so that component updates are predictable and faster. React would first calculate the difference between the `real DOM` and the copy of DOM `(Virtual DOM)` when there's an update of components.
    React stores a copy of Browser DOM which is called `Virtual DOM`. When we make changes or add data, React creates a new Virtual DOM and compares it with the previous one. This comparison is done by `Diffing Algorithm`.
    Now React compares the Virtual DOM with Real DOM. It finds out the changed nodes and updates only the changed nodes in Real DOM leaving the rest nodes as it is. This process is called _Reconciliation_.

    **[⬆ Back to Top](#table-of-contents)**

29. ### Does the lazy function support named exports?

    No, currently `React.lazy` function supports default exports only. If you would like to import modules which are named exports, you can create an intermediate module that reexports it as the default. It also ensures that tree shaking keeps working and don’t pull unused components.
    Let's take a component file which exports multiple named components,

    ```javascript
    // MoreComponents.js
    export const SomeComponent = /* ... */;
    export const UnusedComponent = /* ... */;
    ```

    and reexport `MoreComponents.js` components in an intermediate file `IntermediateComponent.js`

    ```javascript
    // IntermediateComponent.js
    export { SomeComponent as default } from "./MoreComponents.js";
    ```

    Now you can import the module using lazy function as below,

    ```javascript
    import React, { lazy } from "react";
    const SomeComponent = lazy(() => import("./IntermediateComponent.js"));
    ```

    **[⬆ Back to Top](#table-of-contents)**

30. ### Why React uses `className` over `class` attribute?

    React uses **className** instead of **class** because of a JavaScript naming conflict with the class keyword.
    1. `class` is a reserved keyword in JavaScript
       In JavaScript, class is used to define ES6 classes:

       ```js
       class Person {
         constructor(name) {
           this.name = name;
         }
       }
       ```

       If you try to use class as a variable or property name, it will throw a syntax error. Since JSX is just JavaScript with XML-like syntax, using class directly in JSX would break the parser.

    2. JSX Is JavaScript

       When you write JSX like this:

       ```jsx
       <div class="btn">Click</div>
       ```

       It will be compiled to:

       ```jsx
       React.createElement("div", { class: "btn" }, "Click");
       ```

       But `class` is invalid in this object literal context (since it clashes with the JS keyword), hence React instead uses className.

       ```jsx
       <div className="btn">Click</div>
       ```

       which compiles to:

       ```jsx
       React.createElement("div", { className: "btn" }, "Click");
       ```

       React then translates `className` to` class` in the final HTML DOM.

    3. Aligns with DOM APIs
       In vanilla JavaScript, you interact with element classes using:
       ```js
       element.className = "my-class";
       ```
       React follows this convention, staying consistent with the DOM API's property name rather than HTML’s attribute.

    **[⬆ Back to Top](#table-of-contents)**

31. ### What are fragments?

    It's a common pattern or practice in React for a component to return multiple elements. _Fragments_ let you group a list of children without adding extra nodes to the DOM.
    You need to use either `<Fragment>` or a shorter syntax having empty tag (`<></>`).

    Below is the example of how to use fragment inside _Story_ component.

    ```jsx harmony
    function Story({ title, description, date }) {
      return (
        <Fragment>
          <h2>{title}</h2>
          <p>{description}</p>
          <p>{date}</p>
        </Fragment>
      );
    }
    ```

    It is also possible to render list of fragments inside a loop with the mandatory **key** attribute supplied.

    ```jsx harmony
    function StoryBook() {
      return stories.map((story) => (
        <Fragment key={story.id}>
          <h2>{story.title}</h2>
          <p>{story.description}</p>
          <p>{story.date}</p>
        </Fragment>
      ));
    }
    ```

    Usually, you don't need to use `<Fragment>` until there is a need of _key_ attribute. The usage of shorter syntax looks like below.

    ```jsx harmony
    function Story({ title, description, date }) {
      return (
        <>
          <h2>{title}</h2>
          <p>{description}</p>
          <p>{date}</p>
        </>
      );
    }
    ```

    **[⬆ Back to Top](#table-of-contents)**

32. ### Why fragments are better than container divs?

    Below are the list of reasons to prefer fragments over container DOM elements,
    1. Fragments are a bit faster and use less memory by not creating an extra DOM node. This only has a real benefit on very large and deep trees.
    2. Some CSS mechanisms like _Flexbox_ and _CSS Grid_ have a special parent-child relationships, and adding divs in the middle makes it hard to keep the desired layout.
    3. The DOM Inspector is less cluttered.

    **[⬆ Back to Top](#table-of-contents)**

33. ### What are portals in React?

    A Portal is a React feature that enables rendering children into a DOM node that exists outside the parent component's DOM hierarchy, while still preserving the React component hierarchy. Portals help avoid CSS stacking issues—for example, elements with position: fixed may not behave as expected inside a parent with transform. Portals solve this by rendering content (like modals or tooltips) outside such constrained DOM contexts.

    ```javascript
    ReactDOM.createPortal(child, container);
    ```

    - `child`: Any valid React node (e.g., JSX, string, fragment).
    - `container`: A real DOM node (e.g., `document.getElementById('modal-root')`).

    Even though the content renders elsewhere in the DOM, it still behaves like a normal child in React. It has access to context, state, and event handling.

    **Example:- Modal:**

    ```jsx
    function Modal({ children }) {
      return ReactDOM.createPortal(
        <div className="modal">{children}</div>,
        document.body)
      );
    }
    ```

    The above code will render the modal content into the body element in the HTML, not inside the component's usual location.

    **[⬆ Back to Top](#table-of-contents)**

34. ### What are stateless components?

    If the behaviour of a component is independent of its state then it can be a stateless component. You can use either a function or a class for creating stateless components. But unless you need to use a lifecycle hook in your components, you should go for function components. There are a lot of benefits if you decide to use function components here; they are easy to write, understand, and test, a little faster, and you can avoid the `this` keyword altogether.

    **[⬆ Back to Top](#table-of-contents)**

35. ### What are stateful components?

    If the behaviour of a component is dependent on the _state_ of the component then it can be termed as stateful component. These _stateful components_ are either function components with hooks or _class components_.

    Let's take an example of function stateful component which update the state based on click event,

    ```javascript
    import React, {useState} from 'react';

    const App = (props) => {
    const [count, setCount] = useState(0);
    handleIncrement() {
      setCount(count+1);
    }

    return (
      <>
        <button onClick={handleIncrement}>Increment</button>
        <span>Counter: {count}</span>
      </>
      )
    }
    ```

    <details><summary><b>See Class</b></summary>
    <p>
    The equivalent class stateful component with a state that gets initialized in the `constructor`.

    ```jsx harmony
    class App extends Component {
      constructor(props) {
        super(props);
        this.state = { count: 0 };
      }

      handleIncrement() {
        setState({ count: this.state.count + 1 });
      }

      render() {
        <>
          <button onClick={() => this.handleIncrement}>Increment</button>
          <span>Count: {count}</span>
        </>;
      }
    }
    ```

    </p>
    </details>

    **[⬆ Back to Top](#table-of-contents)**

36. ### How to apply validation on props in React?

    When the application is running in _development mode_, React will automatically check all props that we set on components to make sure they have _correct type_. If the type is incorrect, React will generate warning messages in the console. It's disabled in _production mode_ due to performance impact. The mandatory props are defined with `isRequired`.

    The set of predefined prop types:
    1. `PropTypes.number`
    2. `PropTypes.string`
    3. `PropTypes.array`
    4. `PropTypes.object`
    5. `PropTypes.func`
    6. `PropTypes.node`
    7. `PropTypes.element`
    8. `PropTypes.bool`
    9. `PropTypes.symbol`
    10. `PropTypes.any`

    We can define `propTypes` for `User` component as below:

    ```jsx harmony
    import React from "react";
    import PropTypes from "prop-types";

    class User extends React.Component {
      static propTypes = {
        name: PropTypes.string.isRequired,
        age: PropTypes.number.isRequired,
      };

      render() {
        return (
          <>
            <h1>{`Welcome, ${this.props.name}`}</h1>
            <h2>{`Age, ${this.props.age}`}</h2>
          </>
        );
      }
    }
    ```

    **Note:** In React v15.5 _PropTypes_ were moved from `React.PropTypes` to `prop-types` library.

    _The Equivalent Functional Component_

    ```jsx harmony
    import React from "react";
    import PropTypes from "prop-types";

    function User({ name, age }) {
      return (
        <>
          <h1>{`Welcome, ${name}`}</h1>
          <h2>{`Age, ${age}`}</h2>
        </>
      );
    }

    User.propTypes = {
      name: PropTypes.string.isRequired,
      age: PropTypes.number.isRequired,
    };
    ```

    **[⬆ Back to Top](#table-of-contents)**

37. ### What are the advantages of React?

    Below are the list of main advantages of React,
    1. Increases the application's performance with _Virtual DOM_.
    2. JSX makes code easy to read and write.
    3. It renders both on client and server side (_SSR_).
    4. Easy to integrate with frameworks (Angular, Backbone) since it is only a view library.
    5. Easy to write unit and integration tests with tools such as Jest.

    **[⬆ Back to Top](#table-of-contents)**

38. ### What are the limitations of React?

    Apart from the advantages, there are few limitations of React too,
    1. React is just a view library, not a full framework.
    2. There is a learning curve for beginners who are new to web development.
    3. Integrating React into a traditional MVC framework requires some additional configuration.
    4. The code complexity increases with inline templating and JSX.
    5. Too many smaller components leading to over engineering or boilerplate.

    **[⬆ Back to Top](#table-of-contents)**

39. ### What are the recommended ways for static type checking?

    Normally we use _PropTypes library_ (`React.PropTypes` moved to a `prop-types` package since React v15.5) for _type checking_ in the React applications. For large code bases, it is recommended to use _static type checkers_ such as Flow or TypeScript, that perform type checking at compile time and provide auto-completion features.

    **[⬆ Back to Top](#table-of-contents)**

40. ### What is the use of `react-dom` package?

    The `react-dom` package provides _DOM-specific methods_ that can be used at the top level of your app. Most of the components are not required to use this module. Some of the methods of this package are:
    1. `render()`
    2. `hydrate()`
    3. `unmountComponentAtNode()`
    4. `findDOMNode()`
    5. `createPortal()`

    **[⬆ Back to Top](#table-of-contents)**

41. ### What is ReactDOMServer?

    The `ReactDOMServer` object enables you to render components to static markup (typically used on node server). This object is mainly used for _server-side rendering_ (SSR). The following methods can be used in both the server and browser environments:
    1. `renderToString()`
    2. `renderToStaticMarkup()`

    For example, you generally run a Node-based web server like Express, Hapi, or Koa, and you call `renderToString` to render your root component to a string, which you then send as response.

    ```javascript
    // using Express
    import { renderToString } from "react-dom/server";
    import MyPage from "./MyPage";

    app.get("/", (req, res) => {
      res.write("<!DOCTYPE html><html><head><title>My Page</title></head><body>");
      res.write('<div id="content">');
      res.write(renderToString(<MyPage />));
      res.write("</div></body></html>");
      res.end();
    });
    ```

    **[⬆ Back to Top](#table-of-contents)**

42. ### How to use innerHTML in React?

    The `dangerouslySetInnerHTML` attribute is React's replacement for using `innerHTML` in the browser DOM. Just like `innerHTML`, it is risky to use this attribute considering cross-site scripting (XSS) attacks. You just need to pass a `__html` object as key and HTML text as value.

    In this example MyComponent uses `dangerouslySetInnerHTML` attribute for setting HTML markup:

    ```jsx harmony
    function createMarkup() {
      return { __html: "First &middot; Second" };
    }

    function MyComponent() {
      return <div dangerouslySetInnerHTML={createMarkup()} />;
    }
    ```

    **[⬆ Back to Top](#table-of-contents)**

43. ### How to use styles in React?

    The `style` attribute accepts a JavaScript object with camelCased properties rather than a CSS string. This is consistent with the DOM style JavaScript property, is more efficient, and prevents XSS security holes.

    ```jsx harmony
    const divStyle = {
      color: "blue",
      backgroundImage: "url(" + imgUrl + ")",
    };

    function HelloWorldComponent() {
      return <div style={divStyle}>Hello World!</div>;
    }
    ```

    Style keys are camelCased in order to be consistent with accessing the properties on DOM nodes in JavaScript (e.g. `node.style.backgroundImage`).

    **[⬆ Back to Top](#table-of-contents)**

44. ### How events are different in React?

    Handling events in React elements has some syntactic differences:
    1. React event handlers are named using camelCase, rather than lowercase.
    2. With JSX you pass a function as the event handler, rather than a string.

    **[⬆ Back to Top](#table-of-contents)**

45. ### What is the impact of indexes as keys?

    Keys should be stable, predictable, and unique so that React can keep track of elements.

    In the below code snippet each element's key will be based on ordering, rather than tied to the data that is being represented. This limits the optimizations that React can do and creates confusing bugs in the application.

    ```jsx harmony
    {
      todos.map((todo, index) => <Todo {...todo} key={index} />);
    }
    ```

    If you use element data for unique key, assuming `todo.id` is unique to this list and stable, React would be able to reorder elements without needing to reevaluate them as much.

    ```jsx harmony
    {
      todos.map((todo) => <Todo {...todo} key={todo.id} />);
    }
    ```

    **Note:** If you don't specify `key` prop at all, React will use index as a key's value while iterating over an array of data.

    **[⬆ Back to Top](#table-of-contents)**

46. ### How do you conditionally render components?

    In some cases you want to render different components depending on some state. JSX does not render `false` or `undefined`, so you can use conditional _short-circuiting_ to render a given part of your component only if a certain condition is true.

    ```jsx harmony
    const MyComponent = ({ name, address }) => (
      <div>
        <h2>{name}</h2>
        {address && <p>{address}</p>}
      </div>
    );
    ```

    If you need an `if-else` condition then use _ternary operator_.

    ```jsx harmony
    const MyComponent = ({ name, address }) => (
      <div>
        <h2>{name}</h2>
        {address ? <p>{address}</p> : <p>{"Address is not available"}</p>}
      </div>
    );
    ```

    **[⬆ Back to Top](#table-of-contents)**

47. ### Why we need to be careful when spreading props on DOM elements?

    When we _spread props_ we run into the risk of adding unknown HTML attributes, which is a bad practice. Instead we can use prop destructuring with `...rest` operator, so it will add only required props.

    For example,

    ```jsx harmony
    const ComponentA = () => <ComponentB isDisplay={true} className={"componentStyle"} />;

    const ComponentB = ({ isDisplay, ...domProps }) => <div {...domProps}>{"ComponentB"}</div>;
    ```

    **[⬆ Back to Top](#table-of-contents)**

48. ### How do you memoize a component?

    There are memoize libraries available which can be used on function components.

    For example `moize` library can memoize the component in another component.

    ```jsx harmony
    import moize from "moize";
    import Component from "./components/Component"; // this module exports a non-memoized component

    const MemoizedFoo = moize.react(Component);

    const Consumer = () => {
      <div>
        {"I will memoize the following entry:"}
        <MemoizedFoo />
      </div>;
    };
    ```

    **Update:** Since React v16.6.0, we have a `React.memo`. It provides a higher order component which memoizes component unless the props change. To use it, simply wrap the component using React.memo before you use it.

    ```js
    const MemoComponent = React.memo(function MemoComponent(props) {
      /* render using props */
    });
    OR;
    export default React.memo(MyFunctionComponent);
    ```

    **[⬆ Back to Top](#table-of-contents)**

49. ### How you implement Server Side Rendering or SSR?

    React is already equipped to handle rendering on Node servers. A special version of the DOM renderer is available, which follows the same pattern as on the client side.

    ```jsx harmony
    import ReactDOMServer from "react-dom/server";
    import App from "./App";

    ReactDOMServer.renderToString(<App />);
    ```

    This method will output the regular HTML as a string, which can be then placed inside a page body as part of the server response. On the client side, React detects the pre-rendered content and seamlessly picks up where it left off.

    **[⬆ Back to Top](#table-of-contents)**

50. ### How to enable production mode in React?

    You should use Webpack's `DefinePlugin` method to set `NODE_ENV` to `production`, by which it strip out things like propType validation and extra warnings. Apart from this, if you minify the code, for example, Uglify's dead-code elimination to strip out development only code and comments, it will drastically reduce the size of your bundle.

    **[⬆ Back to Top](#table-of-contents)**

51. ### Do Hooks replace render props and higher order components?

    Both render props and higher-order components render only a single child but in most of the cases Hooks are a simpler way to serve this by reducing nesting in your tree.

    **[⬆ Back to Top](#table-of-contents)**

52. ### What is a switching component?

    A _switching component_ is a component that renders one of many components. We need to use object to map prop values to components.

    For example, a switching component to display different pages based on `page` prop:

    ```jsx harmony
    import HomePage from "./HomePage";
    import AboutPage from "./AboutPage";
    import ServicesPage from "./ServicesPage";
    import ContactPage from "./ContactPage";

    const PAGES = {
      home: HomePage,
      about: AboutPage,
      services: ServicesPage,
      contact: ContactPage,
    };

    const Page = (props) => {
      const Handler = PAGES[props.page] || ContactPage;

      return <Handler {...props} />;
    };

    // The keys of the PAGES object can be used in the prop types to catch dev-time errors.
    Page.propTypes = {
      page: PropTypes.oneOf(Object.keys(PAGES)).isRequired,
    };
    ```

    **[⬆ Back to Top](#table-of-contents)**

53. ### What are React Mixins?

    _Mixins_ are a way to totally separate components to have a common functionality. Mixins **should not be used** and can be replaced with _higher-order components_ or _decorators_.

    One of the most commonly used mixins is `PureRenderMixin`. You might be using it in some components to prevent unnecessary re-renders when the props and state are shallowly equal to the previous props and state:

    ```javascript
    const PureRenderMixin = require("react-addons-pure-render-mixin");

    const Button = React.createClass({
      mixins: [PureRenderMixin],
      // ...
    });
    ```

     <!-- TODO: mixins are deprecated -->

    **[⬆ Back to Top](#table-of-contents)**

54. ### What are the Pointer Events supported in React?

    _Pointer Events_ provide a unified way of handling all input events. In the old days we had a mouse and respective event listeners to handle them but nowadays we have many devices which don't correlate to having a mouse, like phones with touch surface or pens. We need to remember that these events will only work in browsers that support the _Pointer Events_ specification.

    The following event types are now available in _React DOM_:
    1. `onPointerDown`
    2. `onPointerMove`
    3. `onPointerUp`
    4. `onPointerCancel`
    5. `onGotPointerCapture`
    6. `onLostPointerCapture`
    7. `onPointerEnter`
    8. `onPointerLeave`
    9. `onPointerOver`
    10. `onPointerOut`

    **[⬆ Back to Top](#table-of-contents)**

55. ### Why should component names start with capital letter?

    If you are rendering your component using JSX, the name of that component has to begin with a capital letter otherwise React will throw an error as an unrecognized tag. This convention is because only HTML elements and SVG tags can begin with a lowercase letter.

    ```jsx harmony
    function SomeComponent {
      // Code goes here
    }
    ```

    You can define function component whose name starts with lowercase letter, but when it's imported it should have a capital letter. Here lowercase is fine:

    ```jsx harmony
    function myComponent {
      render() {
        return <div />;
      }
    }

    export default myComponent;
    ```

    While when imported in another file it should start with capital letter:

    ```jsx harmony
    import MyComponent from "./myComponent";
    ```

    **[⬆ Back to Top](#table-of-contents)**

56. ### Are custom DOM attributes supported in React v16?

    Yes. In the past, React used to ignore unknown DOM attributes. If you wrote JSX with an attribute that React doesn't recognize, React would just skip it.

    For example, let's take a look at the below attribute:

    ```jsx harmony
    <div mycustomattribute={"something"} />
    ```

    Would render an empty div to the DOM with React v15:

    ```html
    <div />
    ```

    In React v16 any unknown attributes will end up in the DOM:

    ```html
    <div mycustomattribute="something" />
    ```

    This is useful for supplying browser-specific non-standard attributes, trying new DOM APIs, and integrating with opinionated third-party libraries.

    **[⬆ Back to Top](#table-of-contents)**

57. ### How to loop inside JSX?

    You can simply use `Array.prototype.map` with ES6 _arrow function_ syntax.

    For example, the `items` array of objects is mapped into an array of components:

    ```jsx harmony
    <tbody>
      {items.map((item) => (
        <SomeComponent key={item.id} name={item.name} />
      ))}
    </tbody>
    ```

    But you can't iterate using `for` loop:

    ```jsx harmony
    <tbody>
      for (let i = 0; i < items.length; i++) {
        <SomeComponent key={items[i].id} name={items[i].name} />
      }
    </tbody>
    ```

    This is because JSX tags are transpiled into _function calls_, and you can't use statements inside expressions. This may change thanks to `do` expressions which are _stage 1 proposal_.

    **[⬆ Back to Top](#table-of-contents)**

58. ### How do you access props in attribute quotes?

    React (or JSX) doesn't support variable interpolation inside an attribute value. The below representation won't work:

    ```jsx harmony
    <img className="image" src="images/{this.props.image}" />
    ```

    But you can put any JS expression inside curly braces as the entire attribute value. So the below expression works:

    ```jsx harmony
    <img className="image" src={"images/" + this.props.image} />
    ```

    Using _template strings_ will also work:

    ```jsx harmony
    <img className="image" src={`images/${this.props.image}`} />
    ```

    **[⬆ Back to Top](#table-of-contents)**

59. ### What is React proptype array with shape?

    If you want to pass an array of objects to a component with a particular shape then use `React.PropTypes.shape()` as an argument to `React.PropTypes.arrayOf()`.

    ```javascript
    ReactComponent.propTypes = {
      arrayWithShape: React.PropTypes.arrayOf(
        React.PropTypes.shape({
          color: React.PropTypes.string.isRequired,
          fontSize: React.PropTypes.number.isRequired,
        }),
      ).isRequired,
    };
    ```

    **[⬆ Back to Top](#table-of-contents)**

60. ### How to conditionally apply class attributes?

    You shouldn't use curly braces inside quotes because it is going to be evaluated as a string.

    ```jsx harmony
    <div className="btn-panel {this.props.visible ? 'show' : 'hidden'}">
    ```

    Instead you need to move curly braces outside (don't forget to include spaces between class names):

    ```jsx harmony
    <div className={'btn-panel ' + (this.props.visible ? 'show' : 'hidden')}>
    ```

    _Template strings_ will also work:

    ```jsx harmony
    <div className={`btn-panel ${this.props.visible ? 'show' : 'hidden'}`}>
    ```

    **[⬆ Back to Top](#table-of-contents)**

61. ### What is the difference between React and ReactDOM?

    The `react` package contains `React.createElement()`, `React.Component`, `React.Children`, and other helpers related to elements and component classes. You can think of these as the isomorphic or universal helpers that you need to build components. The `react-dom` package contains `ReactDOM.render()`, and in `react-dom/server` we have _server-side rendering_ support with `ReactDOMServer.renderToString()` and `ReactDOMServer.renderToStaticMarkup()`.

    **[⬆ Back to Top](#table-of-contents)**

62. ### Why ReactDOM is separated from React?

    The React team worked on extracting all DOM-related features into a separate library called _ReactDOM_. React v0.14 is the first release in which the libraries are split. By looking at some of the packages, `react-native`, `react-art`, `react-canvas`, and `react-three`, it has become clear that the beauty and essence of React has nothing to do with browsers or the DOM.

    To build more environments that React can render to, React team planned to split the main React package into two: `react` and `react-dom`. This paves the way to writing components that can be shared between the web version of React and React Native.

    **[⬆ Back to Top](#table-of-contents)**

63. ### How to use React label element?

    If you try to render a `<label>` element bound to a text input using the standard `for` attribute, then it produces HTML missing that attribute and prints a warning to the console.

    ```jsx harmony
    <label for={'user'}>{'User'}</label>
    <input type={'text'} id={'user'} />
    ```

    Since `for` is a reserved keyword in JavaScript, use `htmlFor` instead.

    ```jsx harmony
    <label htmlFor={'user'}>{'User'}</label>
    <input type={'text'} id={'user'} />
    ```

    **[⬆ Back to Top](#table-of-contents)**

64. ### How to combine multiple inline style objects?

    You can use _spread operator_ in regular React:

    ```jsx harmony
    <button style={{ ...styles.panel.button, ...styles.panel.submitButton }}>{"Submit"}</button>
    ```

    If you're using React Native then you can use the array notation:

    ```jsx harmony
    <button style={[styles.panel.button, styles.panel.submitButton]}>{"Submit"}</button>
    ```

    **[⬆ Back to Top](#table-of-contents)**

65. ### How to re-render the view when the browser is resized?

    You can use the `useState` hook to manage the width and height state variables, and the `useEffect` hook to add and remove the `resize` event listener. The `[]` dependency array passed to useEffect ensures that the effect only runs once (on mount) and not on every re-render.

    ```javascript
    import React, { useState, useEffect } from "react";
    function WindowDimensions() {
      const [dimensions, setDimensions] = useState({
        width: window.innerWidth,
        height: window.innerHeight,
      });

      useEffect(() => {
        function handleResize() {
          setDimensions({
            width: window.innerWidth,
            height: window.innerHeight,
          });
        }
        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
      }, []);

      return (
        <span>
          {dimensions.width} x {dimensions.height}
        </span>
      );
    }
    ```

    <details>
    <summary><h4>Using Class Component</h4></summary>

    You can listen to the `resize` event in `componentDidMount()` and then update the dimensions (`width` and `height`). You should remove the listener in `componentWillUnmount()` method.

    ```javascript
    class WindowDimensions extends React.Component {
      constructor(props) {
        super(props);
        this.updateDimensions = this.updateDimensions.bind(this);
      }

      componentWillMount() {
        this.updateDimensions();
      }

      componentDidMount() {
        window.addEventListener("resize", this.updateDimensions);
      }

      componentWillUnmount() {
        window.removeEventListener("resize", this.updateDimensions);
      }

      updateDimensions() {
        this.setState({
          width: window.innerWidth,
          height: window.innerHeight,
        });
      }

      render() {
        return (
          <span>
            {this.state.width} x {this.state.height}
          </span>
        );
      }
    }
    ```

    </details>

**[⬆ Back to Top](#table-of-contents)**

66. ### How to pretty print JSON with React?

    We can use `<pre>` tag so that the formatting of the `JSON.stringify()` is retained:

    ```jsx harmony
    const data = { name: "John", age: 42 };

    function User {
        return <pre>{JSON.stringify(data, null, 2)}</pre>;
    }

    const container = createRoot(document.getElementById("container"));

    container.render(<User />);
    ```

      <details><summary><b>See Class</b></summary>
      <p>

    ```jsx harmony
    const data = { name: "John", age: 42 };

    class User extends React.Component {
      render() {
        return <pre>{JSON.stringify(data, null, 2)}</pre>;
      }
    }

    React.render(<User />, document.getElementById("container"));
    ```

      </p>
      </details>

**[⬆ Back to Top](#table-of-contents)**

67. ### Why can't you update props in React?

    The React philosophy is that props should be _immutable_(read only) and _top-down_. This means that a parent can send any prop values to a child, but the child can't modify received props.

**[⬆ Back to Top](#table-of-contents)**

68. ### How to focus an input element on page load?

    You need to use `useEffect` hook to set focus on input field during page load time for functional component.

    ```jsx harmony
    import React, { useEffect, useRef } from "react";

    const App = () => {
      const inputElRef = useRef(null);

      useEffect(() => {
        inputElRef.current.focus();
      }, []);

      return (
        <div>
          <input defaultValue={"Won't focus"} />
          <input ref={inputElRef} defaultValue={"Will focus"} />
        </div>
      );
    };

    ReactDOM.render(<App />, document.getElementById("app"));
    ```

      <details><summary><b>See Class</b></summary>
      <p>
      You can do it by creating _ref_ for `input` element and using it in `componentDidMount()`:

    ```jsx harmony
    class App extends React.Component {
      componentDidMount() {
        this.nameInput.focus();
      }

      render() {
        return (
          <div>
            <input defaultValue={"Won't focus"} />
            <input ref={(input) => (this.nameInput = input)} defaultValue={"Will focus"} />
          </div>
        );
      }
    }

    ReactDOM.render(<App />, document.getElementById("app"));
    ```

      </p>
      </details>

**[⬆ Back to Top](#table-of-contents)**

69. ### How can we find the version of React at runtime in the browser?

    You can use `React.version` to get the version.

    ```jsx harmony
    const REACT_VERSION = React.version;

    ReactDOM.render(<div>{`React version: ${REACT_VERSION}`}</div>, document.getElementById("app"));
    ```

**[⬆ Back to Top](#table-of-contents)**

70. ### How to add Google Analytics for React Router?

    Add a listener on the `history` object to record each page view:

    ```javascript
    history.listen(function (location) {
      window.ga("set", "page", location.pathname + location.search);
      window.ga("send", "pageview", location.pathname + location.search);
    });
    ```

**[⬆ Back to Top](#table-of-contents)**

71. ### How do you apply vendor prefixes to inline styles in React?

    React _does not_ apply _vendor prefixes_ automatically. You need to add vendor prefixes manually.

    ```jsx harmony
    <div
      style={{
        transform: "rotate(90deg)",
        WebkitTransform: "rotate(90deg)", // note the capital 'W' here
        msTransform: "rotate(90deg)", // 'ms' is the only lowercase vendor prefix
      }}
    />
    ```

**[⬆ Back to Top](#table-of-contents)**

72. ### How to import and export components using React and ES6?

    You should use default for exporting the components

    ```jsx harmony
    import User from "user";

    export default function MyProfile {
        return <User type="customer">//...</User>;
    }
    ```

    <details><summary><b>See Class</b></summary>
    <p>
     ```jsx harmony
     import React from "react";
     import User from "user";

    export default class MyProfile extends React.Component {
    render() {
    return <User type="customer">//...</User>;
    }
    }

    ```
    </p>
    </details>

    With the export specifier, the MyProfile is going to be the member and exported to this module and the same can be imported without mentioning the name in other components.
    ```

**[⬆ Back to Top](#table-of-contents)**

73. ### What are the exceptions on React component naming?

    The component names should start with an uppercase letter but there are few exceptions to this convention. The lowercase tag names with a dot (property accessors) are still considered as valid component names.
    For example, the below tag can be compiled to a valid component,

    ```jsx harmony
         render() {
              return (
                <obj.component/> // `React.createElement(obj.component)`
              )
        }
    ```

    **[⬆ Back to Top](#table-of-contents)**

74. ### Is it possible to use async/await in plain React?

    Yes, you can use `async/await` in plain React, as long as your JavaScript environment supports ES2017+. Nowadays most modern browsers and build tools support ES2017+ version. If you're using **Create React App**, **Next.js**, **Remix**, or any modern React setup, `async/await` is supported out of the box through **Babel**.

    ### Example Usage

    ```jsx
    import { useEffect, useState } from "react";

    function UserProfile() {
      const [user, setUser] = useState(null);

      useEffect(() => {
        const fetchUser = async () => {
          const response = await fetch("/api/user");
          const data = await response.json();
          setUser(data);
        };

        fetchUser();
      }, []);

      return user ? <div>Hello, {user.name}</div> : <div>Loading...</div>;
    }
    ```

    But If you're not using a bundler like **Webpack or Babel**, you will need _Babel_ and [transform-async-to-generator](https://babeljs.io/docs/en/babel-plugin-transform-async-to-generator) plugin. However, React Native ships with Babel and a set of transforms.

**[⬆ Back to Top](#table-of-contents)**

75. ### What are the common folder structures for React?

    There are two common practices for React project file structure.
    1.  **Grouping by features or routes:**

    One common way to structure projects is locate CSS, JS, and tests together, grouped by feature or route.

    ```
    common/
    ├─ Avatar.js
    ├─ Avatar.css
    ├─ APIUtils.js
    └─ APIUtils.test.js
    feed/
    ├─ index.js
    ├─ Feed.js
    ├─ Feed.css
    ├─ FeedStory.js
    ├─ FeedStory.test.js
    └─ FeedAPI.js
    profile/
    ├─ index.js
    ├─ Profile.js
    ├─ ProfileHeader.js
    ├─ ProfileHeader.css
    └─ ProfileAPI.js
    ```

    2.  **Grouping by file type:**

    Another popular way to structure projects is to group similar files together.

    ```
    api/
    ├─ APIUtils.js
    ├─ APIUtils.test.js
    ├─ ProfileAPI.js
    └─ UserAPI.js
    components/
    ├─ Avatar.js
    ├─ Avatar.css
    ├─ Feed.js
    ├─ Feed.css
    ├─ FeedStory.js
    ├─ FeedStory.test.js
    ├─ Profile.js
    ├─ ProfileHeader.js
    └─ ProfileHeader.css
    ```

**[⬆ Back to Top](#table-of-contents)**

76. ### What are the popular packages for animation?

    _React Transition Group_ and _React Motion_ are popular animation packages in React ecosystem.

**[⬆ Back to Top](#table-of-contents)**

77. ### What is the benefit of styles modules?

    It is recommended to avoid hard coding style values in components. Any values that are likely to be used across different UI components should be extracted into their own modules.

    For example, these styles could be extracted into a separate component:

    ```javascript
    export const colors = {
      white,
      black,
      blue,
    };

    export const space = [0, 8, 16, 32, 64];
    ```

    And then imported individually in other components:

    ```javascript
    import { space, colors } from "./styles";
    ```

**[⬆ Back to Top](#table-of-contents)**

78. ### What are the popular React-specific linters?

    ESLint is a popular JavaScript linter. There are plugins available that analyse specific code styles. One of the most common for React is an npm package called `eslint-plugin-react`. By default, it will check a number of best practices, with rules checking things from keys in iterators to a complete set of prop types.

    Another popular plugin is `eslint-plugin-jsx-a11y`, which will help fix common issues with accessibility. As JSX offers slightly different syntax to regular HTML, issues with `alt` text and `tabindex`, for example, will not be picked up by regular plugins.

**[⬆ Back to Top](#table-of-contents)**

## React Router

**[⬆ Back to Top](#table-of-contents)**

79. ### What is React Router?

    React Router is a powerful routing library built on top of React that helps you add new screens and flows to your application incredibly quickly, all while keeping the URL in sync with what's being displayed on the page.

**[⬆ Back to Top](#table-of-contents)**

80. ### How React Router is different from history library?

    React Router is a wrapper around the `history` library which handles interaction with the browser's `window.history` with its browser and hash histories. It also provides memory history which is useful for environments that don't have global history, such as mobile app development (React Native) and unit testing with Node.

**[⬆ Back to Top](#table-of-contents)**

81. ### What are the `<Router>` components of React Router v6?

    React Router v6 provides below 4 `<Router>` components:
    1.  `<BrowserRouter>`:Uses the HTML5 history API for standard web apps.
    2.  `<HashRouter>`:Uses hash-based routing for static servers.
    3.  `<MemoryRouter>`:Uses in-memory routing for testing and non-browser environments.
    4.  `<StaticRouter>`:Provides static routing for server-side rendering (SSR).

    The above components will create _browser_, _hash_, _memory_ and _static_ history instances. React Router v6 makes the properties and methods of the `history` instance associated with your router available through the context in the `router` object.

**[⬆ Back to Top](#table-of-contents)**

82. ### What is the purpose of `push()` and `replace()` methods of `history`?

    A history instance has two methods for navigation purpose.
    1.  `push()`
    2.  `replace()`

    If you think of the history as an array of visited locations, `push()` will add a new location to the array and `replace()` will replace the current location in the array with the new one.

**[⬆ Back to Top](#table-of-contents)**

83. ### How do you programmatically navigate using React Router v4?

    There are three different ways to achieve programmatic routing/navigation within components.
    1.  **Using the `withRouter()` higher-order function:**

        The `withRouter()` higher-order function will inject the history object as a prop of the component. This object provides `push()` and `replace()` methods to avoid the usage of context.

        ```jsx harmony
        import { withRouter } from "react-router-dom"; // this also works with 'react-router-native'

        const Button = withRouter(({ history }) => (
          <button
            type="button"
            onClick={() => {
              history.push("/new-location");
            }}
          >
            {"Click Me!"}
          </button>
        ));
        ```

    2.  **Using `<Route>` component and render props pattern:**

        The `<Route>` component passes the same props as `withRouter()`, so you will be able to access the history methods through the history prop.

        ```jsx harmony
        import { Route } from "react-router-dom";

        const Button = () => (
          <Route
            render={({ history }) => (
              <button
                type="button"
                onClick={() => {
                  history.push("/new-location");
                }}
              >
                {"Click Me!"}
              </button>
            )}
          />
        );
        ```

    3.  **Using context:**

        This option is not recommended and treated as unstable API.

        ```jsx harmony
        const Button = (props, context) => (
          <button
            type="button"
            onClick={() => {
              context.history.push("/new-location");
            }}
          >
            {"Click Me!"}
          </button>
        );

        Button.contextTypes = {
          history: React.PropTypes.shape({
            push: React.PropTypes.func.isRequired,
          }),
        };
        ```

**[⬆ Back to Top](#table-of-contents)**

84. ### How to get query parameters in React Router v4?

    The ability to parse query strings was taken out of React Router v4 because there have been user requests over the years to support different implementation. So the decision has been given to users to choose the implementation they like. The recommended approach is to use query strings library.

    ```javascript
    const queryString = require("query-string");
    const parsed = queryString.parse(props.location.search);
    ```

    You can also use `URLSearchParams` if you want something native:

    ```javascript
    const params = new URLSearchParams(props.location.search);
    const foo = params.get("name");
    ```

    You should use a _polyfill_ for IE11.

**[⬆ Back to Top](#table-of-contents)**

85. ### Why you get "Router may have only one child element" warning?

    You have to wrap your Route's in a `<Switch>` block because `<Switch>` is unique in that it renders a route exclusively.

    At first you need to add `Switch` to your imports:

    ```javascript
    import { Switch, Router, Route } from "react-router";
    ```

    Then define the routes within `<Switch>` block:

    ```jsx harmony
    <Router>
      <Switch>
        <Route {/* ... */} />
        <Route {/* ... */} />
      </Switch>
    </Router>
    ```

**[⬆ Back to Top](#table-of-contents)**

86. ### How to pass params to `history.push` method in React Router v4?

    While navigating you can pass props to the `history` object:

    ```javascript
    this.props.history.push({
      pathname: "/template",
      search: "?name=sudheer",
      state: { detail: response.data },
    });
    ```

    The `search` property is used to pass query params in `push()` method.

**[⬆ Back to Top](#table-of-contents)**

87. ### How to implement _default_ or _NotFound_ page?

    A `<Switch>` renders the first child `<Route>` that matches. A `<Route>` with no path always matches. So you just need to simply drop path attribute as below

    ```jsx harmony
    <Switch>
      <Route exact path="/" component={Home} />
      <Route path="/user" component={User} />
      <Route component={NotFound} />
    </Switch>
    ```

**[⬆ Back to Top](#table-of-contents)**

88. ### How to get history on React Router v4?

    Below are the list of steps to get history object on React Router v4,
    1.  Create a module that exports a `history` object and import this module across the project.

        For example, create `history.js` file:

        ```javascript
        import { createBrowserHistory } from "history";

        export default createBrowserHistory({
          /* pass a configuration object here if needed */
        });
        ```

    2.  You should use the `<Router>` component instead of built-in routers. Import the above `history.js` inside `index.js` file:

        ```jsx harmony
        import { Router } from "react-router-dom";
        import history from "./history";
        import App from "./App";

        ReactDOM.render(
          <Router history={history}>
            <App />
          </Router>,
          holder,
        );
        ```

    3.  You can also use push method of `history` object similar to built-in history object:

        ```javascript
        // some-other-file.js
        import history from "./history";

        history.push("/go-here");
        ```

**[⬆ Back to Top](#table-of-contents)**

89. ### How to perform automatic redirect after login?

    The `react-router` package provides `<Redirect>` component in React Router. Rendering a `<Redirect>` will navigate to a new location. Like server-side redirects, the new location will override the current location in the history stack.

    ```javascript
    import { Redirect } from "react-router";

    export default function Login {
        if (this.state.isLoggedIn === true) {
          return <Redirect to="/your/redirect/page" />;
        } else {
          return <div>{"Login Please"}</div>;
        }
    }
    ```

      <details><summary><b>See Class</b></summary>
      <p>

    ```jsx
    import React, { Component } from "react";
    import { Redirect } from "react-router";

    export default class LoginComponent extends Component {
      render() {
        if (this.state.isLoggedIn === true) {
          return <Redirect to="/your/redirect/page" />;
        } else {
          return <div>{"Login Please"}</div>;
        }
      }
    }
    ```

       </p>
       </details>

**[⬆ Back to Top](#table-of-contents)**

## React Internationalization

90. ### What is React Intl?

    The _React Intl_ library makes internationalization in React straightforward, with off-the-shelf components and an API that can handle everything from formatting strings, dates, and numbers, to pluralization. React Intl is part of _FormatJS_ which provides bindings to React via its components and API.

**[⬆ Back to Top](#table-of-contents)**

91. ### What are the main features of React Intl?

    Below are the main features of React Intl,
    1.  Display numbers with separators.
    2.  Display dates and times correctly.
    3.  Display dates relative to "now".
    4.  Pluralize labels in strings.
    5.  Support for 150+ languages.
    6.  Runs in the browser and Node.
    7.  Built on standards.

**[⬆ Back to Top](#table-of-contents)**

92. ### What are the two ways of formatting in React Intl?

    The library provides two ways to format strings, numbers, and dates:
    1.  **Using react components:**

        ```jsx harmony
        <FormattedMessage id={"account"} defaultMessage={"The amount is less than minimum balance."} />
        ```

    2.  **Using an API:**

        ```javascript
        const messages = defineMessages({
          accountMessage: {
            id: "account",
            defaultMessage: "The amount is less than minimum balance.",
          },
        });

        formatMessage(messages.accountMessage);
        ```

**[⬆ Back to Top](#table-of-contents)**

93. ### How to use `<FormattedMessage>` as placeholder using React Intl?

    The `<Formatted... />` components from `react-intl` return elements, not plain text, so they can't be used for placeholders, alt text, etc. In that case, you should use lower level API `formatMessage()`. You can inject the `intl` object into your component using `injectIntl()` higher-order component and then format the message using `formatMessage()` available on that object.

    ```jsx harmony
    import React from "react";
    import { injectIntl, intlShape } from "react-intl";

    const MyComponent = ({ intl }) => {
      const placeholder = intl.formatMessage({ id: "messageId" });
      return <input placeholder={placeholder} />;
    };

    MyComponent.propTypes = {
      intl: intlShape.isRequired,
    };

    export default injectIntl(MyComponent);
    ```

**[⬆ Back to Top](#table-of-contents)**

94. ### How to access current locale with React Intl?

    You can get the current locale in any component of your application using `injectIntl()`:

    ```jsx harmony
    import { injectIntl, intlShape } from "react-intl";

    const MyComponent = ({ intl }) => <div>{`The current locale is ${intl.locale}`}</div>;

    MyComponent.propTypes = {
      intl: intlShape.isRequired,
    };

    export default injectIntl(MyComponent);
    ```

**[⬆ Back to Top](#table-of-contents)**

95. ### How to format date using React Intl?

    The `injectIntl()` higher-order component will give you access to the `formatDate()` method via the props in your component. The method is used internally by instances of `FormattedDate` and it returns the string representation of the formatted date.

    ```jsx harmony
    import { injectIntl, intlShape } from "react-intl";

    const stringDate = this.props.intl.formatDate(date, {
      year: "numeric",
      month: "numeric",
      day: "numeric",
    });

    const MyComponent = ({ intl }) => <div>{`The formatted date is ${stringDate}`}</div>;

    MyComponent.propTypes = {
      intl: intlShape.isRequired,
    };

    export default injectIntl(MyComponent);
    ```

    **[⬆ Back to Top](#table-of-contents)**

## React Testing

96. ### What is Shallow Renderer in React testing?

    _Shallow rendering_ is useful for writing unit test cases in React. It lets you render a component _one level deep_ and assert facts about what its render method returns, without worrying about the behavior of child components, which are not instantiated or rendered.

    For example, if you have the following component:

    ```javascript
    function MyComponent() {
      return (
        <div>
          <span className={"heading"}>{"Title"}</span>
          <span className={"description"}>{"Description"}</span>
        </div>
      );
    }
    ```

    Then you can assert as follows:

    ```jsx harmony
    import ShallowRenderer from "react-test-renderer/shallow";

    // in your test
    const renderer = new ShallowRenderer();
    renderer.render(<MyComponent />);

    const result = renderer.getRenderOutput();

    expect(result.type).toBe("div");
    expect(result.props.children).toEqual([<span className={"heading"}>{"Title"}</span>, <span className={"description"}>{"Description"}</span>]);
    ```

**[⬆ Back to Top](#table-of-contents)**

97. ### What is `TestRenderer` package in React?

    This package provides a renderer that can be used to render components to pure JavaScript objects, without depending on the DOM or a native mobile environment. This package makes it easy to grab a snapshot of the platform view hierarchy (similar to a DOM tree) rendered by a ReactDOM or React Native without using a browser or `jsdom`.

    ```jsx harmony
    import TestRenderer from "react-test-renderer";

    const Link = ({ page, children }) => <a href={page}>{children}</a>;

    const testRenderer = TestRenderer.create(<Link page={"https://www.facebook.com/"}>{"Facebook"}</Link>);

    console.log(testRenderer.toJSON());
    // {
    //   type: 'a',
    //   props: { href: 'https://www.facebook.com/' },
    //   children: [ 'Facebook' ]
    // }
    ```

**[⬆ Back to Top](#table-of-contents)**

98. ### What is the purpose of ReactTestUtils package?

    _ReactTestUtils_ are provided in the `with-addons` package and allow you to perform actions against a simulated DOM for the purpose of unit testing.

**[⬆ Back to Top](#table-of-contents)**

99. ### What is Jest?

    _Jest_ is a JavaScript unit testing framework created by Facebook based on Jasmine and provides automated mock creation and a `jsdom` environment. It's often used for testing components.

**[⬆ Back to Top](#table-of-contents)**

100. ### What are the advantages of Jest over Jasmine?

     There are couple of advantages compared to Jasmine:
     - Automatically finds tests to execute in your source code.
     - Automatically mocks dependencies when running your tests.
     - Allows you to test asynchronous code synchronously.
     - Runs your tests with a fake DOM implementation (via `jsdom`) so that your tests can be run on the command line.
     - Runs tests in parallel processes so that they finish sooner.

**[⬆ Back to Top](#table-of-contents)**

101. ### Give a simple example of Jest test case

     Let's write a test for a function that adds two numbers in `sum.js` file:

     ```javascript
     const sum = (a, b) => a + b;

     export default sum;
     ```

     Create a file named `sum.test.js` which contains actual test:

     ```javascript
     import sum from "./sum";

     test("adds 1 + 2 to equal 3", () => {
       expect(sum(1, 2)).toBe(3);
     });
     ```

     And then add the following section to your `package.json`:

     ```json
     {
       "scripts": {
         "test": "jest"
       }
     }
     ```

     Finally, run `yarn test` or `npm test` and Jest will print a result:

     ```console
     $ yarn test
     PASS ./sum.test.js
     ✓ adds 1 + 2 to equal 3 (2ms)
     ```

## React Redux

**[⬆ Back to Top](#table-of-contents)**

102. ### What is flux?

     **Flux** is an **application architecture** (not a framework or library) designed by Facebook to manage **data flow** in React applications. It was created as an alternative to the traditional **MVC (Model-View-Controller)** pattern, and it emphasizes a **unidirectional data flow** to make state changes more predictable and easier to debug.

     Flux complements React by organizing the way data moves through your application, especially in large-scale or complex projects.

     #### Core Concepts of Flux

     Flux operates using **four key components**, each with a specific responsibility:
     - **Actions**
       - Plain JavaScript objects or functions that describe _what happened_ (e.g., user interactions or API responses).
       - Example: `{ type: 'ADD_TODO', payload: 'Buy milk' }`
     - **Dispatcher**
       - A central hub that receives actions and **dispatches** them to the appropriate stores.
       - There is **only one dispatcher** in a Flux application.
     - **Stores**
       - Hold the **application state** and business logic.
       - Respond to actions from the dispatcher and update themselves accordingly.
       - They **emit change events** that views can listen to.
     - **Views (React Components)**
       - Subscribe to stores and **re-render** when the data changes.
       - They can also trigger new actions (e.g., on user input).

     The workflow between dispatcher, stores and views components with distinct inputs and outputs as follows:

     ![flux](images/flux.png)

**[⬆ Back to Top](#table-of-contents)**

103.  ### What is Redux?
      Redux is a predictable state container for JavaScript applications, most commonly used with React. It helps you manage and centralize your application’s state in a single source of truth, enabling easier debugging, testing, and maintenance—especially in large or complex applications. Redux core is tiny library(about 2.5kB gzipped) and has no dependencies.

**[⬆ Back to Top](#table-of-contents)**

104. ### What are the core principles of Redux?

     Redux follows three fundamental principles:
     1. **Single source of truth:** The state of your whole application is stored in an object tree within a single store. The single state tree makes it easier to keep track of changes over time and debug or inspect the application.

     ```jsx
     const store = createStore(reducer);
     ```

     2. **State is read-only:** The only way to change the state is to emit an action, an object describing what happened. This ensures that neither the views nor the network callbacks will ever write directly to the state.

     ```js
     const action = { type: "INCREMENT" };
     store.dispatch(action);
     ```

     3. **Changes are made with pure functions(Reducers):** To specify how the state tree is transformed by actions, you write reducers. Reducers are just pure functions that take the previous state and an action as parameters, and return the next state.

     ```jsx
     function counter(state = 0, action) {
       switch (action.type) {
         case "INCREMENT":
           return state + 1;
         case "DECREMENT":
           return state - 1;
         default:
           return state;
       }
     }
     ```

**[⬆ Back to Top](#table-of-contents)**

105. ### What are the downsides of Redux compared to Flux?

     While Redux offers a powerful and predictable state management solution, it comes with a few trade-offs when compared to Flux. These include:
     1. **Immutability is essential**  
        Redux enforces a strict immutability model for state updates, which differs from Flux’s more relaxed approach. This means you must avoid mutating state directly. Many Redux-related libraries assume immutability, so your team must be disciplined in writing pure update logic. You can use tools like `redux-immutable-state-invariant`, `Immer`, or `Immutable.js` to help enforce this practice, especially during development.
     2. **Careful selection of complementary packages**  
        Redux is more minimal by design and provides extension points such as middleware and store enhancers. This has led to a large ecosystem, but it also means you must thoughtfully choose and configure additional packages for features like undo/redo, persistence, or form handling—something Flux explicitly leaves out but may be simpler to manage in smaller setups.
     3. **Limited static type integration**  
        While Flux has mature support for static type checking with tools like Flow, Redux’s type integration is less seamless. Although TypeScript is commonly used with Redux now, early Flow support was limited, and more boilerplate was required for static type safety. This may affect teams that rely heavily on type systems for large codebases.

**[⬆ Back to Top](#table-of-contents)**

106. ### What is the difference between `mapStateToProps()` and `mapDispatchToProps()`?

     `mapStateToProps()` is a utility which helps your component get updated state (which is updated by some other components):

     ```javascript
     const mapStateToProps = (state) => {
       return {
         todos: getVisibleTodos(state.todos, state.visibilityFilter),
       };
     };
     ```

     `mapDispatchToProps()` is a utility which will help your component to fire an action event (dispatching action which may cause change of application state):

     ```javascript
     const mapDispatchToProps = (dispatch) => {
       return {
         onTodoClick: (id) => {
           dispatch(toggleTodo(id));
         },
       };
     };
     ```

     It is recommended to always use the “object shorthand” form for the `mapDispatchToProps`.

     Redux wraps it in another function that looks like (…args) => dispatch(onTodoClick(…args)), and pass that wrapper function as a prop to your component.

     ```javascript
     const mapDispatchToProps = {
       onTodoClick,
     };
     ```

**[⬆ Back to Top](#table-of-contents)**

107. ### Can I dispatch an action in reducer?

     Dispatching an action within a reducer is an **anti-pattern**. Your reducer should be _without side effects_, simply digesting the action payload and returning a new state object. Adding listeners and dispatching actions within the reducer can lead to chained actions and other side effects.

**[⬆ Back to Top](#table-of-contents)**

108. ### How to access Redux store outside a component?

     You just need to export the store from the module where it created with `createStore()`. Also, it shouldn't pollute the global window object.

     ```javascript
     store = createStore(myReducer);

     export default store;
     ```

**[⬆ Back to Top](#table-of-contents)**

109. ### What are the drawbacks of MVW pattern?
     1. DOM manipulation is very expensive which causes applications to behave slow and inefficient.
     2. Due to circular dependencies, a complicated model was created around models and views.
     3. Lot of data changes happens for collaborative applications(like Google Docs).
     4. No way to do undo (travel back in time) easily without adding so much extra code.

**[⬆ Back to Top](#table-of-contents)**

110. ### Are there any similarities between Redux and RxJS?

     These libraries are very different for very different purposes, but there are some vague similarities.

     Redux is a tool for managing state throughout the application. It is usually used as an architecture for UIs. Think of it as an alternative to (half of) Angular. RxJS is a reactive programming library. It is usually used as a tool to accomplish asynchronous tasks in JavaScript. Think of it as an alternative to Promises. Redux uses the Reactive paradigm because the Store is reactive. The Store observes actions from a distance, and changes itself. RxJS also uses the Reactive paradigm, but instead of being an architecture, it gives you basic building blocks, Observables, to accomplish this pattern.

**[⬆ Back to Top](#table-of-contents)**

111. ### How to reset state in Redux?

     You need to write a _root reducer_ in your application which delegate handling the action to the reducer generated by `combineReducers()`.

     For example, let us take `rootReducer()` to return the initial state after `USER_LOGOUT` action. As we know, reducers are supposed to return the initial state when they are called with `undefined` as the first argument, no matter the action.

     ```javascript
     const appReducer = combineReducers({
       /* your app's top-level reducers */
     });

     const rootReducer = (state, action) => {
       if (action.type === "USER_LOGOUT") {
         state = undefined;
       }

       return appReducer(state, action);
     };
     ```

     In case of using `redux-persist`, you may also need to clean your storage. `redux-persist` keeps a copy of your state in a storage engine. First, you need to import the appropriate storage engine and then, to parse the state before setting it to undefined and clean each storage state key.

     ```javascript
     const appReducer = combineReducers({
       /* your app's top-level reducers */
     });

     const rootReducer = (state, action) => {
       if (action.type === "USER_LOGOUT") {
         Object.keys(state).forEach((key) => {
           storage.removeItem(`persist:${key}`);
         });

         state = undefined;
       }

       return appReducer(state, action);
     };
     ```

**[⬆ Back to Top](#table-of-contents)**

112. ### What is the difference between React context and React Redux?

     You can use **Context** in your application directly and is going to be great for passing down data to deeply nested components which what it was designed for.

     Whereas **Redux** is much more powerful and provides a large number of features that the Context API doesn't provide. Also, React Redux uses context internally but it doesn't expose this fact in the public API.

**[⬆ Back to Top](#table-of-contents)**

113. ### Why are Redux state functions called reducers?

     Reducers always return the accumulation of the state (based on all previous and current actions). Therefore, they act as a reducer of state. Each time a Redux reducer is called, the state and action are passed as parameters. This state is then reduced (or accumulated) based on the action, and then the next state is returned. You could _reduce_ a collection of actions and an initial state (of the store) on which to perform these actions to get the resulting final state.

**[⬆ Back to Top](#table-of-contents)**

114. ### How to make AJAX request in Redux?

     You can use `redux-thunk` middleware which allows you to define async actions.

     Let's take an example of fetching specific account as an AJAX call using _fetch API_:

     ```javascript
     export function fetchAccount(id) {
       return (dispatch) => {
         dispatch(setLoadingAccountState()); // Show a loading spinner
         fetch(`/account/${id}`, (response) => {
           dispatch(doneFetchingAccount()); // Hide loading spinner
           if (response.status === 200) {
             dispatch(setAccount(response.json)); // Use a normal function to set the received state
           } else {
             dispatch(someError);
           }
         });
       };
     }

     function setAccount(data) {
       return { type: "SET_Account", data: data };
     }
     ```

**[⬆ Back to Top](#table-of-contents)**

115. ### Should I keep all component's state in Redux store?

     Keep your data in the Redux store, and the UI related state internally in the component.

**[⬆ Back to Top](#table-of-contents)**

116. ### What is the proper way to access Redux store?

     The best way to access your store in a component is to use the `connect()` function, that creates a new component that wraps around your existing one. This pattern is called _Higher-Order Components_, and is generally the preferred way of extending a component's functionality in React. This allows you to map state and action creators to your component, and have them passed in automatically as your store updates.

     Let's take an example of `<FilterLink>` component using connect:

     ```javascript
     import { connect } from "react-redux";
     import { setVisibilityFilter } from "../actions";
     import Link from "../components/Link";

     const mapStateToProps = (state, ownProps) => ({
       active: ownProps.filter === state.visibilityFilter,
     });

     const mapDispatchToProps = (dispatch, ownProps) => ({
       onClick: () => dispatch(setVisibilityFilter(ownProps.filter)),
     });

     const FilterLink = connect(mapStateToProps, mapDispatchToProps)(Link);

     export default FilterLink;
     ```

     Due to it having quite a few performance optimizations and generally being less likely to cause bugs, the Redux developers almost always recommend using `connect()` over accessing the store directly (using context API).

     ```javascript
     function MyComponent {
       someMethod() {
         doSomethingWith(this.context.store);
       }
     }
     ```

**[⬆ Back to Top](#table-of-contents)**

117. ### What is the difference between component and container in React Redux?

     **Component** is a class or function component that describes the presentational part of your application.

     **Container** is an informal term for a component that is connected to a Redux store. Containers _subscribe_ to Redux state updates and _dispatch_ actions, and they usually don't render DOM elements; they delegate rendering to presentational child components.

**[⬆ Back to Top](#table-of-contents)**

118. ### What is the purpose of the constants in Redux?

     Constants allows you to easily find all usages of that specific functionality across the project when you use an IDE. It also prevents you from introducing silly bugs caused by typos – in which case, you will get a `ReferenceError` immediately.

     Normally we will save them in a single file (`constants.js` or `actionTypes.js`).

     ```javascript
     export const ADD_TODO = "ADD_TODO";
     export const DELETE_TODO = "DELETE_TODO";
     export const EDIT_TODO = "EDIT_TODO";
     export const COMPLETE_TODO = "COMPLETE_TODO";
     export const COMPLETE_ALL = "COMPLETE_ALL";
     export const CLEAR_COMPLETED = "CLEAR_COMPLETED";
     ```

     In Redux, you use them in two places:
     1. **During action creation:**

        Let's take `actions.js`:

        ```javascript
        import { ADD_TODO } from "./actionTypes";

        export function addTodo(text) {
          return { type: ADD_TODO, text };
        }
        ```

     2. **In reducers:**

        Let's create `reducer.js`:

        ```javascript
        import { ADD_TODO } from "./actionTypes";

        export default (state = [], action) => {
          switch (action.type) {
            case ADD_TODO:
              return [
                ...state,
                {
                  text: action.text,
                  completed: false,
                },
              ];
            default:
              return state;
          }
        };
        ```

**[⬆ Back to Top](#table-of-contents)**

119. ### What are the different ways to write `mapDispatchToProps()`?

     There are a few ways of binding _action creators_ to `dispatch()` in `mapDispatchToProps()`.

     Below are the possible options:

     ```javascript
     const mapDispatchToProps = (dispatch) => ({
       action: () => dispatch(action()),
     });
     ```

     ```javascript
     const mapDispatchToProps = (dispatch) => ({
       action: bindActionCreators(action, dispatch),
     });
     ```

     ```javascript
     const mapDispatchToProps = { action };
     ```

     The third option is just a shorthand for the first one.

**[⬆ Back to Top](#table-of-contents)**

120. ### What is the use of the `ownProps` parameter in `mapStateToProps()` and `mapDispatchToProps()`?

     If the `ownProps` parameter is specified, React Redux will pass the props that were passed to the component into your _connect_ functions. So, if you use a connected component:

     ```jsx harmony
     import ConnectedComponent from "./containers/ConnectedComponent";

     <ConnectedComponent user={"john"} />;
     ```

     The `ownProps` inside your `mapStateToProps()` and `mapDispatchToProps()` functions will be an object:

     ```javascript
     {
       user: "john";
     }
     ```

     You can use this object to decide what to return from those functions.

**[⬆ Back to Top](#table-of-contents)**

121. ### How to structure Redux top level directories?

     Most of the applications has several top-level directories as below:
     1. **Components**: Used for _dumb_ components unaware of Redux.
     2. **Containers**: Used for _smart_ components connected to Redux.
     3. **Actions**: Used for all action creators, where file names correspond to part of the app.
     4. **Reducers**: Used for all reducers, where files name correspond to state key.
     5. **Store**: Used for store initialization.

     This structure works well for small and medium size apps.

**[⬆ Back to Top](#table-of-contents)**

122. ### What is redux-saga?

     `redux-saga` is a library that aims to make side effects (asynchronous things like data fetching and impure things like accessing the browser cache) in React/Redux applications easier and better.

     It is available in NPM:

     ```console
     $ npm install --save redux-saga
     ```

**[⬆ Back to Top](#table-of-contents)**

123. ### What is the mental model of redux-saga?

     _Saga_ is like a separate thread in your application, that's solely responsible for side effects. `redux-saga` is a redux _middleware_, which means this thread can be started, paused and cancelled from the main application with normal Redux actions, it has access to the full Redux application state and it can dispatch Redux actions as well.

**[⬆ Back to Top](#table-of-contents)**

124. ### What are the differences between `call()` and `put()` in redux-saga?

     Both `call()` and `put()` are effect creator functions. `call()` function is used to create effect description, which instructs middleware to call the promise. `put()` function creates an effect, which instructs middleware to dispatch an action to the store.

     Let's take example of how these effects work for fetching particular user data.

     ```javascript
     function* fetchUserSaga(action) {
       // `call` function accepts rest arguments, which will be passed to `api.fetchUser` function.
       // Instructing middleware to call promise, it resolved value will be assigned to `userData` variable
       const userData = yield call(api.fetchUser, action.userId);

       // Instructing middleware to dispatch corresponding action.
       yield put({
         type: "FETCH_USER_SUCCESS",
         userData,
       });
     }
     ```

**[⬆ Back to Top](#table-of-contents)**

125. ### What is Redux Thunk?

     _Redux Thunk_ middleware allows you to write action creators that return a function instead of an action. The thunk can be used to delay the dispatch of an action, or to dispatch only if a certain condition is met. The inner function receives the store methods `dispatch()` and `getState()` as parameters.

**[⬆ Back to Top](#table-of-contents)**

126. ### What are the differences between `redux-saga` and `redux-thunk`?

     Both _Redux Thunk_ and _Redux Saga_ take care of dealing with side effects. In most of the scenarios, Thunk uses _Promises_ to deal with them, whereas Saga uses _Generators_. Thunk is simple to use and Promises are familiar to many developers, Sagas/Generators are more powerful but you will need to learn them. But both middleware can coexist, so you can start with Thunks and introduce Sagas when/if you need them.

**[⬆ Back to Top](#table-of-contents)**

127. ### What is Redux DevTools?

     _Redux DevTools_ is a live-editing time travel environment for Redux with hot reloading, action replay, and customizable UI. If you don't want to bother with installing Redux DevTools and integrating it into your project, consider using Redux DevTools Extension for Chrome and Firefox.

**[⬆ Back to Top](#table-of-contents)**

128. ### What are the features of Redux DevTools?

     Some of the main features of Redux DevTools are below,
     1. Lets you inspect every state and action payload.
     2. Lets you go back in time by _cancelling_ actions.
     3. If you change the reducer code, each _staged_ action will be re-evaluated.
     4. If the reducers throw, you will see during which action this happened, and what the error was.
     5. With `persistState()` store enhancer, you can persist debug sessions across page reloads.

**[⬆ Back to Top](#table-of-contents)**

129. ### What are Redux selectors and why use them?

     _Selectors_ are functions that take Redux state as an argument and return some data to pass to the component.

     For example, to get user details from the state:

     ```javascript
     const getUserData = (state) => state.user.data;
     ```

     These selectors have two main benefits,
     1. The selector can compute derived data, allowing Redux to store the minimal possible state
     2. The selector is not recomputed unless one of its arguments changes

**[⬆ Back to Top](#table-of-contents)**

130. ### What is Redux Form?

     _Redux Form_ works with React and Redux to enable a form in React to use Redux to store all of its state. Redux Form can be used with raw HTML5 inputs, but it also works very well with common UI frameworks like Material UI, React Widgets and React Bootstrap.

**[⬆ Back to Top](#table-of-contents)**

131. ### What are the main features of Redux Form?

     Some of the main features of Redux Form are:
     1. Field values persistence via Redux store.
     2. Validation (sync/async) and submission.
     3. Formatting, parsing and normalization of field values.

**[⬆ Back to Top](#table-of-contents)**

132. ### How to add multiple middlewares to Redux?

     You can use `applyMiddleware()`.

     For example, you can add `redux-thunk` and `logger` passing them as arguments to `applyMiddleware()`:

     ```javascript
     import { createStore, applyMiddleware } from "redux";
     const createStoreWithMiddleware = applyMiddleware(ReduxThunk, logger)(createStore);
     ```

**[⬆ Back to Top](#table-of-contents)**

133. ### How to set initial state in Redux?

     You need to pass initial state as second argument to createStore:

     ```javascript
     const rootReducer = combineReducers({
       todos: todos,
       visibilityFilter: visibilityFilter,
     });

     const initialState = {
       todos: [{ id: 123, name: "example", completed: false }],
     };

     const store = createStore(rootReducer, initialState);
     ```

**[⬆ Back to Top](#table-of-contents)**

134. ### How Relay is different from Redux?

     Relay is similar to Redux in that they both use a single store. The main difference is that relay only manages state originated from the server, and all access to the state is used via _GraphQL_ queries (for reading data) and mutations (for changing data). Relay caches the data for you and optimizes data fetching for you, by fetching only changed data and nothing more.

135. ### What is an action in Redux?

     _Actions_ are plain JavaScript objects or payloads of information that send data from your application to your store. They are the only source of information for the store. Actions must have a type property that indicates the type of action being performed.

     For example, let's take an action which represents adding a new todo item:

     ```
     {
       type: ADD_TODO,
       text: 'Add todo item'
     }
     ```

**[⬆ Back to Top](#table-of-contents)**

## React Native

**[⬆ Back to Top](#table-of-contents)**

136. ### What is the difference between React Native and React?

     **React** is a JavaScript library, supporting both front end web and being run on the server, for building user interfaces and web applications.

     **React Native** is a mobile framework that compiles to native app components, allowing you to build native mobile applications (iOS, Android, and Windows) in JavaScript that allows you to use React to build your components, and implements React under the hood.

**[⬆ Back to Top](#table-of-contents)**

137. ### How to test React Native apps?

     React Native can be tested only in mobile simulators like iOS and Android. You can run the app in your mobile using expo app (https://expo.io) Where it syncs using QR code, your mobile and computer should be in same wireless network.

**[⬆ Back to Top](#table-of-contents)**

138. ### How to do logging in React Native?

     You can use `console.log`, `console.warn`, etc. As of React Native v0.29 you can simply run the following to see logs in the console:

     ```
     $ react-native log-ios
     $ react-native log-android
     ```

**[⬆ Back to Top](#table-of-contents)**

139. ### How to debug your React Native?

     Follow the below steps to debug React Native app:
     1. Run your application in the iOS simulator.
     2. Press `Command + D` and a webpage should open up at `http://localhost:8081/debugger-ui`.
     3. Enable _Pause On Caught Exceptions_ for a better debugging experience.
     4. Press `Command + Option + I` to open the Chrome Developer tools, or open it via `View` -> `Developer` -> `Developer Tools`.
     5. You should now be able to debug as you normally would.

## React supported libraries & Integration

**[⬆ Back to Top](#table-of-contents)**

140. ### What is reselect and how it works?

     _Reselect_ is a **selector library** (for Redux) which uses _memoization_ concept. It was originally written to compute derived data from Redux-like applications state, but it can't be tied to any architecture or library.

     Reselect keeps a copy of the last inputs/outputs of the last call, and recomputes the result only if one of the inputs changes. If the same inputs are provided twice in a row, Reselect returns the cached output. It's memoization and cache are fully customizable.

**[⬆ Back to Top](#table-of-contents)**

141. ### What is Flow?

     _Flow_ is a _static type checker_ designed to find type errors in JavaScript. Flow types can express much more fine-grained distinctions than traditional type systems. For example, Flow helps you catch errors involving `null`, unlike most type systems.

**[⬆ Back to Top](#table-of-contents)**

142. ### What is the difference between Flow and PropTypes?

     Flow is a _static analysis tool_ (static checker) which uses a superset of the language, allowing you to add type annotations to all of your code and catch an entire class of bugs at compile time.

     PropTypes is a _basic type checker_ (runtime checker) which has been patched onto React. It can't check anything other than the types of the props being passed to a given component. If you want more flexible typechecking for your entire project Flow/TypeScript are appropriate choices.

**[⬆ Back to Top](#table-of-contents)**

143. ### How to use Font Awesome icons in React?

     The below steps followed to include Font Awesome in React:
     1. Install `font-awesome`:

        ```console
        $ npm install --save font-awesome
        ```

     2. Import `font-awesome` in your `index.js` file:

        ```javascript
        import "font-awesome/css/font-awesome.min.css";
        ```

     3. Add Font Awesome classes in `className`:

        ```javascript
        function MyComponent {
          return <div><i className={'fa fa-spinner'} /></div>
        }
        ```

**[⬆ Back to Top](#table-of-contents)**

144. ### What is React Dev Tools?

     _React Developer Tools_ let you inspect the component hierarchy, including component props and state. It exists both as a browser extension (for Chrome and Firefox), and as a standalone app (works with other environments including Safari, IE, and React Native).

     The official extensions available for different browsers or environments.
     1. **Chrome extension**
     2. **Firefox extension**
     3. **Standalone app** (Safari, React Native, etc)

**[⬆ Back to Top](#table-of-contents)**

145. ### Why is DevTools not loading in Chrome for local files?

     If you opened a local HTML file in your browser (`file://...`) then you must first open _Chrome Extensions_ and check `Allow access to file URLs`.

**[⬆ Back to Top](#table-of-contents)**

146. ### How to use Polymer in React?

     You need to follow below steps to use Polymer in React,
     1. Create a Polymer element:

        ```jsx harmony
        <link rel="import" href="../../bower_components/polymer/polymer.html" />;
        Polymer({
          is: "calendar-element",
          ready: function () {
            this.textContent = "I am a calendar";
          },
        });
        ```

     2. Create the Polymer component HTML tag by importing it in a HTML document, e.g. import it in the `index.html` of your React application:

        ```html
        <link rel="import" href="./src/polymer-components/calendar-element.html" />
        ```

     3. Use that element in the JSX file:

        ```javascript
        export default function MyComponent {
          return <calendar-element />;
        }
        ```

**[⬆ Back to Top](#table-of-contents)**

147. ### What are the advantages of React over Vue.js?

     React has the following advantages over Vue.js:
     1. Gives more flexibility in large apps developing.
     2. Easier to test.
     3. Suitable for mobile apps creating.
     4. More information and solutions available.

**Note:** The above list of advantages are purely opinionated and it vary based on the professional experience. But they are helpful as base parameters.

**[⬆ Back to Top](#table-of-contents)**

148. ### What is the difference between React and Angular?

     Let's see the difference between React and Angular in a table format.

     | React                                                                                       | Angular                                                                                                                            |
     | ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
     | React is a library and has only the View layer                                              | Angular is a framework and has complete MVC functionality                                                                          |
     | React handles rendering on the server side                                                  | AngularJS renders only on the client side but Angular 2 and above renders on the server side                                       |
     | React uses JSX that looks like HTML in JS which can be confusing                            | Angular follows the template approach for HTML, which makes code shorter and easy to understand                                    |
     | React Native, which is a React type to build mobile applications are faster and more stable | Ionic, Angular's mobile native app is relatively less stable and slower                                                            |
     | In React, data flows only in one way and hence debugging is easy                            | In Angular, data flows both way i.e it has two-way data binding between children and parent and hence debugging is often difficult |

**Note:** The above list of differences are purely opinionated and it vary based on the professional experience. But they are helpful as base parameters.

**[⬆ Back to Top](#table-of-contents)**

149. ### Why React tab is not showing up in DevTools?

     When the page loads, _React DevTools_ sets a global named `__REACT_DEVTOOLS_GLOBAL_HOOK__`, then React communicates with that hook during initialization. If the website is not using React or if React fails to communicate with DevTools then it won't show up the tab.

**[⬆ Back to Top](#table-of-contents)**

150. ### What are Styled Components?

     `styled-components` is a JavaScript library for styling React applications. It removes the mapping between styles and components, and lets you write actual CSS augmented with JavaScript.

**[⬆ Back to Top](#table-of-contents)**

151. ### Give an example of Styled Components?

     Lets create `<Title>` and `<Wrapper>` components with specific styles for each.

     ```javascript
     import React from "react";
     import styled from "styled-components";

     // Create a <Title> component that renders an <h1> which is centered, red and sized at 1.5em
     const Title = styled.h1`
       font-size: 1.5em;
       text-align: center;
       color: palevioletred;
     `;

     // Create a <Wrapper> component that renders a <section> with some padding and a papayawhip background
     const Wrapper = styled.section`
       padding: 4em;
       background: papayawhip;
     `;
     ```

     These two variables, `Title` and `Wrapper`, are now components that you can render just like any other react component.

     ```jsx harmony
     <Wrapper>
       <Title>{"Lets start first styled component!"}</Title>
     </Wrapper>
     ```

**[⬆ Back to Top](#table-of-contents)**

152. ### What is Relay?

     Relay is a JavaScript framework for providing a data layer and client-server communication to web applications using the React view layer.

**[⬆ Back to Top](#table-of-contents)**

## Miscellaneous

153. ### What are the main features of Reselect library?

     Let's see the main features of Reselect library,
     1. Selectors can compute derived data, allowing Redux to store the minimal possible state.
     2. Selectors are efficient. A selector is not recomputed unless one of its arguments changes.
     3. Selectors are composable. They can be used as input to other selectors.

154. #### Give an example of Reselect usage?

     Let's take calculations and different amounts of a shipment order with the simplified usage of Reselect:

     ```javascript
     import { createSelector } from "reselect";

     const shopItemsSelector = (state) => state.shop.items;
     const taxPercentSelector = (state) => state.shop.taxPercent;

     const subtotalSelector = createSelector(shopItemsSelector, (items) => items.reduce((acc, item) => acc + item.value, 0));

     const taxSelector = createSelector(subtotalSelector, taxPercentSelector, (subtotal, taxPercent) => subtotal * (taxPercent / 100));

     export const totalSelector = createSelector(subtotalSelector, taxSelector, (subtotal, tax) => ({ total: subtotal + tax }));

     let exampleState = {
       shop: {
         taxPercent: 8,
         items: [
           { name: "apple", value: 1.2 },
           { name: "orange", value: 0.95 },
         ],
       },
     };

     console.log(subtotalSelector(exampleState)); // 2.15
     console.log(taxSelector(exampleState)); // 0.172
     console.log(totalSelector(exampleState)); // { total: 2.322 }
     ```

**[⬆ Back to Top](#table-of-contents)**

155. ### Can Redux only be used with React?

     Redux can be used as a data store for any UI layer. The most common usage is with React and React Native, but there are bindings available for Angular, Angular 2, Vue, Mithril, and more. Redux simply provides a subscription mechanism which can be used by any other code.

**[⬆ Back to Top](#table-of-contents)**

156. ### Do you need to have a particular build tool to use Redux?

     Redux is originally written in ES6 and transpiled for production into ES5 with Webpack and Babel. You should be able to use it regardless of your JavaScript build process. Redux also offers a UMD build that can be used directly without any build process at all.

**[⬆ Back to Top](#table-of-contents)**

157. ### How Redux Form `initialValues` get updated from state?

     You need to add `enableReinitialize : true` setting.

     ```javascript
     const InitializeFromStateForm = reduxForm({
       form: "initializeFromState",
       enableReinitialize: true,
     })(UserEdit);
     ```

     If your `initialValues` prop gets updated, your form will update too.

**[⬆ Back to Top](#table-of-contents)**

158. ### How React PropTypes allow different types for one prop?

     You can use `oneOfType()` method of `PropTypes`.

     For example, the height property can be defined with either `string` or `number` type as below:

     ```javascript
     Component.propTypes = {
       size: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
     };
     ```

**[⬆ Back to Top](#table-of-contents)**

159. ### Can I import an SVG file as react component?

     You can import SVG directly as component instead of loading it as a file. This feature is available with `react-scripts@2.0.0` and higher.

     ```jsx harmony
     import { ReactComponent as Logo } from "./logo.svg";

     const App = () => (
       <div>
         {/* Logo is an actual react component */}
         <Logo />
       </div>
     );
     ```

     **Note**: Don't forget about the curly braces in the import.

**[⬆ Back to Top](#table-of-contents)**

160. ### What is render hijacking in react?

     The concept of render hijacking is the ability to control what a component will output from another component. It means that you decorate your component by wrapping it into a Higher-Order component. By wrapping, you can inject additional props or make other changes, which can cause changing logic of rendering. It does not actually enable hijacking, but by using HOC you make your component behave differently.

**[⬆ Back to Top](#table-of-contents)**

161. ### How to pass numbers to React component?

     We can pass `numbers` as `props` to React component using curly braces `{}` where as `strings` in double quotes `""` or single quotes `''`

     ```jsx
     import React from "react";

     const ChildComponent = ({ name, age }) => {
       return (
         <>
           My Name is {name} and Age is {age}
         </>
       );
     };

     const ParentComponent = () => {
       return (
         <>
           <ChildComponent name="Chetan" age={30} />
         </>
       );
     };

     export default ParentComponent;
     ```

**[⬆ Back to Top](#table-of-contents)**

162. ### Do I need to keep all my state into Redux? Should I ever use react internal state?

     It is up to the developer's decision, i.e., it is developer's job to determine what kinds of state make up your application, and where each piece of state should live. Some users prefer to keep every single piece of data in Redux, to maintain a fully serializable and controlled version of their application at all times. Others prefer to keep non-critical or UI state, such as “is this dropdown currently open”, inside a component's internal state.

     Below are the rules of thumb to determine what kind of data should be put into Redux
     1. Do other parts of the application care about this data?
     2. Do you need to be able to create further derived data based on this original data?
     3. Is the same data being used to drive multiple components?
     4. Is there value to you in being able to restore this state to a given point in time (ie, time travel debugging)?
     5. Do you want to cache the data (i.e, use what's in state if it's already there instead of re-requesting it)?

**[⬆ Back to Top](#table-of-contents)**

163. ### What is the purpose of registerServiceWorker in React?

     React creates a service worker for you without any configuration by default. The service worker is a web API that helps you cache your assets and other files so that when the user is offline or on a slow network, he/she can still see results on the screen, as such, it helps you build a better user experience, that's what you should know about service worker for now. It's all about adding offline capabilities to your site.

     ```jsx
     import React from "react";
     import ReactDOM from "react-dom";
     import App from "./App";
     import registerServiceWorker from "./registerServiceWorker";

     ReactDOM.render(<App />, document.getElementById("root"));
     registerServiceWorker();
     ```

**[⬆ Back to Top](#table-of-contents)**

164. ### What is React memo function?

     Class components can be restricted from re-rendering when their input props are the same using **PureComponent or shouldComponentUpdate**. Now you can do the same with function components by wrapping them in **React.memo**.

     ```jsx
     const MyComponent = React.memo(function MyComponent(props) {
       /* only rerenders if props change */
     });
     ```

**[⬆ Back to Top](#table-of-contents)**

165. ### What is React lazy function?

     The `React.lazy` function lets you render a dynamic import as a regular component. It will automatically load the bundle containing the `OtherComponent` when the component gets rendered. This must return a Promise which resolves to a module with a default export containing a React component.

     ```jsx
     const OtherComponent = React.lazy(() => import("./OtherComponent"));

     function MyComponent() {
       return (
         <div>
           <OtherComponent />
         </div>
       );
     }
     ```

     **Note:**
     `React.lazy` and `Suspense` is not yet available for server-side rendering. If you want to do code-splitting in a server rendered app, we still recommend React Loadable.

**[⬆ Back to Top](#table-of-contents)**

166. ### How to prevent unnecessary updates using setState?

     You can compare the current value of the state with an existing state value and decide whether to rerender the page or not. If the values are the same then you need to return **null** to stop re-rendering otherwise return the latest state value.

     For example, the user profile information is conditionally rendered as follows,

     ```jsx
     getUserProfile = (user) => {
       const latestAddress = user.address;
       this.setState((state) => {
         if (state.address === latestAddress) {
           return null;
         } else {
           return { title: latestAddress };
         }
       });
     };
     ```

**[⬆ Back to Top](#table-of-contents)**

167. ### How do you render Array, Strings and Numbers in React 16 Version?

     **Arrays**: Unlike older releases, you don't need to make sure **render** method return a single element in React16. You are able to return multiple sibling elements without a wrapping element by returning an array.

     For example, let us take the below list of developers,

     ```jsx
     const ReactJSDevs = () => {
       return [<li key="1">John</li>, <li key="2">Jackie</li>, <li key="3">Jordan</li>];
     };
     ```

     You can also merge this array of items in another array component.

     ```jsx
     const JSDevs = () => {
       return (
         <ul>
           <li>Brad</li>
           <li>Brodge</li>
           <ReactJSDevs />
           <li>Brandon</li>
         </ul>
       );
     };
     ```

     **Strings and Numbers:** You can also return string and number type from the render method.

     ```jsx
     render() {
      return 'Welcome to ReactJS questions';
     }
     // Number
     render() {
      return 2018;
     }
     ```

**[⬆ Back to Top](#table-of-contents)**

168. ### What are hooks?

     Hooks is a special JavaScript function that allows you use state and other React features without writing a class. This pattern has been introduced as a new feature in React 16.8 and helped to isolate the stateful logic from the components.

     Let's see an example of useState hook:

     ```jsx
     import { useState } from "react";

     function Example() {
       // Declare a new state variable, which we'll call "count"
       const [count, setCount] = useState(0);

       return (
         <>
           <p>You clicked {count} times</p>
           <button onClick={() => setCount(count + 1)}>Click me</button>
         </>
       );
     }
     ```

     **Note:** Hooks can be used inside an existing function component without rewriting the component.

**[⬆ Back to Top](#table-of-contents)**

169. ### What rules need to be followed for hooks?

     You need to follow two rules in order to use hooks,
     1. **Call Hooks only at the top level of your react functions:** You should always use hooks at the top level of react function before any early returns. i.e, You shouldn’t call Hooks inside loops, conditions, or nested functions. This will ensure that Hooks are called in the same order each time a component renders and it preserves the state of Hooks between multiple re-renders due to `useState` and `useEffect` calls.

     Let's see the difference using an example,
     **Correct usage:**:

     ```jsx
     function UserProfile() {
       // Correct: Hooks called at the top level
       const [name, setName] = useState("John");
       const [country, setCountry] = useState("US");

       return (
         <div>
           <h1>Name: {name}</h1>
           <p>Country: {country}</p>
         </div>
       );
     }
     ```

     **Incorrect usage:**:

     ```jsx
     function UserProfile() {
       const [name, setName] = useState("John");

       if (name === "John") {
         // Incorrect: useState is called inside a conditional
         const [country, setCountry] = useState("US");
       }

       return (
         <div>
           <h1>Name: {name}</h1>
           <p>Country: {country}</p> {/* This will throw an error if the name condition isn't met */}
         </div>
       );
     }
     ```

     The `useState` hook for the country field is being called conditionally within an `if` block. This can lead to inconsistent state behavior and may cause hooks to be called in a different order on each re-render.
     2. **Call Hooks from React Functions only:** You shouldn’t call Hooks from regular JavaScript functions or class components. Instead, you should call them from either function components or custom hooks.

     Let's find the difference of correct and incorrect usage with below examples,

     **Correct usage:**:

     ```jsx
     //Example1:
     function Counter() {
       // Correct: useState is used inside a functional component
       const [count, setCount] = useState(0);

       return <div>Counter: {count}</div>;
     }
     //Example2:
     function useFetchData(url) {
       const [data, setData] = useState(null);

       useEffect(() => {
         fetch(url)
           .then((response) => response.json())
           .then((data) => setData(data));
       }, [url]);

       return data;
     }

     function UserProfile() {
       // Correct: Using a custom hook here
       const user = useFetchData("https://some-api.com/user");

       return (
         <div>
           <h1>{user ? user.name : "Loading profile..."}</h1>
         </div>
       );
     }
     ```

     **Incorrect usage:**:

     ```jsx
     //Example1
     function normalFunction() {
       // Incorrect: Can't call hooks in normal functions
       const [count, setCount] = useState(0);
     }

     //Example2
     function fetchData(url) {
       // Incorrect: Hooks can't be used in non-React functions
       const [data, setData] = useState(null);

       useEffect(() => {
         fetch(url)
           .then((response) => response.json())
           .then((data) => setData(data));
       }, [url]);

       return data;
     }
     ```

     In the above incorrect usage example, both `useState` and `useEffect` are used in non-React functions(`normalFunction` and `fetchData`), which is not allowed.

**[⬆ Back to Top](#table-of-contents)**

170.  ### How to ensure hooks followed the rules in your project?

      React team released an ESLint plugin called **eslint-plugin-react-hooks** that enforces Hook's two rules. It is part of Hooks API. You can add this plugin to your project using the below command,

      ```javascript
      npm install eslint-plugin-react-hooks --save-dev
      ```

      And apply the below config in your ESLint config file,

      ```javascript
      // Your ESLint configuration
      {
        "plugins": [
          // ...
          "react-hooks"
        ],
        "rules": {
          // ...
          "react-hooks/rules-of-hooks": "error"
        }
      }
      ```

      This plugin also provide another important rule through `react-hooks/exhaustive-deps`. It ensures that the dependencies of useEffect, useCallback, and useMemo hooks are correctly listed to avoid potential bugs.

      ```jsx
      useEffect(() => {
        // Forgetting `message` will result in incorrect behavior
        console.log(message);
      }, []); // Here `message` should be a dependency
      ```

      The recommended `eslint-config-react-app` preset already includes the hooks rules of this plugin.
      For example, the linter enforce proper naming convention for hooks. If you rename your custom hooks which as prefix "use" to something else then linter won't allow you to call built-in hooks such as useState, useEffect etc inside of your custom hook anymore.

      **Note:** This plugin is intended to use in Create React App by default.

**[⬆ Back to Top](#table-of-contents)**

171. ### What are the differences between Flux and Redux?

     Below are the major differences between Flux and Redux

     | Flux                                           | Redux                                      |
     | ---------------------------------------------- | ------------------------------------------ |
     | State is mutable                               | State is immutable                         |
     | The Store contains both state and change logic | The Store and change logic are separate    |
     | There are multiple stores exist                | There is only one store exist              |
     | All the stores are disconnected and flat       | Single store with hierarchical reducers    |
     | It has a singleton dispatcher                  | There is no concept of dispatcher          |
     | React components subscribe to the store        | Container components uses connect function |

**[⬆ Back to Top](#table-of-contents)**

172. ### What are the benefits of React Router V4?

     Below are the main benefits of React Router V4 module,
     1. In React Router v4(version 4), the API is completely about components. A router can be visualized as a single component(`<BrowserRouter>`) which wraps specific child router components(`<Route>`).
     2. You don't need to manually set history. The router module will take care history by wrapping routes with `<BrowserRouter>` component.
     3. The application size is reduced by adding only the specific router module(Web, core, or native)

**[⬆ Back to Top](#table-of-contents)**

173. ### Can you describe about componentDidCatch lifecycle method signature?

     The **componentDidCatch** lifecycle method is invoked after an error has been thrown by a descendant component. The method receives two parameters,
     1. error: - The error object which was thrown
     2. info: - An object with a componentStack key contains the information about which component threw the error.

     The method structure would be as follows

     ```javascript
     componentDidCatch(error, info);
     ```

**[⬆ Back to Top](#table-of-contents)**

174. ### In which scenarios do error boundaries not catch errors?

     Below are the cases in which error boundaries don't work,
     1. Inside Event handlers
     2. Asynchronous code using **setTimeout or requestAnimationFrame** callbacks
     3. During Server side rendering
     4. When errors thrown in the error boundary code itself

**[⬆ Back to Top](#table-of-contents)**

175. ### What is the behavior of uncaught errors in react 16?
     In React 16, errors that were not caught by any error boundary will result in unmounting of the whole React component tree. The reason behind this decision is that it is worse to leave corrupted UI in place than to completely remove it. For example, it is worse for a payments app to display a wrong amount than to render nothing.

**[⬆ Back to Top](#table-of-contents)**

176. ### What is the proper placement for error boundaries?
     The granularity of error boundaries usage is up to the developer based on project needs. You can follow either of these approaches,
     1. You can wrap top-level route components to display a generic error message for the entire application.
     2. You can also wrap individual components in an error boundary to protect them from crashing the rest of the application.

**[⬆ Back to Top](#table-of-contents)**

177. ### What is the benefit of component stack trace from error boundary?

     Apart from error messages and javascript stack, React16 will display the component stack trace with file names and line numbers using error boundary concept.

     For example, BuggyCounter component displays the component stack trace as below,

     ![stacktrace](images/error_boundary.png)

**[⬆ Back to Top](#table-of-contents)**

178. ### What are default props?

     The _defaultProps_ can be defined as a property on the component to set the default values for the props. These default props are used when props not supplied(i.e., undefined props), but not for `null` or `0` as props. That means, If you provide null value then it remains null value. It's the same behavior with 0 as well.

     For example, let us create color default prop for the button component,

     ```javascript
     function MyButton {
       // ...
     }

     MyButton.defaultProps = {
       color: "red",
     };
     ```

     If `props.color` is not provided then it will set the default value to 'red'. i.e, Whenever you try to access the color prop it uses the default value

     ```javascript
     function MyButton() {
       return <MyButton />; // props.color will contain red value
     }
     ```

**[⬆ Back to Top](#table-of-contents)**

179. ### What is the purpose of displayName class property?

     The displayName string is used in debugging messages. Usually, you don’t need to set it explicitly because it’s inferred from the name of the function or class that defines the component. You might want to set it explicitly if you want to display a different name for debugging purposes or when you create a higher-order component.

     For example, To ease debugging, choose a display name that communicates that it’s the result of a withSubscription HOC.

     ```javascript
     function withSubscription(WrappedComponent) {
       class WithSubscription extends React.Component {
         /* ... */
       }
       WithSubscription.displayName = `WithSubscription(${getDisplayName(WrappedComponent)})`;
       return WithSubscription;
     }
     function getDisplayName(WrappedComponent) {
       return WrappedComponent.displayName || WrappedComponent.name || "Component";
     }
     ```

**[⬆ Back to Top](#table-of-contents)**

180. ### What is the browser support for react applications?
     React supports all popular browsers, including Internet Explorer 9 and above, although some polyfills are required for older browsers such as IE 9 and IE 10. If you use **es5-shim and es5-sham** polyfill then it even support old browsers that doesn't support ES5 methods.

**[⬆ Back to Top](#table-of-contents)**

181. ### What is code-splitting?

     Code-Splitting is a feature supported by bundlers like Webpack and Browserify which can create multiple bundles that can be dynamically loaded at runtime. The react project supports code splitting via dynamic import() feature.

     For example, in the below code snippets, it will make moduleA.js and all its unique dependencies as a separate chunk that only loads after the user clicks the 'Load' button.

     **moduleA.js**

     ```javascript
     const moduleA = "Hello";

     export { moduleA };
     ```

     **App.js**

     ```javascript
     export default function App {
       function handleClick() {
         import("./moduleA")
           .then(({ moduleA }) => {
             // Use moduleA
           })
           .catch((err) => {
             // Handle failure
           });
       };

      return (
        <div>
          <button onClick={this.handleClick}>Load</button>
        </div>
      );
     }
     ```

  <details><summary><b>See Class</b></summary>
    <p>

```javascript
import React, { Component } from "react";

class App extends Component {
  handleClick = () => {
    import("./moduleA")
      .then(({ moduleA }) => {
        // Use moduleA
      })
      .catch((err) => {
        // Handle failure
      });
  };

  render() {
    return (
      <div>
        <button onClick={this.handleClick}>Load</button>
      </div>
    );
  }
}

export default App;
```

  </p>
</details>

**[⬆ Back to Top](#table-of-contents)**

182. ### What are Keyed Fragments?

     The Fragments declared with the explicit <React.Fragment> syntax may have keys. The general use case is mapping a collection to an array of fragments as below,

     ```javascript
     function Glossary(props) {
       return (
         <dl>
           {props.items.map((item) => (
             // Without the `key`, React will fire a key warning
             <React.Fragment key={item.id}>
               <dt>{item.term}</dt>
               <dd>{item.description}</dd>
             </React.Fragment>
           ))}
         </dl>
       );
     }
     ```

     **Note:** key is the only attribute that can be passed to Fragment. In the future, there might be a support for additional attributes, such as event handlers.

**[⬆ Back to Top](#table-of-contents)**

183. ### Does React support all HTML attributes?

     As of React 16, both standard or custom DOM attributes are fully supported. Since React components often take both custom and DOM-related props, React uses the camelCase convention just like the DOM APIs.

     Let us take few props with respect to standard HTML attributes,

     ```javascript
     <div tabIndex="-1" />      // Just like node.tabIndex DOM API
     <div className="Button" /> // Just like node.className DOM API
     <input readOnly={true} />  // Just like node.readOnly DOM API
     ```

     These props work similarly to the corresponding HTML attributes, with the exception of the special cases. It also support all SVG attributes.

**[⬆ Back to Top](#table-of-contents)**

184. ### When component props defaults to true?

     If you pass no value for a prop, it defaults to true. This behavior is available so that it matches the behavior of HTML.

     For example, below expressions are equivalent,

     ```javascript
     <MyInput autocomplete />

     <MyInput autocomplete={true} />
     ```

     **Note:** It is not recommended to use this approach because it can be confused with the ES6 object shorthand (example, `{name}` which is short for `{name: name}`)

**[⬆ Back to Top](#table-of-contents)**

185. ### What is NextJS and major features of it?

     Next.js is a popular and lightweight framework for static and server‑rendered applications built with React. It also provides styling and routing solutions. Below are the major features provided by NextJS,
     1. Server-rendered by default
     2. Automatic code splitting for faster page loads
     3. Simple client-side routing (page based)
     4. Webpack-based dev environment which supports (HMR)
     5. Able to implement with Express or any other Node.js HTTP server
     6. Customizable with your own Babel and Webpack configurations

**[⬆ Back to Top](#table-of-contents)**

186. ### How do you pass an event handler to a component?

     You can pass event handlers and other functions as props to child components. The functions can be passed to child component as below,

     ```jsx
     function Button({ onClick }) {
       return <button onClick={onClick}>Download</button>;
     }

     export default function downloadExcel() {
       function handleClick() {
         alert("Downloaded");
       }

       return <Button onClick={handleClick}></Button>;
     }
     ```

**[⬆ Back to Top](#table-of-contents)**

187. ### How to prevent a function from being called multiple times?

     If you use an event handler such as **onClick or onScroll** and want to prevent the callback from being fired too quickly, then you can limit the rate at which callback is executed. This can be achieved in the below possible ways,
     1. **Throttling:** Changes based on a time based frequency. For example, it can be used using \_.throttle lodash function
     2. **Debouncing:** Publish changes after a period of inactivity. For example, it can be used using \_.debounce lodash function
     3. **RequestAnimationFrame throttling:** Changes based on requestAnimationFrame. For example, it can be used using raf-schd lodash function

**[⬆ Back to Top](#table-of-contents)**

188. ### How JSX prevents Injection Attacks?

     React DOM escapes any values embedded in JSX before rendering them. Thus it ensures that you can never inject anything that’s not explicitly written in your application. Everything is converted to a string before being rendered.

     For example, you can embed user input as below,

     ```javascript
     const name = response.potentiallyMaliciousInput;
     const element = <h1>{name}</h1>;
     ```

     This way you can prevent XSS(Cross-site-scripting) attacks in the application.

**[⬆ Back to Top](#table-of-contents)**

189. ### How do you update rendered elements?

     You can update UI(represented by rendered element) by passing the newly created element to ReactDOM's render method.

     For example, lets take a ticking clock example, where it updates the time by calling render method multiple times,

     ```javascript
     function tick() {
       const element = (
         <div>
           <h1>Hello, world!</h1>
           <h2>It is {new Date().toLocaleTimeString()}.</h2>
         </div>
       );
       ReactDOM.render(element, document.getElementById("root"));
     }

     setInterval(tick, 1000);
     ```

**[⬆ Back to Top](#table-of-contents)**

190. ### How do you say that props are readonly?

     When you declare a component as a function or a class, it must never modify its own props.

     Let us take a below capital function,

     ```javascript
     function capital(amount, interest) {
       return amount + interest;
     }
     ```

     The above function is called “pure” because it does not attempt to change their inputs, and always return the same result for the same inputs. Hence, React has a single rule saying "All React components must act like pure functions with respect to their props."

**[⬆ Back to Top](#table-of-contents)**

191. ### What are the conditions to safely use the index as a key?

     There are three conditions to make sure, it is safe use the index as a key.
     1. The list and items are static– they are not computed and do not change
     2. The items in the list have no ids
     3. The list is never reordered or filtered.

**[⬆ Back to Top](#table-of-contents)**

192. ### Should keys be globally unique?

     The keys used within arrays should be unique among their siblings but they don’t need to be globally unique. i.e, You can use the same keys with two different arrays.

     For example, the below `Book` component uses two arrays with different arrays,

     ```javascript
     function Book(props) {
       const index = (
         <ul>
           {props.pages.map((page) => (
             <li key={page.id}>{page.title}</li>
           ))}
         </ul>
       );
       const content = props.pages.map((page) => (
         <div key={page.id}>
           <h3>{page.title}</h3>
           <p>{page.content}</p>
           <p>{page.pageNumber}</p>
         </div>
       ));
       return (
         <div>
           {index}
           <hr />
           {content}
         </div>
       );
     }
     ```

**[⬆ Back to Top](#table-of-contents)**

193. ### What is the popular choice for form handling?

     `Formik` is a form library for react which provides solutions such as validation, keeping track of the visited fields, and handling form submission.

     In detail, You can categorize them as follows,
     1. Getting values in and out of form state
     2. Validation and error messages
     3. Handling form submission

     It is used to create a scalable, performant, form helper with a minimal API to solve annoying stuff.

**[⬆ Back to Top](#table-of-contents)**

194. ### What are the advantages of formik over redux form library?

     Below are the main reasons to recommend formik over redux form library,
     1. The form state is inherently short-term and local, so tracking it in Redux (or any kind of Flux library) is unnecessary.
     2. Redux-Form calls your entire top-level Redux reducer multiple times ON EVERY SINGLE KEYSTROKE. This way it increases input latency for large apps.
     3. Redux-Form is 22.5 kB minified gzipped whereas Formik is 12.7 kB

**[⬆ Back to Top](#table-of-contents)**

195. ### Why are you not required to use inheritance?
     In React, it is recommended to use composition over inheritance to reuse code between components. Both Props and composition give you all the flexibility you need to customize a component’s look and behavior explicitly and safely.
     Whereas, If you want to reuse non-UI functionality between components, it is suggested to extract it into a separate JavaScript module. Later components import it and use that function, object, or class, without extending it.

**[⬆ Back to Top](#table-of-contents)**

196. ### Can I use web components in react application?

     Yes, you can use web components in a react application. Even though many developers won't use this combination, it may require especially if you are using third-party UI components that are written using Web Components.

     For example, let us use `Vaadin` date picker web component as below,

     ```javascript
     import "./App.css";
     import "@vaadin/vaadin-date-picker";
     export default function App() {
       return (
         <div className="App">
           <vaadin-date-picker label="When were you born?"></vaadin-date-picker>
         </div>
       );
     }
     ```

**[⬆ Back to Top](#table-of-contents)**

197. ### What is dynamic import?

     You can achieve code-splitting in your app using dynamic import.

     Let's take an example of addition,
     1. **Normal Import**

     ```javascript
     import { add } from "./math";
     console.log(add(10, 20));
     ```

     2. **Dynamic Import**

     ```javascript
     import("./math").then((math) => {
       console.log(math.add(10, 20));
     });
     ```

**[⬆ Back to Top](#table-of-contents)**

198. ### What are loadable components?

     With the release of React 18, React.lazy and Suspense are now available for server-side rendering. However, prior to React 18, it was recommended to use Loadable Components for code-splitting in a server-side rendered app because React.lazy and Suspense were not available for server-side rendering. Loadable Components lets you render a dynamic import as a regular component. For example, you can use Loadable Components to load the OtherComponent in a separate bundle like this:

     ```javascript
     import loadable from "@loadable/component";

     const OtherComponent = loadable(() => import("./OtherComponent"));

     function MyComponent() {
       return (
         <div>
           <OtherComponent />
         </div>
       );
     }
     ```

     Now OtherComponent will be loaded in a separated bundle
     Loadable Components provides additional benefits beyond just code-splitting, such as automatic code reloading, error handling, and preloading. By using Loadable Components, you can ensure that your application loads quickly and efficiently, providing a better user experience for your users.

**[⬆ Back to Top](#table-of-contents)**

199. ### What is suspense component?

     React Suspense is a built-in feature that lets you defer rendering part of your component tree until some condition(asynchronous operation) is met—usually, data or code has finished loading. While waiting, Suspense lets you display a fallback UI like a spinner or placeholder.
     1. Lazy loading components uses suspense feature,

        If the module containing the dynamic import is not yet loaded by the time parent component renders, you must show some fallback content while you’re waiting for it to load using a loading indicator. This can be done using **Suspense** component.

        ```javascript
        const OtherComponent = React.lazy(() => import("./OtherComponent"));

        function MyComponent() {
          return (
            <div>
              <Suspense fallback={<div>Loading...</div>}>
                <OtherComponent />
              </Suspense>
            </div>
          );
        }
        ```

        The above component shows fallback UI instead real component until `OtherComponent` is fully loaded.

     2. As an another example, suspend until async data(data fetching) is ready

     ```jsx
     function UserProfile() {
       const user = use(fetchUser()); // throws a promise internally
       return <div>{user.name}</div>;
     }

     function App() {
       return (
         <Suspense fallback={<div>Loading user...</div>}>
           <UserProfile />
         </Suspense>
       );
     }
     ```


    ```


**[⬆ Back to Top](#table-of-contents)**

200. ### What is route based code splitting?

     One of the best place to do code splitting is with routes. The entire page is going to re-render at once so users are unlikely to interact with other elements in the page at the same time. Due to this, the user experience won't be disturbed.

     Let us take an example of route based website using libraries like React Router with React.lazy,

     ```javascript
     import { BrowserRouter as Router, Route, Switch } from "react-router-dom";
     import React, { Suspense, lazy } from "react";

     const Home = lazy(() => import("./routes/Home"));
     const About = lazy(() => import("./routes/About"));

     const App = () => (
       <Router>
         <Suspense fallback={<div>Loading...</div>}>
           <Switch>
             <Route exact path="/" component={Home} />
             <Route path="/about" component={About} />
           </Switch>
         </Suspense>
       </Router>
     );
     ```

     In the above code, the code splitting will happen at each route level.

**[⬆ Back to Top](#table-of-contents)**

201. ### What is the purpose of default value in context?

     The defaultValue argument is only used when a component does not have a matching Provider above it in the tree. This can be helpful for testing components in isolation without wrapping them.

     Below code snippet provides default theme value as Luna.

     ```javascript
     const MyContext = React.createContext(defaultValue);
     ```

**[⬆ Back to Top](#table-of-contents)**

202. ### What is diffing algorithm?

     React needs to use algorithms to find out how to efficiently update the UI to match the most recent tree. The diffing algorithms is generating the minimum number of operations to transform one tree into another. However, the algorithms have a complexity in the order of O(n³) where n is the number of elements in the tree.

     In this case, displaying 1000 elements would require in the order of one billion comparisons. This is far too expensive. Instead, React implements a heuristic O(n) algorithm based on two assumptions:
     1. Two elements of different types will produce different trees.
     2. The developer can hint at which child elements may be stable across different renders with a key prop.

**[⬆ Back to Top](#table-of-contents)**

203. ### What are the rules covered by diffing algorithm?

     When diffing two trees, React first compares the two root elements. The behavior is different depending on the types of the root elements. It covers the below rules during reconciliation algorithm,
     1. **Elements Of Different Types:**
        Whenever the root elements have different types, React will tear down the old tree and build the new tree from scratch. For example, elements <a> to <img>, or from <Article> to <Comment> of different types lead a full rebuild.
     2. **DOM Elements Of The Same Type:**
        When comparing two React DOM elements of the same type, React looks at the attributes of both, keeps the same underlying DOM node, and only updates the changed attributes. Lets take an example with same DOM elements except className attribute,

        ```javascript
        <div className="show" title="ReactJS" />

        <div className="hide" title="ReactJS" />
        ```

     3. **Component Elements Of The Same Type:**
        When a component updates, the instance stays the same, so that state is maintained across renders. React updates the props of the underlying component instance to match the new element, and calls componentWillReceiveProps() and componentWillUpdate() on the underlying instance. After that, the render() method is called and the diff algorithm recurses on the previous result and the new result.
     4. **Recursing On Children:**
        when recursing on the children of a DOM node, React just iterates over both lists of children at the same time and generates a mutation whenever there’s a difference. For example, when adding an element at the end of the children, converting between these two trees works well.

        ```javascript
        <ul>
          <li>first</li>
          <li>second</li>
        </ul>

        <ul>
          <li>first</li>
          <li>second</li>
          <li>third</li>
        </ul>

        ```

     5. **Handling keys:**
        React supports a key attribute. When children have keys, React uses the key to match children in the original tree with children in the subsequent tree. For example, adding a key can make the tree conversion efficient,

     ```javascript
     <ul>
       <li key="2015">Duke</li>
       <li key="2016">Villanova</li>
     </ul>

     <ul>
       <li key="2014">Connecticut</li>
       <li key="2015">Duke</li>
       <li key="2016">Villanova</li>
     </ul>
     ```

**[⬆ Back to Top](#table-of-contents)**

204. ### When do you need to use refs?

     There are few use cases to go for refs,
     1. Managing focus, text selection, or media playback.
     2. Triggering imperative animations.
     3. Integrating with third-party DOM libraries.

**[⬆ Back to Top](#table-of-contents)**

205. ### Must prop be named as render for render props?

     Even though the pattern named render props, you don’t have to use a prop named render to use this pattern. i.e, Any prop that is a function that a component uses to know what to render is technically a “render prop”. Lets take an example with the children prop for render props,

     ```javascript
     <Mouse
       children={(mouse) => (
         <p>
           The mouse position is {mouse.x}, {mouse.y}
         </p>
       )}
     />
     ```

     Actually children prop doesn’t need to be named in the list of “attributes” in JSX element. Instead, you can keep it directly inside element,

     ```javascript
     <Mouse>
       {(mouse) => (
         <p>
           The mouse position is {mouse.x}, {mouse.y}
         </p>
       )}
     </Mouse>
     ```

     While using this above technique(without any name), explicitly state that children should be a function in your propTypes.

     ```javascript
     Mouse.propTypes = {
       children: PropTypes.func.isRequired,
     };
     ```

**[⬆ Back to Top](#table-of-contents)**

206. ### What are the problems of using render props with pure components?
     If you create a function inside a render method, it negates the purpose of pure component. Because the shallow prop comparison will always return false for new props, and each render in this case will generate a new value for the render prop. You can solve this issue by defining the render function as instance method.

**[⬆ Back to Top](#table-of-contents)**

207. ### What is windowing technique?
     Windowing is a technique that only renders a small subset of your rows at any given time, and can dramatically reduce the time it takes to re-render the components as well as the number of DOM nodes created. If your application renders long lists of data then this technique is recommended. Both react-window and react-virtualized are popular windowing libraries which provides several reusable components for displaying lists, grids, and tabular data.

**[⬆ Back to Top](#table-of-contents)**

208. ### How do you print falsy values in JSX?

     The falsy values such as false, null, undefined, and true are valid children but they don't render anything. If you still want to display them then you need to convert it to string. Let's take an example on how to convert to a string,

     ```javascript
     <div>My JavaScript variable is {String(myVariable)}.</div>
     ```

**[⬆ Back to Top](#table-of-contents)**

209. ### What is the typical use case of portals?

     React Portals are primarily used to render UI components such as **modals, tooltips, dropdowns, hovercards, and notifications** outside of their parent component's DOM tree. This helps avoid common CSS issues caused by parent elements, such as:
     - `**overflow: hidden**` on parent elements clipping or hiding child elements like modals or tooltips,
     - **stacking context and** `**z-index**` **conflicts** created by parent containers that prevent child elements from appearing above other content.

     That means, you need to visually “break out” of its container. By rendering these UI elements into a separate DOM node (often directly under `<body>`), portals ensure they appear above all other content and are not restricted by the parent’s CSS or layout constraints, resulting in correct positioning and visibility regardless of the parent’s styling.

**[⬆ Back to Top](#table-of-contents)**

210.  ### How do you set default value for uncontrolled component?

      In React, the value attribute on form elements will override the value in the DOM. With an uncontrolled component, you might want React to specify the initial value, but leave subsequent updates uncontrolled. To handle this case, you can specify a **defaultValue** attribute instead of **value**.

      ```javascript
      render() {
        return (
          <form onSubmit={this.handleSubmit}>
            <label>
              User Name:
              <input
                defaultValue="John"
                type="text"
                ref={this.input} />
            </label>
            <input type="submit" value="Submit" />
          </form>
        );
      }
      ```

      The same applies for `select` and `textArea` inputs. But you need to use **defaultChecked** for `checkbox` and `radio` inputs.

**[⬆ Back to Top](#table-of-contents)**

211. ### What is your favorite React stack?
     Even though the tech stack varies from developer to developer, the most popular stack is used in react boilerplate project code. It mainly uses Redux and redux-saga for state management and asynchronous side-effects, react-router for routing purpose, styled-components for styling react components, axios for invoking REST api, and other supported stack such as webpack, reselect, ESNext, Babel.
     You can clone the project https://github.com/react-boilerplate/react-boilerplate and start working on any new react project.

**[⬆ Back to Top](#table-of-contents)**

212. ### What is the difference between Real DOM and Virtual DOM?

     Below are the main differences between Real DOM and Virtual DOM,

     | Real DOM                             | Virtual DOM                          |
     | ------------------------------------ | ------------------------------------ |
     | Updates are slow                     | Updates are fast                     |
     | DOM manipulation is very expensive.  | DOM manipulation is very easy        |
     | You can update HTML directly.        | You Can’t directly update HTML       |
     | It causes too much of memory wastage | There is no memory wastage           |
     | Creates a new DOM if element updates | It updates the JSX if element update |

**[⬆ Back to Top](#table-of-contents)**

213. ### How to add Bootstrap to a react application?

     Bootstrap can be added to your React app in a three possible ways,
     1. Using the Bootstrap CDN:
        This is the easiest way to add bootstrap. Add both bootstrap CSS and JS resources in a head tag.
     2. Bootstrap as Dependency:
        If you are using a build tool or a module bundler such as Webpack, then this is the preferred option for adding Bootstrap to your React application
        ```javascript
        npm install bootstrap
        ```
     3. React Bootstrap Package:
        In this case, you can add Bootstrap to our React app is by using a package that has rebuilt Bootstrap components to work particularly as React components. Below packages are popular in this category,
        1. react-bootstrap
        2. reactstrap

**[⬆ Back to Top](#table-of-contents)**

214. ### Can you list down top websites or applications using react as front end framework?

     Below are the `top 10 websites` using React as their front-end framework,
     1. Facebook
     2. Uber
     3. Instagram
     4. WhatsApp
     5. Khan Academy
     6. Airbnb
     7. Dropbox
     8. Flipboard
     9. Netflix
     10. PayPal

**[⬆ Back to Top](#table-of-contents)**

215. ### Is it recommended to use CSS In JS technique in React?
     React does not have any opinion about how styles are defined but if you are a beginner then good starting point is to define your styles in a separate \*.css file as usual and refer to them using className. This functionality is not part of React but came from third-party libraries. But If you want to try a different approach(CSS-In-JS) then styled-components library is a good option.

**[⬆ Back to Top](#table-of-contents)**

216. ### Do I need to rewrite all my class components with hooks?
     No. But you can try Hooks in a few components(or new components) without rewriting any existing code. Because there are no plans to remove classes in ReactJS.

**[⬆ Back to Top](#table-of-contents)**

217. ### What is useEffect hook? How to fetch data with React Hooks?

     The `useEffect` hook is a React Hook that lets you perform **side effects** in function components. Side effects are operations that interact with the outside world or system and aren't directly related to rendering UI — such as fetching data, setting up subscriptions, timers, manually manipulating the DOM, etc.

     In function components, useEffect replaces the class component lifecycle methods(`componentDidMount`, `componentDidUpdate` and `componentWillUnmount`) with a single, unified API.

     **Syntax**

     ```js
     useEffect(() => {
       // Side effect logic here

       return () => {
         // Cleanup logic (optional)
       };
     }, [dependencies]);
     ```

     This effect hook can be used to fetch data from an API and to set the data in the local state of the component with the useState hook’s update function.

     Here is an example of fetching a list of ReactJS articles from an API using fetch.

     ```javascript
     import React from "react";

     function App() {
       const [data, setData] = React.useState({ hits: [] });

       React.useEffect(() => {
         fetch("http://hn.algolia.com/api/v1/search?query=react")
           .then((response) => response.json())
           .then((data) => setData(data));
       }, []);

       return (
         <ul>
           {data.hits.map((item) => (
             <li key={item.objectID}>
               <a href={item.url}>{item.title}</a>
             </li>
           ))}
         </ul>
       );
     }

     export default App;
     ```

     A popular way to simplify this is by using the library axios.

     We provided an empty array as second argument to the useEffect hook to avoid activating it on component updates. This way, it only fetches on component mount.

**[⬆ Back to Top](#table-of-contents)**

218. ### Is Hooks cover all use cases for classes?
     Hooks doesn't cover all use cases of classes but there is a plan to add them soon. Currently there are no Hook equivalents to the uncommon **getSnapshotBeforeUpdate** and **componentDidCatch** lifecycles yet.

**[⬆ Back to Top](#table-of-contents)**

219. ### What is the stable release for hooks support?

     React includes a stable implementation of React Hooks in 16.8 release for below packages
     1. React DOM
     2. React DOM Server
     3. React Test Renderer
     4. React Shallow Renderer

**[⬆ Back to Top](#table-of-contents)**

220. ### Why do we use array destructuring (square brackets notation) in `useState`?

     When we declare a state variable with `useState`, it returns a pair — an array with two items. The first item is the current value, and the second is a function that updates the value. Using [0] and [1] to access them is a bit confusing because they have a specific meaning. This is why we use array destructuring instead.

     For example, the array index access would look as follows:

     ```javascript
     var userStateVariable = useState("userProfile"); // Returns an array pair
     var user = userStateVariable[0]; // Access first item
     var setUser = userStateVariable[1]; // Access second item
     ```

     Whereas with array destructuring the variables can be accessed as follows:

     ```javascript
     const [user, setUser] = useState("userProfile");
     ```

     **[⬆ Back to Top](#table-of-contents)**

221. ### What are the sources used for introducing hooks?

     Hooks got the ideas from several different sources. Below are some of them,
     1. Previous experiments with functional APIs in the react-future repository
     2. Community experiments with render prop APIs such as Reactions Component
     3. State variables and state cells in DisplayScript.
     4. Subscriptions in Rx.
     5. Reducer components in ReasonReact.

**[⬆ Back to Top](#table-of-contents)**

222. ### How do you access imperative API of web components?
     Web Components often expose an imperative API to implement its functions. You will need to use a **ref** to interact with the DOM node directly if you want to access imperative API of a web component. But if you are using third-party Web Components, the best solution is to write a React component that behaves as a **wrapper** for your Web Component.

**[⬆ Back to Top](#table-of-contents)**

223. ### What is formik?

     Formik is a small react form library that helps you with the three major problems,
     1. Getting values in and out of form state
     2. Validation and error messages
     3. Handling form submission

**[⬆ Back to Top](#table-of-contents)**

224. ### What are typical middleware choices for handling asynchronous calls in Redux?
     Some of the popular middleware choices for handling asynchronous calls in Redux eco system are `Redux Thunk, Redux Promise, Redux Saga`.

**[⬆ Back to Top](#table-of-contents)**

225. ### Do browsers understand JSX code?
     No, browsers can't understand JSX code. You need a transpiler to convert your JSX to regular Javascript that browsers can understand. The most widely used transpiler right now is Babel.

**[⬆ Back to Top](#table-of-contents)**

226. ### Describe about data flow in react?
     React implements one-way reactive data flow using props which reduce boilerplate and is easier to understand than traditional two-way data binding.

**[⬆ Back to Top](#table-of-contents)**

227. ### What is MobX?
     MobX is a simple, scalable and battle tested state management solution for applying functional reactive programming (TFRP). For ReactJS application, you need to install below packages,
     ```bash
     npm install mobx --save
     npm install mobx-react --save
     ```

**[⬆ Back to Top](#table-of-contents)**

228. ### What are the differences between Redux and MobX?

     Below are the main differences between Redux and MobX,

     | Topic         | Redux                                                         | MobX                                                                   |
     | ------------- | ------------------------------------------------------------- | ---------------------------------------------------------------------- |
     | Definition    | It is a javascript library for managing the application state | It is a library for reactively managing the state of your applications |
     | Programming   | It is mainly written in ES6                                   | It is written in JavaScript(ES5)                                       |
     | Data Store    | There is only one large store exist for data storage          | There is more than one store for storage                               |
     | Usage         | Mainly used for large and complex applications                | Used for simple applications                                           |
     | Performance   | Need to be improved                                           | Provides better performance                                            |
     | How it stores | Uses JS Object to store                                       | Uses observable to store the data                                      |

**[⬆ Back to Top](#table-of-contents)**

229. ### Should I learn ES6 before learning ReactJS?

     No, you don’t have to learn es2015/es6 to learn react. But you may find many resources or React ecosystem uses ES6 extensively. Let's see some of the frequently used ES6 features,
     1. **Destructuring:** To get props and use them in a component

        ```javascript
        // in es 5
        var someData = this.props.someData;
        var dispatch = this.props.dispatch;

        // in es6
        const { someData, dispatch } = this.props;
        ```

     2. **Spread operator:** Helps in passing props down into a component

        ```javascript
        // in es 5
        <SomeComponent someData={this.props.someData} dispatch={this.props.dispatch} />

        // in es6
        <SomeComponent {...this.props} />
        ```

     3. **Arrow functions:** Makes compact syntax
        ```javascript
        // es 5
        var users = usersList.map(function (user) {
          return <li>{user.name}</li>;
        });
        // es 6
        const users = usersList.map((user) => <li>{user.name}</li>);
        ```

**[⬆ Back to Top](#table-of-contents)**

230. ### What is Concurrent Rendering?

     The Concurrent rendering makes React apps to be more responsive by rendering component trees without blocking the main UI thread. It allows React to interrupt a long-running render to handle a high-priority event. i.e, When you enabled concurrent Mode, React will keep an eye on other tasks that need to be done, and if there's something with a higher priority it will pause what it is currently rendering and let the other task finish first. You can enable this in two ways,

     ```javascript
     // 1. Part of an app by wrapping with ConcurrentMode
     <React.unstable_ConcurrentMode>
       <Something />
     </React.unstable_ConcurrentMode>;

     // 2. Whole app using createRoot
     ReactDOM.unstable_createRoot(domNode).render(<App />);
     ```

**[⬆ Back to Top](#table-of-contents)**

231. ### What is the difference between async mode and concurrent mode?
     Both refers the same thing. Previously concurrent Mode being referred to as "Async Mode" by React team. The name has been changed to highlight React’s ability to perform work on different priority levels. So it avoids the confusion from other approaches to Async Rendering.

**[⬆ Back to Top](#table-of-contents)**

232. ### Can I use javascript urls in react16.9?

     Yes, you can use javascript: URLs but it will log a warning in the console. Because URLs starting with javascript: are dangerous by including unsanitized output in a tag like `<a href>` and create a security hole.

     ```javascript
     const companyProfile = {
       website: "javascript: alert('Your website is hacked')",
     };
     // It will log a warning
     <a href={companyProfile.website}>More details</a>;
     ```

     Remember that the future versions will throw an error for javascript URLs.

**[⬆ Back to Top](#table-of-contents)**

233. ### What is the purpose of eslint plugin for hooks?

     The ESLint plugin enforces rules of Hooks to avoid bugs. It assumes that any function starting with ”use” and a capital letter right after it is a Hook. In particular, the rule enforces that,
     1. Calls to Hooks are either inside a PascalCase function (assumed to be a component) or another useSomething function (assumed to be a custom Hook).
     2. Hooks are called in the same order on every render.

**[⬆ Back to Top](#table-of-contents)**

234. ### What is the difference between Imperative and Declarative in React?

     Imagine a simple UI component, such as a "Like" button. When you tap it, it turns blue if it was previously grey, and grey if it was previously blue.

     The imperative way of doing this would be:

     ```javascript
     if (user.likes()) {
       if (hasBlue()) {
         removeBlue();
         addGrey();
       } else {
         removeGrey();
         addBlue();
       }
     }
     ```

     Basically, you have to check what is currently on the screen and handle all the changes necessary to redraw it with the current state, including undoing the changes from the previous state. You can imagine how complex this could be in a real-world scenario.

     In contrast, the declarative approach would be:

     ```javascript
     if (this.state.liked) {
       return <blueLike />;
     } else {
       return <greyLike />;
     }
     ```

     Because the declarative approach separates concerns, this part of it only needs to handle how the UI should look in a specific state, and is therefore much simpler to understand.

**[⬆ Back to Top](#table-of-contents)**

235. ### What are the benefits of using TypeScript with ReactJS?

     Below are some of the benefits of using TypeScript with ReactJS,
     1. It is possible to use latest JavaScript features
     2. Use of interfaces for complex type definitions
     3. IDEs such as VS Code was made for TypeScript
     4. Avoid bugs with the ease of readability and Validation

     **[⬆ Back to Top](#table-of-contents)**

236. ### How do you make sure that user remains authenticated on page refresh while using Context API State Management?

     When a user logs in and reload, to persist the state generally we add the load user action in the useEffect hooks in the main App.js. While using Redux, loadUser action can be easily accessed.

     **App.js**

     ```js
     import { loadUser } from "../actions/auth";
     store.dispatch(loadUser());
     ```

     - But while using **Context API**, to access context in App.js, wrap the AuthState in index.js so that App.js can access the auth context. Now whenever the page reloads, no matter what route you are on, the user will be authenticated as **loadUser** action will be triggered on each re-render.

     **index.js**

     ```js
     import React from "react";
     import ReactDOM from "react-dom";
     import App from "./App";
     import AuthState from "./context/auth/AuthState";

     ReactDOM.render(
       <React.StrictMode>
         <AuthState>
           <App />
         </AuthState>
       </React.StrictMode>,
       document.getElementById("root"),
     );
     ```

     **App.js**

     ```js
     const authContext = useContext(AuthContext);

     const { loadUser } = authContext;

     useEffect(() => {
       loadUser();
     }, []);
     ```

     **loadUser**

     ```js
     const loadUser = async () => {
       const token = sessionStorage.getItem("token");

       if (!token) {
         dispatch({
           type: ERROR,
         });
       }
       setAuthToken(token);

       try {
         const res = await axios("/api/auth");

         dispatch({
           type: USER_LOADED,
           payload: res.data.data,
         });
       } catch (err) {
         console.error(err);
       }
     };
     ```

**[⬆ Back to Top](#table-of-contents)**

237. ### What are the benefits of new JSX transform?

     There are three major benefits of new JSX transform,
     1. It is possible to use JSX without importing React packages
     2. The compiled output might improve the bundle size in a small amount
     3. The future improvements provides the flexibility to reduce the number of concepts to learn React.

**[⬆ Back to Top](#table-of-contents)**

238. ### How is the new JSX transform different from old transform??

     The new JSX transform doesn’t require React to be in scope. i.e, You don't need to import React package for simple scenarios.

     Let's take an example to look at the main differences between the old and the new transform,

     **Old Transform:**

     ```js
     import React from "react";

     function App() {
       return <h1>Good morning!!</h1>;
     }
     ```

     Now JSX transform convert the above code into regular JavaScript as below,

     ```js
     import React from "react";

     function App() {
       return React.createElement("h1", null, "Good morning!!");
     }
     ```

     **New Transform:**

     The new JSX transform doesn't require any React imports

     ```js
     function App() {
       return <h1>Good morning!!</h1>;
     }
     ```

     Under the hood JSX transform compiles to below code

     ```js
     import { jsx as _jsx } from "react/jsx-runtime";

     function App() {
       return _jsx("h1", { children: "Good morning!!" });
     }
     ```

     **Note:** You still need to import React to use Hooks.

**[⬆ Back to Top](#table-of-contents)**

239. ### What are React Server components?

     React Server Component is a way to write React component that gets rendered in the server-side with the purpose of improving React app performance. These components allow us to load components from the backend.

     **Note:** React Server Components is still under development and not recommended for production yet.

**[⬆ Back to Top](#table-of-contents)**

240. ### What is prop drilling?
     Prop Drilling is the process by which you pass data from one component of the React Component tree to another by going through other components that do not need the data but only help in passing it around.

**[⬆ Back to Top](#table-of-contents)**

241. ### What is the difference between useState and useRef hook?
     1. useState causes components to re-render after state updates whereas useRef doesn’t cause a component to re-render when the value or state changes.
        Essentially, useRef is like a “box” that can hold a mutable value in its (`.current`) property.
     2. useState allows us to update the state inside components. While useRef allows referencing DOM elements and tracking values.

**[⬆ Back to Top](#table-of-contents)**

242. ### What is a wrapper component?

     A wrapper in React is a component that wraps or surrounds another component or group of components. It can be used for a variety of purposes such as adding additional functionality, styling, or layout to the wrapped components.

     For example, consider a simple component that displays a message:

     ```javascript
     const Message = ({ text }) => {
       return <p>{text}</p>;
     };
     ```

     We can create a wrapper component that will add a border to the message component:

     ```javascript
     const MessageWrapper = (props) => {
       return (
         <div style={{ border: "1px solid black" }}>
           <Message {...props} />
         </div>
       );
     };
     ```

     Now we can use the MessageWrapper component instead of the Message component and the message will be displayed with a border:

     ```javascript
     <MessageWrapper text="Hello World" />
     ```

     Wrapper component can also accept its own props and pass them down to the wrapped component, for example, we can create a wrapper component that will add a title to the message component:

     ```javascript
     const MessageWrapperWithTitle = ({ title, ...props }) => {
       return (
         <div>
           <h3>{title}</h3>
           <Message {...props} />
         </div>
       );
     };
     ```

     Now we can use the MessageWrapperWithTitle component and pass title props:

     ```javascript
     <MessageWrapperWithTitle title="My Message" text="Hello World" />
     ```

     This way, the wrapper component can add additional functionality, styling, or layout to the wrapped component while keeping the wrapped component simple and reusable.

**[⬆ Back to Top](#table-of-contents)**

243. ### What are the differences between useEffect and useLayoutEffect hooks?

     useEffect and useLayoutEffect are both React hooks that can be used to synchronize a component with an external system, such as a browser API or a third-party library. However, there are some key differences between the two:
     - Timing: useEffect runs after the browser has finished painting, while useLayoutEffect runs synchronously before the browser paints. This means that useLayoutEffect can be used to measure and update layout in a way that feels more synchronous to the user.

     - Browser Paint: useEffect allows browser to paint the changes before running the effect, hence it may cause some visual flicker. useLayoutEffect synchronously runs the effect before browser paints and hence it will avoid visual flicker.

     - Execution Order: The order in which multiple useEffect hooks are executed is determined by React and may not be predictable. However, the order in which multiple useLayoutEffect hooks are executed is determined by the order in which they were called.

     - Error handling: useEffect has a built-in mechanism for handling errors that occur during the execution of the effect, so that it does not crash the entire application. useLayoutEffect does not have this mechanism, and errors that occur during the execution of the effect will crash the entire application.

     In general, it's recommended to use useEffect as much as possible, because it is more performant and less prone to errors. useLayoutEffect should only be used when you need to measure or update layout, and you can't achieve the same result using useEffect.

**[⬆ Back to Top](#table-of-contents)**

244. ### What are the differences between Functional and Class Components?

     There are two different ways to create components in ReactJS. The main differences are listed down as below,

     ## 1. Syntax:

     The class components uses ES6 classes to create the components. It uses `render` function to display the HTML content in the webpage.

     The syntax for class component looks like as below.

     ```js
     class App extends React.Component {
       render() {
         return <h1>This is a class component</h1>;
       }
     }
     ```

     **Note:** The **Pascal Case** is the recommended approach to provide naming to a component.

     Functional component has been improved over the years with some added features like Hooks. Here is a syntax for functional component.

     ```js
     function App() {
       return (
         <div className="App">
           <h1>Hello, I'm a function component</h1>
         </div>
       );
     }
     ```

     ## 2. State:

     State contains information or data about a component which may change over time.

     In class component, you can update the state when a user interacts with it or server updates the data using the `setState()` method. The initial state is going to be assigned in the `Constructor()` method using the `this.state` object and it is possible to assign different data types such as string, boolean, numbers, etc.

     **A simple example showing how we use the setState() and constructor():**

     ```js
     class App extends Component {
       constructor() {
         super();
         this.state = {
           message: "This is a class component",
         };
       }
       updateMessage() {
         this.setState({
           message: "Updating the class component",
         });
       }
       render() {
         return (
           <>
             <h1>{this.state.message}</h1>
             <button
               onClick={() => {
                 this.updateMessage();
               }}
             >
               Click!!
             </button>
           </>
         );
       }
     }
     ```

     You didn't use state in functional components because it was only supported in class components. But over the years hooks have been implemented in functional components which enables to use state too.

     The `useState()` hook can used to implement state in functional components. It returns an array with two items: the first item is current state and the next one is a function (setState) that updates the value of the current state.

     Let's see an example to demonstrate the state in functional components,

     ```js
     function App() {
       const [message, setMessage] = useState("This is a functional component");
       const updateMessage = () => {
         setMessage("Updating the functional component");
       };
       return (
         <div className="App">
           <h1>{message} </h1>
           <button onClick={updateMessage}>Click me!!</button>
         </div>
       );
     }
     ```

     ## 3. Props:

     Props are referred to as "properties". The props are passed into React component just like arguments passed to a function. In other words, they are similar to HTML attributes.

     The props are accessible in child class component using `this.props` as shown in below example,

     ```js
     class Child extends React.Component {
       render() {
         return <h1> This is a functional component and component name is {this.props.name} </h1>;
       }
     }

     class Parent extends React.Component {
       render() {
         return (
           <div className="Parent">
             <Child name="First child component" />
             <Child name="Second child component" />
           </div>
         );
       }
     }
     ```

     Props in functional components are similar to that of the class components but the difference is the absence of 'this' keyword.

     ```js
     function Child(props) {
       return <h1>This is a child component and the component name is{props.name}</h1>;
     }

     function Parent() {
       return (
         <div className="Parent">
           <Child name="First child component" />
           <Child name="Second child component" />
         </div>
       );
     }
     ```

**[⬆ Back to Top](#table-of-contents)**

245. ### What is strict mode in React?

     `React.StrictMode` is a useful component for highlighting potential problems in an application. Just like `<Fragment>`, `<StrictMode>` does not render any extra DOM elements. It activates additional checks and warnings for its descendants. These checks apply for _development mode_ only.

     ```jsx harmony
     import { StrictMode } from "react";

     function App() {
       return (
         <div>
           <Header />
           <StrictMode>
             <div>
               <ComponentOne />
               <ComponentTwo />
             </div>
           </StrictMode>
           <Header />
         </div>
       );
     }
     ```

     In the example above, the _strict mode_ checks apply to `<ComponentOne>` and `<ComponentTwo>` components only. i.e., Part of the application only.

     **Note:** Frameworks such as NextJS has this flag enabled by default.

     **[⬆ Back to Top](#table-of-contents)**

246. ### What is the benefit of strict mode?

     The <StrictMode> will be helpful in the below cases,
     1. To find the bugs caused by impure rendering where the components will re-render twice.
     2. To find the bugs caused by missing cleanup of effects where the components will re-run effects one more extra time.
     3. Identifying components with **unsafe lifecycle methods**.
     4. Warning about **legacy string ref** API usage.
     5. Detecting unexpected **side effects**.
     6. Detecting **legacy context** API.
     7. Warning about deprecated **findDOMNode** usage

**[⬆ Back to Top](#table-of-contents)**

247. ### Why does strict mode render twice in React?

     StrictMode renders components twice in development mode(not production) in order to detect any problems with your code and warn you about those problems. This is used to detect accidental side effects in the render phase. If you used `create-react-app` development tool then it automatically enables StrictMode by default.

     ```js
     const root = createRoot(document.getElementById("root"));
     root.render(
       <StrictMode>
         <App />
       </StrictMode>,
     );
     ```

     If you want to disable this behavior then you can simply remove `strict` mode.

     ```js
     const root = createRoot(document.getElementById("root"));
     root.render(<App />);
     ```

     To detect side effects the following functions are invoked twice:
     1. Function component bodies, excluding the code inside event handlers.
     2. Functions passed to `useState`, `useMemo`, or `useReducer` (any other Hook)
     3. Class component's `constructor`, `render`, and `shouldComponentUpdate` methods
     4. Class component static `getDerivedStateFromProps` method
     5. State updater functions

**[⬆ Back to Top](#table-of-contents)**

248. ### What are the rules of JSX?

     The below 3 rules needs to be followed while using JSX in a react application.
     1. **Return a single root element**:
        If you are returning multiple elements from a component, wrap them in a single parent element. Otherwise you will receive the below error in your browser console.

        `html Adjacent JSX elements must be wrapped in an enclosing tag.`

     2. **All the tags needs to be closed:**
        Unlike HTML, all tags needs to closed explicitly with in JSX. This rule applies for self-closing tags(like hr, br and img tags) as well.
     3. **Use camelCase naming:**
        It is suggested to use camelCase naming for attributes in JSX. For example, the common attributes of HTML elements such as `class`, `tabindex` will be used as `className` and `tabIndex`.  
        **Note:** There is an exception for `aria-*` and `data-*` attributes which should be lower cased all the time.

**[⬆ Back to Top](#table-of-contents)**

249.  ### What is the reason behind multiple JSX tags to be wrapped?

      Behind the scenes, JSX is transformed into plain javascript objects. It is not possible to return two or more objects from a function without wrapping into an array. This is the reason you can't simply return two or more JSX tags from a function without
      wrapping them into a single parent tag or a Fragment.

**[⬆ Back to Top](#table-of-contents)**

250.  ### How do you prevent mutating array variables?

      The preexisting variables outside of the function scope including state, props and context leads to a mutation and they result in unpredictable bugs during the rendering stage. The below points should be taken care while working with arrays variables.
      1. You need to take copy of the original array and perform array operations on it for the rendering purpose. This is called local mutation.
      2. Avoid triggering mutation methods such as push, pop, sort and reverse methods on original array. It is safe to use filter, map and slice method because they create a new array.

**[⬆ Back to Top](#table-of-contents)**

251. ### What are capture phase events?

     The `onClickCapture` React event is helpful to catch all the events of child elements irrespective of event propagation logic or even if the events propagation stopped. This is useful if you need to log every click events for analytics purpose.

     For example, the below code triggers the click event of parent first followed by second level child eventhough leaf child button elements stops the propagation.

     ```jsx
     <div onClickCapture={() => alert("parent")}>
       <div onClickCapture={() => alert("child")}>
         <button onClick={(e) => e.stopPropagation()} />
         <button onClick={(e) => e.stopPropagation()} />
       </div>
     </div>
     ```

     The event propagation for the above code snippet happens in the following order:
     1. It travels downwards in the DOM tree by calling all `onClickCapture` event handlers.
     2. It executes `onClick` event handler on the target element.
     3. It travels upwards in the DOM tree by call all `onClick` event handlers above to it.

252. ### How does React updates screen in an application?

     React updates UI in three steps,
     1. **Triggering or initiating a render:** The component is going to triggered for render in two ways.
        1. **Initial render:** When the app starts, you can trigger the initial render by calling `creatRoot` with the target DOM node followed by invoking component's `render` method. For example, the following code snippet renders `App` component on root DOM node.

        ```jsx
        import { createRoot } from "react-dom/client";

        const root = createRoot(document.getElementById("root"));
        root.render(<App />);
        ```

        2. **Re-render when the state updated:** When you update the component state using the state setter function, the componen't state automatically queues for a render.

     2. **Rendering components:** After triggering a render, React will call your components to display them on the screen. React will call the root component for initial render and call the function component whose state update triggered the render. This is a recursive process for all nested components of the target component.

     3. **Commit changes to DOM:** After calling components, React will modify the DOM for initial render using `appendChild()` DOM API and apply minimal necessary DOM updates for re-renders based on differences between rerenders.

**[⬆ Back to Top](#table-of-contents)**

253.  ### How does React batch multiple state updates?

      React prevents component from re-rendering for each and every state update by grouping multiple state updates within an event handler. This strategy improves the application performance and this process known as **batching**. The older version of React only supported batching for browser events whereas React18 supported for asynchronous actions, timeouts and intervals along with native events. This improved version of batching is called **automatic batching**.

      Let's demonstrate this automatic batching feature with a below example.

      ```jsx
      import { useState } from "react";

      export default function BatchingState() {
        const [count, setCount] = useState(0);
        const [message, setMessage] = useState("batching");

        console.log("Application Rendered");

        const handleAsyncFetch = () => {
          fetch("https://jsonplaceholder.typicode.com/users/1").then(() => {
            // Automatic Batching re-render only once
            setCount(count + 1);
            setMessage("users fetched");
          });
        };

        return (
          <>
            <h1>{count}</h1>
            <button onClick={handleAsyncFetch}>Click Me!</button>
          </>
        );
      }
      ```

      The preceding code updated two state variables with in an event handler. However, React will perform automatic batching feature and the component will be re-rendered only once for better performance.

**[⬆ Back to Top](#table-of-contents)**

254.  ### Is it possible to prevent automatic batching?

      Yes, it is possible to prevent automatic batching default behavior. There might be cases where you need to re-render your component after each state update or updating one state depends on another state variable. Considering this situation, React introduced `flushSync` method from `react-dom` API for the usecases where you need to flush state updates to DOM immediately.

      The usage of `flushSync` method within an `onClick` event handler will be looking like as below,

      ```jsx
      import { flushSync } from "react-dom";

      const handleClick = () => {
        flushSync(() => {
          setClicked(!clicked); //Component will create a re-render here
        });

        setCount(count + 1); // Component will create a re-render again here
      };
      ```

      In the above click handler, React will update DOM at first using flushSync and second time updates DOM because of the counter setter function by avoiding automatic batching.

**[⬆ Back to Top](#table-of-contents)**

255.  ### What is React hydration?

      React hydration is used to add client-side JavaScript interactivity to pre-rendered static HTML generated by the server. It is used only for server-side rendering(SSR) to enhance the initial rendering time and make it SEO friendly application. This hydration acts as a bridge to reduce the gap between server side and client-side rendering.

      After the page loaded with generated static HTML, React will add application state and interactivity by attaching all event handlers for the respective elements. Let's demonstrate this with an example.

      Consider that React DOM API(using `renderToString`) generated HTML for `<App>` component which contains `<button>` element to increment the counter.

      ```jsx
      import {useState} from 'react';
      import { renderToString } from 'react-dom/server';

      export default function App() {
        const [count, setCount] = React.useState(0);

        return (
          <h1>Counter</h1>
          <button onClick={() => setCount(prevCount => prevCount + 1)}>
            {count} times
          </button>
          );
      }

      const html = renderToString(<App />);
      ```

      The above code generates the below HTML with a header text and button component without any interactivity.

      ```html
      <h1>Counter</h1>
      <button>
        <!-- -->0<!-- -->
        times
      </button>
      ```

      At this stage `hydrateRoot` API can be used to perform hydration by attaching `onClick` event handler.

      ```jsx
      import { hydrateRoot } from "react-dom/client";
      import App from "./App.js";

      hydrateRoot(document.getElementById("root"), <App />);
      ```

      After this step, you are able to run React application on server-side and hydrating the javascript bundle on client-side for smooth user experience and SEO purposes.

**[⬆ Back to Top](#table-of-contents)**

256.  ### How do you update objects inside state?

      You cannot update the objects which exists in the state directly. Instead, you should create a fresh new object (or copy from the existing object) and update the latest state using the newly created object. Eventhough JavaScript objects are mutable, you need to treat objects inside state as read-only while updating the state.

      Let's see this comparison with an example. The issue with regular object mutation approach can be described by updating the user details fields of `Profile` component. The properties of `Profile` component such as firstName, lastName and age details mutated in an event handler as shown below.

      ```jsx
      import { useState } from "react";

      export default function Profile() {
        const [user, setUser] = useState({
          firstName: "John",
          lastName: "Abraham",
          age: 30,
        });

        function handleFirstNameChange(e) {
          user.firstName = e.target.value;
        }

        function handleLastNameChange(e) {
          user.lastName = e.target.value;
        }

        function handleAgeChange(e) {
          user.age = e.target.value;
        }

        return (
          <>
            <label>
              First name:
              <input value={user.firstName} onChange={handleFirstNameChange} />
            </label>
            <label>
              Last name:
              <input value={user.lastName} onChange={handleLastNameChange} />
            </label>
            <label>
              Age:
              <input value={user.age} onChange={handleAgeChange} />
            </label>
            <p>
              Profile:
              {person.firstName} {person.lastName} ({person.age})
            </p>
          </>
        );
      }
      ```

      Once you run the application with above user profile component, you can observe that user profile details won't be update upon entering the input fields.
      This issue can be fixed by creating a new copy of object which includes existing properties through spread syntax(...obj) and add changed values in a single event handler itself as shown below.

      ```jsx
      handleProfileChange(e) {
        setUser({
        ...user,
          [e.target.name]: e.target.value
        });
      }
      ```

      The above event handler is concise instead of maintaining separate event handler for each field. Now, UI displays the updated field values as expected without an issue.

**[⬆ Back to Top](#table-of-contents)**

257.  ### How do you update nested objects inside state?

      You cannot simply use spread syntax for all kinds of objects inside state. Because spread syntax is shallow and it copies properties for one level deep only. If the object has nested object structure, UI doesn't work as expected with regular JavaScript nested property mutation. Let's demonstrate this behavior with an example of User object which has address nested object inside of it.

      ```jsx
      const user = {
        name: "John",
        age: 32,
        address: {
          country: "Singapore",
          postalCode: 440004,
        },
      };
      ```

      If you try to update the country nested field in a regular javascript fashion(as shown below) then user profile screen won't be updated with latest value.

      ```js
      user.address.country = "Germany";
      ```

      This issue can be fixed by flattening all the fields into a top-level object or create a new object for each nested object and point it to it's parent object. In this example, first you need to create copy of address object and update it with the latest value. Later, the address object should be linked to parent user object something like below.

      ```js
      setUser({
        ...user,
        address: {
          ...user.address,
          country: "Germany",
        },
      });
      ```

      This approach is bit verbose and not easy for deep hierarchical state updates. But this workaround can be used for few levels of nested objects without much hassle.

**[⬆ Back to Top](#table-of-contents)**

258.  ### How do you update arrays inside state?

      Eventhough arrays in JavaScript are mutable in nature, you need to treat them as immutable while storing them in a state. That means, similar to objects, the arrays cannot be updated directly inside state. Instead, you need to create a copy of the existing array and then set the state to use newly copied array.

      To ensure that arrays are not mutated, the mutation operations like direct direct assignment(arr[1]='one'), push, pop, shift, unshift, splice etc methods should be avoided on original array. Instead, you can create a copy of existing array with help of array operations such as filter, map, slice, spread syntax etc.

      For example, the below push operation doesn't add the new todo to the total todo's list in an event handler.

      ```jsx
      onClick = {
        todos.push({
          id: id+1,
          name: name
        })
      }
      ```

      This issue is fixed by replacing push operation with spread syntax where it will create a new array and the UI updated with new todo.

      ```jsx
      onClick = {
        [
          ...todos,
          { id: id+1, name: name }
        ]
      }
      ```

**[⬆ Back to Top](#table-of-contents)**

259.  ### How do you use immer library for state updates?

      Immer library enforces the immutability of state based on **copy-on-write** mechanism. It uses JavaScript proxy to keep track of updates to immutable states. Immer has 3 main states as below,
      1. **Current state:** It refers to actual state
      2. **Draft state:** All new changes will be applied to this state. In this state, draft is just a proxy of the current state.
      3. **Next state:** It is formed after all mutations applied to the draft state

      Immer can be used by following below instructions,
      1. Install the dependency using `npm install use-immer` command
      2. Replace `useState` hook with `useImmer` hook by importing at the top
      3. The setter function of `useImmer` hook can be used to update the state.

      For example, the mutation syntax of immer library simplifies the nested address object of user state as follows,

      ```jsx
      import { useImmer } from "use-immer";
      const [user, setUser] = useImmer({
        name: "John",
        age: 32,
        address: {
          country: "Singapore",
          postalCode: 440004,
        },
      });

      //Update user details upon any event
      setUser((draft) => {
        draft.address.country = "Germany";
      });
      ```

      The preceding code enables you to update nested objects with a conceise mutation syntax.

**[⬆ Back to Top](#table-of-contents)**

260.  ### What are the benefits of preventing the direct state mutations?

**[⬆ Back to Top](#table-of-contents)**

261.  ### What are the preferred and non-preferred array operations for updating the state?

      The below table represent preferred and non-preferred array operations for updating the component state.

      | Action    | Preferred            | Non-preferred              |
      | --------- | -------------------- | -------------------------- |
      | Adding    | concat, [...arr]     | push, unshift              |
      | Removing  | filter, slice        | pop, shift, splice         |
      | Replacing | map                  | splice, arr[i] = someValue |
      | sorting   | copying to new array | reverse, sort              |

      If you use Immer library then you can able to use all array methods without any problem.

**[⬆ Back to Top](#table-of-contents)**

262. ### What will happen by defining nested function components?

Technically it is possible to write nested function components but it is not suggested to write nested function definitions. Because it leads to unexpected bugs and performance issues.

**[⬆ Back to Top](#table-of-contents)**

263. ### Can I use keys for non-list items?

     Keys are primarily used for rendering list items but they are not just for list items. You can also use them React to distinguish components. By default, React uses order of the components in

**[⬆ Back to Top](#table-of-contents)**

264. ### What are the guidelines to be followed for writing reducers?

     There are two guidelines to be taken care while writing reducers in your code.
     1. Reducers must be pure without mutating the state. That means, same input always returns the same output. These reducers run during rendering time similar to state updater functions. So these functions should not send any requests, schedule time outs and any other side effects.

     2. Each action should describe a single user interaction even though there are multiple changes applied to data. For example, if you "reset" registration form which has many user input fields managed by a reducer, it is suggested to send one "reset" action instead of creating separate action for each fields. The proper ordering of actions should reflect the user interactions in the browser and it helps a lot for debugging purpose.

**[⬆ Back to Top](#table-of-contents)**

265. ### How does ReactJS work behind the scenes?

     ReactJS is a powerful JavaScript library for building user interfaces. While it appears simple on the surface, React performs a lot of complex operations behind the scenes to efficiently update the UI. Here's an overview of how it works internally:

     #### **1. Virtual DOM & Component Rendering**

     React doesn't manipulate the real DOM directly. Instead, it uses a **Virtual DOM** — a lightweight JavaScript representation of the UI.

     When a component renders (e.g., `<App />`):
     - React **executes the component function** (e.g., `App()`).
     - Hooks like `useState` are registered and tracked in order.
     - React builds a **Virtual DOM tree** from the returned JSX.
     - This virtual DOM is a **plain JS object** that describes the desired UI.

     This process ensures fast and efficient rendering before React decides how to update the real DOM.

     #### 2. **React Fiber Architecture**

     React’s core engine is called **Fiber**, introduced in React 16. Fiber is a reimplementation of the React reconciliation algorithm with the following capabilities:
     - Breaks rendering work into **units of work** (fiber nodes).
     - Enables **interruptible rendering** (important for responsiveness).
     - Supports **priority scheduling** and **concurrent rendering**.

     Each Fiber node represents a component and stores:
     - The component type (function/class).
     - Props, state, and effects.
     - Links to parent, child, and sibling fibers.

     #### 3. **Reconciliation (Diffing Algorithm)**

     When state or props change:
     - React re-executes the component to produce a new virtual DOM.
     - It **compares the new virtual DOM to the previous one** using an efficient diffing algorithm.
     - React determines the **minimal set of DOM changes** required.

     This process is known as **reconciliation**.

     #### 4. **Commit Phase (Real DOM Updates)**

     Once reconciliation is done:
     - React enters the **commit phase**.
     - It applies calculated changes to the **real DOM**.
     - It also runs side effects like `useEffect` or `useLayoutEffect`.

     This is the only time React interacts directly with the browser DOM.

     #### 5. **Hooks and State Management**

     With Hooks (like `useState`, `useEffect`):
     - React keeps an **internal list of hooks per component**.
     - Hooks are identified by their order in the function.
     - When state updates occur, React re-renders the component and re-runs the hooks in the same order.

     #### 6. **React Scheduler**

     React uses an internal **Scheduler** to control how updates are prioritized:
     - Urgent tasks like clicks and inputs are processed immediately.
     - Non-urgent tasks (like data fetching) can be delayed or paused.
     - This improves responsiveness and allows for **time slicing** in Concurrent Mode.

**[⬆ Back to Top](#table-of-contents)**

266. ### How is `useReducer` Different from `useState`?
     There are notable differences between `useState` and `useReducer` hooks.
     | Feature               | `useState`                           | `useReducer`                          |
     | --------------------- | ------------------------------------ | ------------------------------------- |
     | State complexity      | Simple (one variable or flat object) | Complex, multi-part or deeply nested  |
     | Update style          | Direct (e.g. `setState(x)`)          | Through actions (e.g. `dispatch({})`) |
     | Update logic          | In component                         | In reducer function                   |
     | Reusability & testing | Less reusable                        | Highly reusable & testable            |

**[⬆ Back to Top](#table-of-contents)**

267. ### What is useContext? What are the steps to follow for useContext?

     The `useContext` hook is a built-in React Hook that lets you access the value of a context inside a functional component without needing to wrap it in a <Context.Consumer> component.

     It helps you **avoid prop drilling** (passing props through multiple levels) by allowing components to access shared data like themes, authentication status, or user preferences.

     The usage of useContext involves three main steps:

     #### **Step 1 : Create the Context**

     Use `React.createContext()` to create a context object.

     ```jsx
     import React, { createContext } from "react";

     const ThemeContext = createContext(); // default value optional
     ```

     You typically export this so other components can import it.

     #### **Step 2: Provide the Context Value**

     Wrap your component tree (or a part of it) with the `Context.Provider` and pass a `value` prop.

     ```jsx
     function App() {
       return (
         <ThemeContext.Provider value="dark">
           <MyComponent />
         </ThemeContext.Provider>
       );
     }
     ```

     Now any component inside `<ThemeContext.Provider>` can access the context value.

     #### **Step 3: Consume the Context with** `**useContext**`

     In any functional component **inside the Provider**, use the `useContext` hook:

     ```jsx
     import { useContext } from "react";
     function MyComponent() {
       const theme = useContext(ThemeContext); // theme = "dark"
       return <p>Current Theme: {theme}</p>;
     }
     ```

**[⬆ Back to Top](#table-of-contents)**

268. ### What are the use cases of useContext hook?

     The `useContext` hook in React is used to share data across components without having to pass props manually through each level. Here are some common and effective use cases:
     1. **Theme Customization**  
        `useContext` can be used to manage application-wide themes, such as light and dark modes, ensuring consistent styling and enabling user-driven customization.
     2. **Localization and Internationalization**  
        It supports localization by providing translated strings or locale-specific content to components, adapting the application for users in different regions.
     3. **User Authentication and Session Management**  
        `useContext` allows global access to authentication status and user data. This enables conditional rendering of components and helps manage protected routes or user-specific UI elements.
     4. **Shared Modal or Sidebar Visibility**  
        It's ideal for managing the visibility of shared UI components like modals, drawers, or sidebars, especially when their state needs to be controlled from various parts of the app.
     5. **Combining with** `**useReducer**` **for Global State Management**  
        When combined with `useReducer`, `useContext` becomes a powerful tool for managing more complex global state logic. This pattern helps maintain cleaner, scalable state logic without introducing external libraries like Redux.
        Some of the common use cases of useContext are listed below,

**[⬆ Back to Top](#table-of-contents)**

269.  ### When to use client and server components?

      You can efficiently build nextjs application if you are aware about which part of the application needs to use client components and which other parts needs to use server components. The common cases of both client and server components are listed below:

      **Client components:**
      1. Whenever your need to add interactivity and event listeners such as onClick(), onChange(), etc to the pages
      2. If you need to use State and Lifecycle Effects like useState(), useReducer(), useEffect() etc.
      3. If there is a requirement to use browser-only APIs.
      4. If you need to implement custom hooks that depend on state, effects, or browser-only APIs.
      5. There are React Class components in the pages.

      **Server components:**
      1. If the component logic is about data fetching.
      2. If you need to access backend resources directly.
      3. When you need to keep sensitive information((access tokens, API keys, etc) ) on the server.
      4. If you want reduce client-side JavaScript and placing large dependencies on the server.

**[⬆ Back to Top](#table-of-contents)**

270. ### What are the differences between page router and app router in nextjs?

     Next.js provides two different routing systems: the **Page Router** (traditional) and the **App Router** (introduced in Next.js 13). The App Router is built on React Server Components and offers more powerful features for modern web applications.

     Here are the main differences between them:

     | Feature        | Page Router                                                        | App Router                                                                 |
     | -------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------------- |
     | Directory      | Uses `pages/` directory                                            | Uses `app/` directory                                                      |
     | Routing        | File-based routing with files like `pages/about.js`                | File-based routing with folders and special files like `app/about/page.js` |
     | Components     | All components are Client Components by default                    | All components are Server Components by default                            |
     | Layouts        | Custom `_app.js` and `_document.js` for shared layouts             | Native nested layouts using `layout.js` files                              |
     | Data Fetching  | Uses `getServerSideProps`, `getStaticProps`, and `getInitialProps` | Uses `async/await` in Server Components with native `fetch`                |
     | Loading States | Manual implementation required                                     | Built-in `loading.js` for streaming and suspense                           |
     | Error Handling | Custom `_error.js` page                                            | Built-in `error.js` for error boundaries at any level                      |
     | Streaming      | Limited support                                                    | Built-in support for streaming with Suspense                               |
     | Server Actions | Not available                                                      | Native support for server-side mutations                                   |
     | Metadata       | Using `Head` component from `next/head`                            | Native Metadata API with `metadata` object or `generateMetadata` function  |
     | Rendering      | SSR, SSG, ISR, and CSR                                             | SSR, SSG, ISR, CSR plus React Server Components                            |

     **Example of Page Router structure:**

     ```
     pages/
     ├── index.js          // Home page (/)
     ├── about.js          // About page (/about)
     ├── _app.js           // Custom App component
     ├── _document.js      // Custom Document
     └── posts/
         └── [id].js       // Dynamic route (/posts/:id)
     ```

     **Example of App Router structure:**

     ```
     app/
     ├── page.js           // Home page (/)
     ├── layout.js         // Root layout
     ├── loading.js        // Loading UI
     ├── error.js          // Error UI
     ├── about/
     │   └── page.js       // About page (/about)
     └── posts/
         └── [id]/
             └── page.js   // Dynamic route (/posts/:id)
     ```

     **Note:** The App Router is recommended for new Next.js applications as it provides better performance, simpler data fetching patterns, and improved developer experience with React Server Components.

**[⬆ Back to Top](#table-of-contents)**

271. ### Can you describe the useMemo() Hook?

     The `useMemo()` Hook in React is used to **optimize performance** by **memoizing the result of expensive calculations**. It ensures that a function is **only re-executed when its dependencies change**, preventing unnecessary computations on every re-render.

     #### Syntax

     ```js
     const memoizedValue = useMemo(() => computeExpensiveValue(arg), [dependencies]);
     ```

     - **`computeExpensiveValue`**:  
       A function that returns the computed result.

     - **`dependencies`**:  
       An array of values that, when changed, will cause the memoized function to re-run.

     If the dependencies haven’t changed since the last render, React returns the **cached result** instead of re-running the function.

     Let's exaplain the usage of `useMemo` hook with an example of user search and its respective filtered users list.

     #### Example: Memoizing a Filtered List

     ```javascript
     import React, { useState, useMemo } from "react";

     const users = [
       { id: 1, name: "Sudheer" },
       { id: 2, name: "Brendon" },
       { id: 3, name: "Charlie" },
       { id: 4, name: "Dary" },
       { id: 5, name: "Eden" },
     ];

     export default function UserSearch({ users }) {
       const [searchTerm, setSearchTerm] = useState("");
       const [counter, setCounter] = useState(0);

       // Memoize the filtered user list based on the search term
       const filteredUsers = useMemo(() => {
         console.log("Filtering users...");
         return users.filter((user) => user.name.toLowerCase().includes(searchTerm.toLowerCase()));
       }, [searchTerm]);

       return (
         <div>
           <h2>Counter: {counter}</h2>
           <button onClick={() => setCounter((prev) => prev + 1)}>Increment Counter</button>

           <h2>Search Users</h2>
           <input type="text" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Enter name" />

           <ul>
             {filteredUsers.map((user) => (
               <li key={user.id}>{user.name}</li>
             ))}
           </ul>
         </div>
       );
     }
     ```

     In the above example:
     - The filteredUsers list is only recomputed when searchTerm changes.
     - Pressing the "Increment Counter" button does not trigger the filtering logic again, as it's not a dependency.
     - The console will only log "Filtering users..." when the search term updates.

**[⬆ Back to Top](#table-of-contents)**

272. ### Can Hooks be used in class components?
     No, Hooks cannot be used inside class components. They are specially designed for function components. This is because hooks depend on the sequence in which they are called during a component’s render, something that's only guaranteed in functional components. However, both class and function components can coexist in the same application.

**[⬆ Back to Top](#table-of-contents)**

273. ### What is an updater function? Should an updater function be used in all cases?

     An **updater function** is a form of `setState` where you pass a **function** instead of a direct value. This function receives the **previous state** as an argument and returns the **next state**.

     The updater function expression looks like below,

     ```js
     setCount((prevCount) => prevCount + 1); // Safe and predictable
     ```

     Here, `prevCount => prevCount + 1` is the updater function.

     In the React community, there's often a recommendation to use updater functions when updating state that depends on its previous value. This helps prevent unexpected behaviors that can arise from working with outdated or "stale" state.

     While using an updater function is a good habit, it's not always necessary. In most cases, React batches updates and ensures that the state is up-to-date at the beginning of the event handler, so you typically don’t run into stale state issues during a single synchronous event.
     However, if you’re doing multiple updates to the same state variable within a single handler, using the updater form ensures that each update correctly uses the latest state value, rather than a potentially outdated one.

     **Example: Multiple Updates in One Handler**

     ```js
     function handleCount() {
       setCounter((a) => a + 1);
       setCounter((a) => a + 1);
       setCounter((a) => a + 1);
     }
     ```

     In this example, `a => a + 1` is an **updater function**. React queues these updater functions and applies them sequentially, each using the most recent state value. As a result, the counter will correctly increment by 3.

     In many cases, such as setting state based on user input or assigning static values, you don’t need the updater function:

     ```js
     setName("Sudheer");
     ```

**[⬆ Back to Top](#table-of-contents)**

274. ### Can useState take a function as an initial value?

     Yes, `useState` can take a function as an initial value, and this is a useful feature in React called **lazy initialization**. This function is also known as **initializer function**.

     When you call useState(initialValue), you normally pass in a value directly:

     ```js
     const [count, setCount] = useState(0); // initial value is 0
     ```

     But if calculating that initial value is expensive or involves logic, you can pass a function that returns the value:

     ```js
     const [count, setCount] = useState(() => {
       // This function only runs once — when the component first renders
       return expensiveComputation();
     });
     ```

     This function avoids doing heavy computation on every render. If you don't use this function form and invokes it directly, the function will run everytime the component renders and impact the performance.
     For example, the below usage is not recommended.

     ```js
     const [count, setCount] = useState(expensiveComputation());
     ```

**[⬆ Back to Top](#table-of-contents)**

275.  ### What types of values can `useState` hold?

           The `useState` hook accepts different types of values.

           *   Primitives: `number`, `string`, `boolean`
           *   Arrays
           *   Objects
           *   Functions
           *   `null` or `undefined`

           But you needs to be cautious with **reference types (objects/arrays)** because React compares old and new values **by reference**, so direct mutations won't trigger a re-render.
           For example, the correct and wrong ways of state updates as shown below,
           ```js
           user.name = "Sudheer"; //wrong way
           setUser(prev => ({ ...prev, name: 'Sudheer' })); //correct way
           ```

      **[⬆ Back to Top](#table-of-contents)**

276.  ### What happens if you call `useState` conditionally?

      As per rules of React Hooks, hooks must be called unconditionally. For example, if you conditionally call it:

      ```js
      if (someCondition) {
        const [state, setState] = useState(0);
      }
      ```

      React will throw a runtime error because it **relies on the order of Hook calls**, and conditional logic breaks that order.

**[⬆ Back to Top](#table-of-contents)**

277.  ### Is useState Synchronous or Asynchronous?

           The `useState` hook is synchronous, but state updates are asynchronous. When you call `useState()`, it runs synchronously and returns the state variable and setter function as tuple.
           ```js
           const [count, setCount] = useState(0);
           ```
           This happens immediately during rendering.
           However, the state update function (**setState**) is asynchronous in the sense that it doesn't update the state immediately.
           React **batches** updates and applies them before the next render. You won’t see the updated value immediately after calling `setState`.

           **Example:**
           ```js
           const [count, setCount] = useState(0);

           function handleClick() {
             setCount(count + 1);
             console.log(count); // ❗️Still logs the old value
           }
           ```
           The > `console.log(count)` prints the **old value**, because the update hasn’t happened yet.

           To see the updated state value, you can use `useEffect()` hook. It runs **after the component has re-rendered.**  By the time `useEffect` runs:

              *   The component has been updated.
              *   The **state contains the new value**.

              ```js
              import React, { useState, useEffect } from 'react';

              function Counter() {
              const [count, setCount] = useState(0);

              const handleClick = () => {
              setCount(count + 1);
              console.log('Clicked count (old):', count); // Old value
              };

              useEffect(() => {
              console.log('Updated count:', count); // New value
              }, [count]); // Only runs when `count` changes

              return <button onClick={handleClick}>Count: {count}</button>;
              }
              ```

      **[⬆ Back to Top](#table-of-contents)**

278.  ### Can you explain how useState works internally?

      React’s hooks, including `useState`, rely on some internal machinery that keeps track of state **per component** and **per hook call** during rendering. Here's a simplified explanation of the internal mechanics:

      #### 1. **Hook List / Linked List**
      - React maintains a linked list or array of "hook states" for each component.
      - When a component renders, React keeps track of which hook it is currently processing via a cursor/index.
      - Each call to `useState()` corresponds to one "slot" in this list.

      #### 2. **State Storage**
      - Each slot stores:
      - The current state value.
      - A queue of pending state updates.

      #### 3. **Initial Render**
      - When the component first renders, React:
      - Creates a new slot for `useState` with the initial state (e.g., `0`).
      - Returns `[state, updaterFunction]`.

      #### 4. **Updater Function**
      - The updater function (`setCount`) is a closure that, when called:
      - Enqueues a state update to React's internal queue.
      - Schedules a re-render of the component.

      #### 5. **Re-render and State Update**
      - On the next render:
      - React processes all queued updates for each hook slot.
      - Updates the stored state value accordingly.
      - Returns the new state to the component.

      #### 6. **Important: Hook Order**
      - Hooks must be called in the same order on every render so React can match hook calls to their internal slots.
      - That’s why you can’t call hooks conditionally.

      The pseudocode for internal implementation of `useState` looks like below,

      ```js
      let hookIndex = 0;
      const hooks = [];

      function useState(initialValue) {
        const currentIndex = hookIndex;

        if (!hooks[currentIndex]) {
          // First render: initialize state
          hooks[currentIndex] = {
            state: initialValue,
            queue: [],
          };
        }

        const hook = hooks[currentIndex];

        // Process queued updates
        hook.queue.forEach((update) => {
          hook.state = update(hook.state);
        });
        hook.queue = [];

        // Define updater function
        function setState(action) {
          // action can be new state or function(state) => new state
          hook.queue.push(typeof action === "function" ? action : () => action);
          scheduleRender(); // triggers React re-render
        }

        hookIndex++;
        return [hook.state, setState];
      }
      ```

**[⬆ Back to Top](#table-of-contents)**

279. ### What is `useReducer`? Why do you use useReducer?

     The `useReducer` hook is a React hook used to manage **complex state logic** inside **functional components**. It is conceptually similar to **Redux**. i.e, Instead of directly updating state like with `useState`, you **dispatch an action** to a **reducer function**, and the reducer returns the new state.

     The `useReducer` hook takes three arguments:

     ```js
     const [state, dispatch] = useReducer(reducer, initialState, initFunction);
     ```

     - `**reducer**`: A function `(state, action) => newState` that handles how state should change based on the action.
     - `**initialState**`: The starting state.
     - `**dispatch**`: A function you call to trigger an update by passing an action.

     The `useReducer` hook is used when:
     - The **state is complex**, such as nested structures or multiple related values.
     - State updates depend on the **previous state** and **logic**.
     - You want to **separate state update logic** from UI code to make it cleaner and testable.
     - You’re managing features like:
       - Forms
       - Wizards / Multi-step flows
       - Undo/Redo functionality
       - Shopping cart logic
       - Toggle & conditional UI logic

**[⬆ Back to Top](#table-of-contents)**

280. ### How does `useReducer` works? Explain with an example

     The `useReducer` hooks works similarly to Redux, where:
     - You define a **reducer function** to handle state transitions.
     - You dispatch actions to update the state.

     **Counter Example with Increment, Decrement, and Reset:**
     1. Reducer function:

        Define a counter reducer function that takes the current state and an action object with a type, and returns a new state based on that type.

        ```js
        function counterReducer(state, action) {
          switch (action.type) {
            case "increment":
              return { count: state.count + 1 };
            case "decrement":
              return { count: state.count - 1 };
            case "reset":
              return { count: 0 };
            default:
              return state;
          }
        }
        ```

     2. Using `useReducer`:
        Invoke `useReducer` with above reducer function along with initial state. Thereafter, you can attach dispatch actions for respective button handlers.

     ```js
     import React, { useReducer } from "react";

     function Counter() {
       const initialState = { count: 0 };
       const [state, dispatch] = useReducer(counterReducer, initialState);

       return (
         <div style={{ textAlign: "center" }}>
           <h2>Count: {state.count}</h2>
           <button onClick={() => dispatch({ type: "increment" })}>Increment</button>
           <button onClick={() => dispatch({ type: "decrement" })}>Decrement</button>
           <button onClick={() => dispatch({ type: "reset" })}>Reset</button>
         </div>
       );
     }

     export default Counter;
     ```

     Once the new state has been returned, React re-renders the component with the updated `state.count`.

**[⬆ Back to Top](#table-of-contents)**

281. ### Can you combine **useReducer** with **useContext**?

     Yes, it's common to combine **useReducer** with **useContext** to build a lightweight state management system similar to Redux:

     ```js
     const AppContext = React.createContext();

     function AppProvider({ children }) {
       const [state, dispatch] = useReducer(reducer, initialState);
       return <AppContext.Provider value={{ state, dispatch }}>{children}</AppContext.Provider>;
     }
     ```

**[⬆ Back to Top](#table-of-contents)**

282. ### Can you dispatch multiple actions in a row with useReducer?

     Yes, you can dispatch multiple actions in a row using `useReducer` but not directly in one call. You'd have to call dispatch multiple times or create a composite action in your reducer that performs multiple updates based on the action type.

     **Example: Dispatching Multiple Actions**
     You can define a custom function with dispatching actions one by one.

     ```js
     function handleMultipleActions(dispatch) {
       dispatch({ type: "increment" });
       dispatch({ type: "increment" });
       dispatch({ type: "reset" });
     }
     ```

     After that, you need to invoke it through event handler

     ```js
     <button onClick={() => handleMultipleActions(dispatch)}>Run Multiple Actions</button>
     ```

     **Note:** You can also define a custom action type If you want multiple state changes to be handled in one reducer call.

     ```js
     case 'increment_twice':
       return { count: state.count + 2 };
     ```

     Then dispatch

     ```js
     dispatch({ type: "increment_twice" });
     ```

**[⬆ Back to Top](#table-of-contents)**

283. ### Is dispatch from useReducer asynchronous and does it update state immediately?

     The `dispatch` function returned by `useReducer` is **not asynchronous** — it is a **synchronous** function call. When you call `dispatch(action)`, React **synchronously** invokes your reducer with the current state and the action, computes the new state, and **schedules a re-render**. However, the **state variable does not update immediately** within the same render cycle. The updated state is only available in the **next render**.

     This behavior is similar to `useState`'s `setState` — React **batches** state updates for performance optimization, meaning the component does not re-render immediately after each `dispatch` call. Instead, React processes all dispatched actions and re-renders once with the final state.

     #### Key Points
     1. **`dispatch` is synchronous:** The reducer runs immediately when `dispatch` is called.
     2. **State update is not immediate in the current render:** The state variable still holds the old value until the next render.
     3. **React batches updates:** Multiple `dispatch` calls within the same event handler result in a single re-render.
     4. **Reducer is a pure function:** It computes the new state without side effects.

     #### Example demonstrating that state does not update immediately

     ```jsx
     import React, { useReducer } from "react";

     function reducer(state, action) {
       switch (action.type) {
         case "increment":
           return { count: state.count + 1 };
         default:
           return state;
       }
     }

     function Counter() {
       const [state, dispatch] = useReducer(reducer, { count: 0 });

       const handleClick = () => {
         dispatch({ type: "increment" });
         console.log(state.count); // Still logs the OLD value (e.g., 0), not 1
         dispatch({ type: "increment" });
         console.log(state.count); // Still logs the OLD value (e.g., 0), not 2
       };

       // After re-render, state.count will be 2 (both dispatches are processed)
       return (
         <div>
           <p>Count: {state.count}</p>
           <button onClick={handleClick}>Increment Twice</button>
         </div>
       );
     }
     ```

     In the above example, even though `dispatch` is called twice, `state.count` still reflects the **previous** value inside the event handler. React batches both dispatches and re-renders the component **once** with `count: 2`.

     #### How to read updated state after dispatch

     If you need the updated value right after dispatching, you have several options:
     1. **Use `useEffect` to react to state changes:**

        ```jsx
        useEffect(() => {
          console.log("Updated count:", state.count);
        }, [state.count]);
        ```

     2. **Compute the next state manually:**

        ```jsx
        const handleClick = () => {
          const nextState = reducer(state, { type: "increment" });
          console.log("Next state will be:", nextState.count);
          dispatch({ type: "increment" });
        };
        ```

     3. **Use `useRef` to track the latest state:**
        ```jsx
        const stateRef = useRef(state);
        useEffect(() => {
          stateRef.current = state;
        }, [state]);
        ```

     **Note:** This behavior is by design in React. The `dispatch` function itself has a **stable identity** (it doesn't change between re-renders), which makes it safe to omit from `useEffect` dependency arrays.

**[⬆ Back to Top](#table-of-contents)**

284. ### How does useContext works? Explain with an example

     The `useContext` hook can be used for authentication state management across multiple components and pages in a React application.

     Let's build a simple authentication flow with:
     - **Login and Logout buttons**
     - Global `AuthContext` to share state
     - Components that can **access and update** auth status

     **1. Create the Auth Context:**

     You can define `AuthProvider` which holds and provides `user`, `login()`, and `logout()` via context.

     ```js
     // AuthContext.js
     import React, { createContext, useContext, useState } from "react";

     const AuthContext = createContext();

     export function AuthProvider({ children }) {
       const [user, setUser] = useState(null);

       const login = (username) => setUser({ name: username });
       const logout = () => setUser(null);

       return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
     }

     // Custom hook for cleaner usage
     export const useAuth = () => useContext(AuthContext);
     ```

     **2. Wrap Your App with the Provider:**

     Wrap the above created provider in main `App.js` file

     ```js
     // App.js
     import React from "react";
     import { AuthProvider } from "./AuthContext";
     import HomePage from "./HomePage";
     import Dashboard from "./Dashboard";

     function App() {
       return (
         <AuthProvider>
           <HomePage />
           <Dashboard />
         </AuthProvider>
       );
     }

     export default App;
     ```

     **3. Home page with login:**
     Read or access user and login details through custom useAuth hook and use it inside home page.

     ```js
     // HomePage.js
     import React from "react";
     import { useAuth } from "./AuthContext";

     function HomePage() {
       const { user, login } = useAuth();

       return (
         <div>
           <h1>Home</h1>
           {user ? <p>Welcome back, {user.name}!</p> : <button onClick={() => login("Alice")}>Login</button>}
         </div>
       );
     }

     export default HomePage;
     ```

     **4. Dashboard with logout:**
     Read or access user and logout details from `useAuth` custom hook and use it inside dashboard page.

     ```js
     // Dashboard.js
     import React from "react";
     import { useAuth } from "./AuthContext";

     function Dashboard() {
       const { user, logout } = useAuth();

       if (!user) {
         return <p>Please login to view the dashboard.</p>;
       }

       return (
         <div>
           <h2>Dashboard</h2>
           <p>Logged in as: {user.name}</p>
           <button onClick={logout}>Logout</button>
         </div>
       );
     }

     export default Dashboard;
     ```

**[⬆ Back to Top](#table-of-contents)**

285. ### Can You Use Multiple Contexts in One Component?

     Yes, it is possible. You can use multiple contexts inside the same component by calling useContext multiple times, once for each context.

     It can be achieved with below steps,
     - Create multiple contexts using `createContext()`.
     - Wrap your component tree with multiple `<Provider>`s.
     - Call `useContext()` separately for each context in the same component.

     **Example: Using `ThemeContext` and `UserContext` Together**

     ```js
     import React, { createContext, useContext } from "react";

     // Step 1: Create two contexts
     const ThemeContext = createContext();
     const UserContext = createContext();

     function Dashboard() {
       // Step 2: Use both contexts
       const theme = useContext(ThemeContext);
       const user = useContext(UserContext);

       return (
         <div style={{ background: theme === "dark" ? "#333" : "#fff" }}>
           <h1>Welcome, {user.name}</h1>
           <p>Current theme: {theme}</p>
         </div>
       );
     }

     // Step 3: Provide both contexts
     function App() {
       return (
         <ThemeContext.Provider value="dark">
           <UserContext.Provider value={{ name: "Sudheer" }}>
             <Dashboard />
           </UserContext.Provider>
         </ThemeContext.Provider>
       );
     }

     export default App;
     ```

**[⬆ Back to Top](#table-of-contents)**

286. ### What's a common pitfall when using useContext with objects?

     A **common pitfall** when using `useContext` with objects is **triggering unnecessary re-renders** across all consuming components — even when only part of the context value changes.

     When you provide an object as the context value, React compares the entire object reference. If the object changes (even slightly), React assumes the whole context has changed, and **all components using** `useContext(MyContext)` **will re-render**, regardless of whether they use the part that changed.

     **Example:**

     ```js
     const MyContext = React.createContext();

     function MyProvider({ children }) {
       const [user, setUser] = useState(null);
       const [theme, setTheme] = useState("light");

       // This causes all consumers to re-render on any state change
       const contextValue = { user, setUser, theme, setTheme };

       return <MyContext.Provider value={contextValue}>{children}</MyContext.Provider>;
     }
     ```

     In this case, a change in `theme` will also trigger a re-render in components that only care about `user`.

     This issue can be fixed in two ways,

     **1. Split Contexts**  
     Create separate contexts for unrelated pieces of state:

     ```jsx
     const UserContext = React.createContext();
     const ThemeContext = React.createContext();
     ```

     **2. Memoize Context Value**  
     Use `useMemo` to prevent unnecessary re-renders:

     ```jsx
     const contextValue = useMemo(() => ({ user, setUser, theme, setTheme }), [user, theme]);
     ```

     However, this only helps if the object structure and dependencies are well controlled.

**[⬆ Back to Top](#table-of-contents)**

287. ### What would the context value be for no matching provider?

     When a component calls `useContext(SomeContext)` but **no matching** `<SomeContext.Provider>` **is present higher up in the component tree**, the **default value** passed to `React.createContext(defaultValue)` is returned.

     ```js
     const ThemeContext = React.createContext("light"); // 'light' is the default value

     function ThemedComponent() {
       const theme = useContext(ThemeContext);
       return <div>Current theme: {theme}</div>;
     }

     // No ThemeContext.Provider anywhere in the tree
     ```

     In this case, `theme` will be 'light'. It's the default value you provided when you created the context.

     **Note:** If you don’t specify a default value, the context value will be undefined when used without a provider:

     ```jsx
     const AuthContext = React.createContext(); // No default

     function Profile() {
       const auth = useContext(AuthContext);
       // auth will be undefined if there's no AuthContext.Provider
     }
     ```

**[⬆ Back to Top](#table-of-contents)**

288. ### How do reactive dependencies in the useEffect dependency array affect its execution behavior?

     The `useEffect` hook accepts an optional dependencies argument that accepts an array of reactive values. The **dependency array** determines **when** the effect runs. i.e, It makes `useEffect` _reactive_ to changes in specified values.

     #### **How Dependency Array Affects Behavior**
     1. **Empty Dependency Array:** `**[]**`

     ```css
     useEffect(() => {
       // runs once after the initial render
     }, []);
     ```

     - Effect runs **only once** (like `componentDidMount`).
     - Ignores all state/prop changes.
     2. **With Specific Dependencies:** `**[count, user]**`

     ```css
     useEffect(() => {
       // runs after initial render
       // AND whenever `count` or `user` changes
     }, [count, user]);
     ```

     - Effect runs on **first render**, and
     - Again **every time** any dependency value changes.
     3. **No Dependency Array (Omitted)**

        ```css
        useEffect(() => {
          // runs after **every** render
        });
        ```

        - Effect runs after **every render**, regardless of what changed.
        - Can lead to **performance issues** if not used carefully.

     React uses shallow comparison of the dependencies. If any value has changed (!==), the effect will re-run.

     **Note:** This hook works well when dependencies are primitives or memoized objects/functions.

**[⬆ Back to Top](#table-of-contents)**

289. ### When and how often does React invoke the setup and cleanup functions inside a useEffect hook?
     1. **Setup Function Execution (`useEffect`)**

        The setup function (or the main function) you pass to `useEffect` runs at specific points:
        1. **After the component is mounted** (if the dependency array is empty `[]`)
        2. **After every render** (if no dependency array is provided)
        3. **After a dependency value changes** (if the dependency array contains variables)

     2. **Cleanup Function Execution (Returned function from `useEffect`)**

        The cleanup function is called **before the effect is re-executed** and when the component **unmounts**.

**[⬆ Back to Top](#table-of-contents)**

290.  ### What happens if you return a Promise from useEffect??

            You should NOT return a Promise from useEffect. React expects the function passed to useEffect to return either nothing (undefined) or a cleanup function (synchronous function). i.e, It does not expect or handle a returned Promise. If you still return a Promise, React will ignore it silently, and it may lead to bugs or warnings in strict mode.

            **Incorrect:**
            ```js
            useEffect(async () => {
              await fetchData(); // ❌ useEffect shouldn't be async
            }, []);
            ```
            **Correct:**
            ```jsx
            useEffect(() => {
              const fetchData = async () => {
                const res = await fetch('/api');
                const data = await res.json();
                setData(data);
              };

              fetchData();
            }, []);
            ```

      **[⬆ Back to Top](#table-of-contents)**

291.  ### Can you have multiple useEffect hooks in a single component?

      Yes, multiple useEffect hooks are allowed and recommended when you want to separate concerns.

      ```jsx
      useEffect(() => {
        // Handles API fetch
      }, []);

      useEffect(() => {
        // Handles event listeners
      }, []);
      ```

      Each effect runs independently and helps make code modular and easier to debug.

**[⬆ Back to Top](#table-of-contents)**

291.  ### How to prevent infinite loops with useEffect?

              Infinite loops happen when the effect updates state that’s listed in its own dependency array, which causes the effect to re-run, updating state again and so on.

              **Infinite loop scenario:**
              ```js
              useEffect(() => {
                setCount(count + 1);
              }, [count]); // Triggers again every time count updates
              ```
              You need to ensure that setState calls do not depend on values that cause the effect to rerun, or isolate them with a guard.
              ```js
              useEffect(() => {
                if (count < 5) {
                  setCount(count + 1);
                }
              }, [count]);
              ```

      **[⬆ Back to Top](#table-of-contents)**

292.  ### What are the usecases of useLayoutEffect?

      You need to use `useLayoutEffect` when your effect **must run before the browser paints**, such as:
      - **Reading layout measurements** (e.g., element size, scroll position)
      - **Synchronously applying DOM styles** to prevent visual flicker
      - **Animating layout or transitions**
      - **Integrating with third-party libraries** that require DOM manipulation

      If there's no visual or layout dependency, prefer `useEffect` — it's more performance-friendly.

      ```js
      useLayoutEffect(() => {
        const width = divRef.current.offsetWidth;
        if (width < 400) {
          divRef.current.style.background = "blue"; // prevents flicker
        }
      }, []);
      ```

**[⬆ Back to Top](#table-of-contents)**

293. ### How does useLayoutEffect work during server-side rendering (SSR)?

     The `useLayoutEffect` hook does **not run on the server**, because there is no DOM. React issues a warning in server environments like Next.js if `useLayoutEffect` is used directly.

     This can be mitigated using a conditional polyfill:

     ```jsx
     const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;
     ```

     i.e, Use `useIsomorphicLayoutEffect` in components that render both on client and server.

**[⬆ Back to Top](#table-of-contents)**

294. ### What happens if you use useLayoutEffect for non-layout logic?

     Using `useLayoutEffect` for logic **unrelated to layout or visual DOM changes** (such as logging, data fetching, or analytics) is **not recommended**. It can lead to **performance issues** or even unexpected behavior.

     **Example: Anti-pattern**

     ```js
     useLayoutEffect(() => {
       console.log("Tracking analytics");
       fetch("/log-page-view");
     }, []);
     ```

     The above usage delays the paint of the UI just to send a network request, which could (and should) be done after paint using useEffect.

**[⬆ Back to Top](#table-of-contents)**

295. ### How does useLayoutEffect cause layout thrashing?

     The `useLayoutEffect` can **cause layout thrashing** when you **repeatedly read and write to the DOM** in ways that force the browser to recalculate layout multiple times per frame. This is because `useLayoutEffect` runs _before the browser paints_, these reflows happen _synchronously_, blocking rendering and degrading performance.

     **Example:**

     ```js
     function ThrashingComponent() {
       const ref = useRef();

       useLayoutEffect(() => {
         const height = ref.current.offsetHeight; //Read
         ref.current.style.height = height + 20 + "px"; //Write
         const newHeight = ref.current.offsetHeight; //Read again — forces reflow
       }, []);

       return <div ref={ref}>Hello</div>;
     }
     ```

     In the above code, each read/write cycle triggers synchronous reflows, blocking the main thread and delays UI rendering.

     This issue can be avoided by batching your DOM reads and writes and prevent unnecessary reads after writes.

**[⬆ Back to Top](#table-of-contents)**

296. ### How Do You Use useRef to Access a DOM Element in React? Give an example.

     The `useRef` hook is commonly used in React to directly reference and interact with DOM elements — like focusing an input, scrolling to a section, or controlling media elements.

     When you assign a ref to a DOM element using useRef, React gives you access to the underlying DOM node via the .current property of the ref object.

     **Example: Focus an input**

     ```js
     import React, { useRef } from "react";

     function FocusInput() {
       const inputRef = useRef(null); // create the ref

       const handleFocus = () => {
         inputRef.current.focus(); // access DOM element and focus it
       };

       return (
         <div>
           <input type="text" ref={inputRef} />
           <button onClick={handleFocus}>Focus the input</button>
         </div>
       );
     }
     ```

     **Note:** The DOM reference is only available **after the component has mounted** — typically accessed in `useEffect` or event handlers.

**[⬆ Back to Top](#table-of-contents)**

297.  ### Can you use useRef to persist values across renders??

              Yes, you can use `useRef` to persist values across renders in React. Unlike `useState`, changing `.current` does not cause re-renders, but the value is preserved across renders.

              **Example:**
              ```js
              function Timer() {
                const renderCount = useRef(0);
                useEffect(() => {
                  renderCount.current++;
                  console.log("Render count:", renderCount.current);
                });

                return <div>Check console for render count.</div>;
              }
              ```

      **[⬆ Back to Top](#table-of-contents)**

298.  ### Can useRef be used to store previous values?
      Yes, `useRef` is a common pattern when you want to compare current and previous props or state without causing re-renders.
      **Example: Storing previous state value**
      ```js
      import { useEffect, useRef, useState } from "react";

      function PreviousValueExample() {
        const [count, setCount] = useState(0);
        const prevCountRef = useRef();

        useEffect(() => {
          prevCountRef.current = count;
        }, [count]);

        const prevCount = prevCountRef.current;

        return (
          <div>
            <p>Current: {count}</p>
            <p>Previous: {prevCount}</p>
            <button onClick={() => setCount((c) => c + 1)}>Increment</button>
          </div>
        );
      }
      ```

**[⬆ Back to Top](#table-of-contents)**

299. ### Is it possible to access a ref in the render method?
     Yes, you can access a ref in the render method, but what you get from it depends on how you're using the ref and when in the component lifecycle you're rendering.
     For example, when using ref to access a DOM node (e.g., divRef.current), it's not immediately available on the first render.
     ```js
     const divRef = useRef(null);

     console.log(divRef.current); // ❌ null on initial render
     return <div ref={divRef}>Hello</div>;
     ```

**[⬆ Back to Top](#table-of-contents)**

300. ### What are the common usecases of useRef hook?
     Some of the common cases are:
     - Automatically focus an input when a component mounts.
     - Scroll to a specific element.
     - Measure element dimensions (`offsetWidth`, `clientHeight`).
     - Control video/audio playback.
     - Integrate with non-React libraries (like D3 or jQuery).

**[⬆ Back to Top](#table-of-contents)**

301. ### What is useImperativeHandle Hook? Give an example.

     `useImperativeHandle` is a React Hook that allows a **child component** to expose **custom functions or properties** to its **parent component**, when using `ref`.
     It is typically used with `forwardRef` and is very useful in cases like **modals**, **dialogs**, **custom inputs**, etc., where the parent needs to **control behavior imperatively** (e.g., open, close, reset).

     **Example: Dialog component**

     ```js
     import React, { useRef, useState, useImperativeHandle, forwardRef } from "react";
     import "./Dialog.css";

     const Dialog = forwardRef((props, ref) => {
       const [isOpen, setIsOpen] = useState(false);
       const [formData, setFormData] = useState("");

       useImperativeHandle(ref, () => ({
         open: () => setIsOpen(true),
         close: () => setIsOpen(false),
         reset: () => setFormData(""),
       }));

       if (!isOpen) return null;

       return (
         <div className="dialog">
           <h2>Dialog</h2>
           <input type="text" value={formData} placeholder="Type something..." onChange={(e) => setFormData(e.target.value)} />
           <br />
           <button onClick={() => setIsOpen(false)}>Close</button>
         </div>
       );
     });

     function Parent() {
       const dialogRef = useRef();

       return (
         <div>
           <h1>useImperativeHandle Dialog Example</h1>
           <button onClick={() => dialogRef.current.open()}>Open Dialog</button>
           <button onClick={() => dialogRef.current.reset()}>Reset Dialog</button>
           <button onClick={() => dialogRef.current.close()}>Close Dialog</button>

           <Dialog ref={dialogRef} />
         </div>
       );
     }

     export default Parent;
     ```

**[⬆ Back to Top](#table-of-contents)**

302. ### When should you use useImperativeHandle?

     The useImperativeHandler hook will be used in below cases:
     - You want to expose **imperative methods** from a child component
       - Custom input controls exposing `focus`, `clear`, or `validate` methods
       - Modal components exposing `open()` and `close()` methods
       - Scroll containers exposing `scrollToTop()` or `scrollToBottom()` methods
     - You want to **hide internal implementation** but provide controlled external access.
     - You're building **reusable component libraries** (e.g., inputs, modals, form controls).

**[⬆ Back to Top](#table-of-contents)**

303. ### Is that possible to use useImperativeHandle without forwardRef?
     **No.** `useImperativeHandle` only works when the component is wrapped in `forwardRef`. It's the combination that allows parent components to use a `ref` on a function component.

**[⬆ Back to Top](#table-of-contents)**

304. ### How is useMemo different from useCallback?

     The following table compares both useMemo and useCallback:

     | Feature                 | `useMemo`                                       | `useCallback`                                   |
     | ----------------------- | ----------------------------------------------- | ----------------------------------------------- |
     | **Purpose**             | Memoizes the **result of a computation**        | Memoizes a **function reference**               |
     | **Returns**             | A **value** (e.g., result of a function)        | A **function**                                  |
     | **Usage**               | `useMemo(() => computeValue(), [deps])`         | `useCallback(() => doSomething(), [deps])`      |
     | **Primary Use Case**    | Avoid expensive recalculations                  | Prevent unnecessary re-creations of functions   |
     | **Common Scenario**     | Filtering, sorting, calculating derived data    | Passing callbacks to child components           |
     | **When It's Useful**    | When the value is expensive to compute          | When referential equality matters (e.g., props) |
     | **Recomputed When**     | Dependencies change                             | Dependencies change                             |
     | **Returned Value Type** | Any (number, object, array, etc.)               | Always a function                               |
     | **Overhead**            | Slight (evaluates a function and caches result) | Slight (caches a function reference)            |

**[⬆ Back to Top](#table-of-contents)**

305. ### Does useMemo prevent re-rendering of child components?

     The `useMemo` hook **does not directly prevent re-rendering of child components**. Its main purpose is to memoize the result of an expensive computation so that it doesn’t get recalculated unless its dependencies change. While this can improve performance, it doesn’t inherently control whether a child component re-renders.

     However, `useMemo` **can help prevent re-renders** when the memoized value is passed as a prop to a child component that is wrapped in `React.memo`. In that case, if the memoized value doesn’t change between renders (i.e., it has the same reference), React.memo can skip re-rendering the child. So, while `useMemo` doesn’t stop renders on its own, it **works in combination** with tools like `React.memo` to optimize rendering behavior.

**[⬆ Back to Top](#table-of-contents)**

306. ### What is `useCallback` and why is it used?

     The `useCallback` is a React Hook used to memoize **function definitions** between renders. It returns the same function reference unless its dependencies change. This is especially useful when passing callbacks to optimized child components (e.g. those wrapped in `React.memo`) to prevent unnecessary re-renders.

     **Example:**

     ```css
     const handleClick = useCallback(() => {
       console.log('Button clicked');
     }, []);
     ```

     Without `useCallback`, a new function is created on every render, potentially causing child components to re-render unnecessarily.

**[⬆ Back to Top](#table-of-contents)**

307. ### What are Custom React Hooks, and How Can You Develop One?

     **Custom Hooks** in React are JavaScript functions that allow you to **extract and reuse component logic** using React’s built-in Hooks like `useState`, `useEffect`, etc.

     They start with the word **"use"** and let you encapsulate logic that multiple components might share—such as fetching data, handling forms, or managing timers—without repeating code.

     Let's explain the custom hook usage with `useFetchData` example. The `useFetchData` custom Hook is a reusable function in React that simplifies the process of fetching data from an API. It encapsulates common logic such as initiating the fetch request, managing loading and error states, and storing the fetched data. By using built-in Hooks like `useState` and `useEffect`, `useFetchData` provides a clean interface that returns the `data`, `loading`, and `error` values, which can be directly used in components.

     ```jsx
     import { useState, useEffect } from "react";

     function useFetchData(url) {
       const [data, setData] = useState(null); // Holds the response
       const [loading, setLoading] = useState(true); // Loading state
       const [error, setError] = useState(null); // Error state

       useEffect(() => {
         let isMounted = true; // Prevent setting state on unmounted component
         setLoading(true);

         fetch(url)
           .then((response) => {
             if (!response.ok) throw new Error("Network response was not ok");
             return response.json();
           })
           .then((json) => {
             if (isMounted) {
               setData(json);
               setLoading(false);
             }
           })
           .catch((err) => {
             if (isMounted) {
               setError(err.message);
               setLoading(false);
             }
           });

         return () => {
           isMounted = false; // Clean-up function to avoid memory leaks
         };
       }, [url]);

       return { data, loading, error };
     }
     ```

     The above custom hook can be used to retrieve users data for `AuthorList`, `ReviewerList` components.

     **Example: AuthorList component**

     ```jsx
     function AuthorList() {
       const { data, loading, error } = useFetchData("https://api.example.com/authors");

       if (loading) return <p>Loading authors...</p>;
       if (error) return <p>Error: {error}</p>;

       return (
         <ul>
           {data.map((author) => (
             <li key={author.id}>{author.name}</li>
           ))}
         </ul>
       );
     }
     ```

     Some of the benefits of custom hooks are:
     - Promotes **code reuse**
     - Keeps components **clean and focused**
     - Makes complex logic **easier to test and maintain**

**[⬆ Back to Top](#table-of-contents)**

309. ### How does React Fiber works? Explain in detail.

     React Fiber is the **core engine** that enables advanced features like **concurrent rendering**, **prioritization**, and **interruptibility** in React. Here's how it works:

     ### 1. **Fiber Tree Structure**

     Each component in your app is represented by a **Fiber node** in a tree structure. A Fiber node contains:
     - Component type
     - Props & state
     - Pointers to parent, child, and sibling nodes
     - Effect tags to track changes (e.g., update, placement)
     - This forms the **Fiber Tree**, a data structure React uses instead of the traditional call stack.

     ### 2. **Two Phases of Rendering**

     #### **A. Render Phase (work-in-progress)**
     - React builds a **work-in-progress Fiber tree**.
     - It walks through each component (begin phase), calculates what needs to change, and collects side effects (complete phase).
     - This phase is **interruptible**—React can pause it and resume later.

     #### **B. Commit Phase**
     - React applies changes to the **Real DOM**.
     - Runs lifecycle methods (e.g., `componentDidMount`, `useEffect`).
     - This phase is **non-interruptible** but fast.

     ### 3. **Work Units and Scheduling**
     - React breaks rendering into **units of work** (small tasks).
     - These units are scheduled based on **priority** using the **React Scheduler**.
     - If time runs out (e.g., user starts typing), React can **pause and yield** control back to the browser.

     ### 4. **Double Buffering with Two Trees**
     - React maintains two trees:
     - **Current Tree** – what's visible on the screen.
     - **Work-In-Progress Tree** – the next version being built in memory.
     - Only after the new tree is fully ready, React **commits** it, making it the new current tree.

     ### 5. **Concurrency and Prioritization**
     - React can prepare multiple versions of UI at once (e.g., during slow data loading).
     - Updates can be **assigned priorities**, so urgent updates (like clicks) are handled faster than background work.

**[⬆ Back to Top](#table-of-contents)**

310. ### What is the useId hook and when should you use it?

     The `useId` hook is a React hook introduced in React 18 that generates **unique IDs** that are stable across server and client renders. It's primarily used for **accessibility attributes** like linking form labels to inputs.

     #### Syntax

     ```js
     const id = useId();
     ```

     #### Example: Accessible Form Input

     ```jsx
     import { useId } from "react";

     function EmailField() {
       const id = useId();

       return (
         <div>
           <label htmlFor={id}>Email:</label>
           <input id={id} type="email" />
         </div>
       );
     }
     ```

     #### When to Use
     - Generating unique IDs for form elements (`htmlFor`, `aria-describedby`, `aria-labelledby`)
     - Creating stable IDs in server-side rendering (SSR) applications
     - Avoiding ID collisions when the same component is rendered multiple times

     #### When NOT to Use
     - As keys in a list (use data-based keys instead)
     - As CSS selectors or query selectors
     - For any purpose that requires the ID to be predictable

     **Note:** The IDs generated by `useId` contain colons (`:`) which may not work in CSS selectors. For multiple related IDs, you can use the same `id` as a prefix: `${id}-firstName`, `${id}-lastName`.

**[⬆ Back to Top](#table-of-contents)**

311. ### What is the useDeferredValue hook?

     The `useDeferredValue` hook is used to **defer updating a part of the UI** to keep other parts responsive. It accepts a value and returns a "deferred" version of that value that may lag behind. This is useful for optimizing performance when rendering expensive components.

     #### Syntax

     ```js
     const deferredValue = useDeferredValue(value);
     ```

     #### Example: Search with Deferred Results

     ```jsx
     import { useState, useDeferredValue, useMemo } from "react";

     function SearchResults({ query }) {
       // Expensive computation or large list filtering
       const results = useMemo(() => {
         return largeDataSet.filter((item) => item.name.toLowerCase().includes(query.toLowerCase()));
       }, [query]);

       return (
         <ul>
           {results.map((item) => (
             <li key={item.id}>{item.name}</li>
           ))}
         </ul>
       );
     }

     function SearchPage() {
       const [query, setQuery] = useState("");
       const deferredQuery = useDeferredValue(query);
       const isStale = query !== deferredQuery;

       return (
         <div>
           <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search..." />
           <div style={{ opacity: isStale ? 0.5 : 1 }}>
             <SearchResults query={deferredQuery} />
           </div>
         </div>
       );
     }
     ```

     The input stays responsive while the expensive `SearchResults` component re-renders with a slight delay using the deferred value.

**[⬆ Back to Top](#table-of-contents)**

312. ### What is the useTransition hook and how does it differ from useDeferredValue?

     The `useTransition` hook allows you to mark certain state updates as **non-urgent transitions**, keeping the UI responsive during expensive re-renders. It returns a `isPending` flag and a `startTransition` function.

     #### Syntax

     ```js
     const [isPending, startTransition] = useTransition();
     ```

     #### Example: Tab Switching

     ```jsx
     import { useState, useTransition } from "react";

     function TabContainer() {
       const [isPending, startTransition] = useTransition();
       const [tab, setTab] = useState("home");

       function selectTab(nextTab) {
         startTransition(() => {
           setTab(nextTab);
         });
       }

       return (
         <div>
           <button onClick={() => selectTab("home")}>Home</button>
           <button onClick={() => selectTab("posts")}>Posts (slow)</button>
           <button onClick={() => selectTab("contact")}>Contact</button>
           {isPending && <Spinner />}
           {tab === "home" && <HomeTab />}
           {tab === "posts" && <PostsTab />} {/* Expensive component */}
           {tab === "contact" && <ContactTab />}
         </div>
       );
     }
     ```

     #### Differences from useDeferredValue

     | Feature       | useTransition                     | useDeferredValue                                   |
     | ------------- | --------------------------------- | -------------------------------------------------- |
     | Controls      | State updates (wraps `setState`)  | Values (wraps a value)                             |
     | Use case      | When you control the state update | When you receive a value from props or other hooks |
     | Returns       | `[isPending, startTransition]`    | Deferred value                                     |
     | Pending state | Built-in `isPending` flag         | Manual comparison needed                           |

**[⬆ Back to Top](#table-of-contents)**

313. ### What is the useSyncExternalStore hook?

     The `useSyncExternalStore` hook is designed to **subscribe to external stores** (non-React state sources) in a way that's compatible with concurrent rendering. It's primarily used by library authors for state management libraries.

     #### Syntax

     ```js
     const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot?);
     ```

     - **subscribe**: Function to subscribe to the store, returns an unsubscribe function
     - **getSnapshot**: Function that returns the current store value
     - **getServerSnapshot**: Optional function for SSR that returns the initial server snapshot

     #### Example: Browser Online Status

     ```jsx
     import { useSyncExternalStore } from "react";

     function getSnapshot() {
       return navigator.onLine;
     }

     function subscribe(callback) {
       window.addEventListener("online", callback);
       window.addEventListener("offline", callback);
       return () => {
         window.removeEventListener("online", callback);
         window.removeEventListener("offline", callback);
       };
     }

     function useOnlineStatus() {
       return useSyncExternalStore(subscribe, getSnapshot, () => true);
     }

     function StatusBar() {
       const isOnline = useOnlineStatus();
       return <h1>{isOnline ? "✅ Online" : "❌ Disconnected"}</h1>;
     }
     ```

     This hook ensures that when the external store changes, React re-renders consistently without tearing (showing inconsistent data).

**[⬆ Back to Top](#table-of-contents)**

314. ### What is the useInsertionEffect hook?

     The `useInsertionEffect` hook is designed for **CSS-in-JS library authors** to inject styles into the DOM before any layout effects run. It fires synchronously before DOM mutations.

     #### Syntax

     ```js
     useInsertionEffect(() => {
       // Insert styles here
       return () => {
         // Cleanup
       };
     }, [dependencies]);
     ```

     #### Execution Order

     ```
     1. useInsertionEffect  → Inject styles
     2. DOM mutations       → React updates DOM
     3. useLayoutEffect     → Read layout, synchronously re-render if needed
     4. Browser paint       → User sees the result
     5. useEffect           → Side effects run
     ```

     #### Example: Dynamic Style Injection

     ```jsx
     import { useInsertionEffect } from "react";

     let isInserted = new Set();

     function useCSS(rule) {
       useInsertionEffect(() => {
         if (!isInserted.has(rule)) {
           isInserted.add(rule);
           const style = document.createElement("style");
           style.textContent = rule;
           document.head.appendChild(style);
         }
       }, [rule]);
     }

     function Button() {
       useCSS(".dynamic-btn { background: blue; color: white; }");
       return <button className="dynamic-btn">Click me</button>;
     }
     ```

     **Note:** This hook is not intended for application code. It's specifically for CSS-in-JS libraries like styled-components or Emotion to prevent style flickering.

**[⬆ Back to Top](#table-of-contents)**

315. ### How do you share state logic between components using custom hooks?

     Custom hooks allow you to **extract and share stateful logic** between components without changing their hierarchy. The state itself is not shared—each component using the hook gets its own isolated state.

     #### Example: useLocalStorage Hook

     ```jsx
     import { useState, useEffect } from "react";

     function useLocalStorage(key, initialValue) {
       // Get stored value or use initial value
       const [storedValue, setStoredValue] = useState(() => {
         try {
           const item = window.localStorage.getItem(key);
           return item ? JSON.parse(item) : initialValue;
         } catch (error) {
           console.error(error);
           return initialValue;
         }
       });

       // Update localStorage when state changes
       useEffect(() => {
         try {
           window.localStorage.setItem(key, JSON.stringify(storedValue));
         } catch (error) {
           console.error(error);
         }
       }, [key, storedValue]);

       return [storedValue, setStoredValue];
     }

     // Usage in multiple components
     function ThemeToggle() {
       const [theme, setTheme] = useLocalStorage("theme", "light");
       return <button onClick={() => setTheme(theme === "light" ? "dark" : "light")}>Current: {theme}</button>;
     }

     function FontSizeSelector() {
       const [fontSize, setFontSize] = useLocalStorage("fontSize", 16);
       return <input type="range" value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} />;
     }
     ```

     Both components use `useLocalStorage`, but each has **its own independent state** that persists to localStorage.

**[⬆ Back to Top](#table-of-contents)**

316. ### What is the useDebugValue hook?

     The `useDebugValue` hook is used to **display a label** for custom hooks in **React DevTools**. It helps developers debug custom hooks by showing meaningful information.

     #### Syntax

     ```js
     useDebugValue(value);
     useDebugValue(value, formatFn); // With optional formatter
     ```

     #### Example: Custom Hook with Debug Value

     ```jsx
     import { useState, useEffect, useDebugValue } from "react";

     function useOnlineStatus() {
       const [isOnline, setIsOnline] = useState(true);

       useEffect(() => {
         const handleOnline = () => setIsOnline(true);
         const handleOffline = () => setIsOnline(false);

         window.addEventListener("online", handleOnline);
         window.addEventListener("offline", handleOffline);

         return () => {
           window.removeEventListener("online", handleOnline);
           window.removeEventListener("offline", handleOffline);
         };
       }, []);

       // Shows "OnlineStatus: Online" or "OnlineStatus: Offline" in DevTools
       useDebugValue(isOnline ? "Online" : "Offline");

       return isOnline;
     }
     ```

     #### With Formatting Function (for expensive computations)

     ```jsx
     function useUser(userId) {
       const [user, setUser] = useState(null);

       // The format function only runs when DevTools is open
       useDebugValue(user, (user) => (user ? `User: ${user.name}` : "Loading..."));

       return user;
     }
     ```

     **Note:** Only use `useDebugValue` in custom hooks that are part of shared libraries. It's not necessary for every custom hook in application code.

**[⬆ Back to Top](#table-of-contents)**

317. ### How do you handle cleanup in useEffect?

     The cleanup function in `useEffect` is used to **clean up side effects** before the component unmounts or before the effect runs again. This prevents memory leaks, stale data, and unexpected behavior.

     #### Syntax

     ```js
     useEffect(() => {
       // Setup code

       return () => {
         // Cleanup code
       };
     }, [dependencies]);
     ```

     #### Common Cleanup Scenarios

     **1. Event Listeners**

     ```jsx
     useEffect(() => {
       const handleResize = () => setWidth(window.innerWidth);
       window.addEventListener("resize", handleResize);

       return () => window.removeEventListener("resize", handleResize);
     }, []);
     ```

     **2. Timers and Intervals**

     ```jsx
     useEffect(() => {
       const intervalId = setInterval(() => {
         setCount((c) => c + 1);
       }, 1000);

       return () => clearInterval(intervalId);
     }, []);
     ```

     **3. Subscriptions**

     ```jsx
     useEffect(() => {
       const subscription = dataSource.subscribe(handleChange);

       return () => subscription.unsubscribe();
     }, [dataSource]);
     ```

     **4. Abort Fetch Requests**

     ```jsx
     useEffect(() => {
       const controller = new AbortController();

       fetch(url, { signal: controller.signal })
         .then((response) => response.json())
         .then((data) => setData(data))
         .catch((err) => {
           if (err.name !== "AbortError") {
             setError(err);
           }
         });

       return () => controller.abort();
     }, [url]);
     ```

     **When Cleanup Runs:**
     - Before the component unmounts
     - Before re-running the effect when dependencies change

**[⬆ Back to Top](#table-of-contents)**

317. ### What are the differences between useEffect and useEvent (experimental)?

     `useEvent` is an **experimental hook** (not yet stable in React) designed to solve the problem of creating **stable event handlers** that always access the latest props and state without causing re-renders or needing to be in dependency arrays.

     #### The Problem useEvent Solves

     ```jsx
     // Problem: onTick changes on every render, causing interval to reset
     function Timer({ onTick }) {
       useEffect(() => {
         const id = setInterval(() => {
           onTick(); // Uses stale closure if onTick is not in deps
         }, 1000);
         return () => clearInterval(id);
       }, [onTick]); // Adding onTick causes interval to reset frequently
     }
     ```

     #### Solution with useEvent (Experimental)

     ```jsx
     import { useEvent } from "react"; // Experimental

     function Timer({ onTick }) {
       const stableOnTick = useEvent(onTick);

       useEffect(() => {
         const id = setInterval(() => {
           stableOnTick(); // Always calls latest onTick
         }, 1000);
         return () => clearInterval(id);
       }, []); // No dependency needed!
     }
     ```

     #### Key Differences

     | Feature      | useEffect                      | useEvent (experimental)          |
     | ------------ | ------------------------------ | -------------------------------- |
     | Purpose      | Run side effects               | Create stable callbacks          |
     | Runs         | After render                   | During render (creates function) |
     | Returns      | Cleanup function               | Stable event handler             |
     | Closure      | Captures values at render time | Always accesses latest values    |
     | Dependencies | Must list all used values      | Not needed in other hooks' deps  |

     **Note:** Until `useEvent` is stable, you can use `useCallback` with `useRef` as a workaround for stable callbacks.

**[⬆ Back to Top](#table-of-contents)**

318. ### What are the best practices for using React Hooks?

     Following best practices ensures your hooks are predictable, maintainable, and bug-free.

     #### 1. **Follow the Rules of Hooks**
     - Only call hooks at the top level (not inside loops, conditions, or nested functions)
     - Only call hooks from React functions (components or custom hooks)

     #### 2. **Use the ESLint Plugin**

     ```bash
     npm install eslint-plugin-react-hooks --save-dev
     ```

     ```json
     {
       "plugins": ["react-hooks"],
       "rules": {
         "react-hooks/rules-of-hooks": "error",
         "react-hooks/exhaustive-deps": "warn"
       }
     }
     ```

     #### 3. **Keep Hooks Focused and Simple**

     ```jsx
     // ❌ Bad: One hook doing too much
     function useEverything() {
       const [user, setUser] = useState(null);
       const [posts, setPosts] = useState([]);
       const [theme, setTheme] = useState("light");
       // ... lots of unrelated logic
     }

     // ✅ Good: Separate concerns
     function useUser() {
       /* user logic */
     }
     function usePosts() {
       /* posts logic */
     }
     function useTheme() {
       /* theme logic */
     }
     ```

     #### 4. **Use Descriptive Names for Custom Hooks**

     ```jsx
     // ❌ Bad
     function useData() {}

     // ✅ Good
     function useUserAuthentication() {}
     function useFetchProducts() {}
     function useFormValidation() {}
     ```

     #### 5. **Properly Manage Dependencies**

     ```jsx
     // ❌ Bad: Missing dependency
     useEffect(() => {
       fetchUser(userId);
     }, []); // userId is missing

     // ✅ Good: All dependencies listed
     useEffect(() => {
       fetchUser(userId);
     }, [userId]);
     ```

     #### 6. **Avoid Inline Object/Function Dependencies**

     ```jsx
     // ❌ Bad: New object on every render
     useEffect(() => {
       doSomething(options);
     }, [{ page: 1, limit: 10 }]); // Always different reference

     // ✅ Good: Memoize or extract
     const options = useMemo(() => ({ page: 1, limit: 10 }), []);
     useEffect(() => {
       doSomething(options);
     }, [options]);
     ```

     #### 7. **Clean Up Side Effects**

     Always return a cleanup function when subscribing to events, timers, or external data sources.

**[⬆ Back to Top](#table-of-contents)**

## Old Q&A

1. ### Why should we not update the state directly?

   If you try to update the state directly then it won't re-render the component.

   ```javascript
   //Wrong
   this.state.message = "Hello world";
   ```

   Instead use `setState()` method. It schedules an update to a component's state object. When state changes, the component responds by re-rendering.

   ```javascript
   //Correct
   this.setState({ message: "Hello World" });
   ```

   **Note:** You can directly assign to the state object either in _constructor_ or using latest javascript's class field declaration syntax.

   **[⬆ Back to Top](#table-of-contents)**

2. ### What is the purpose of callback function as an argument of `setState()`?

   The callback function provided as the second argument to `setState` is executed after the state has been updated and the component has re-rendered. Because `setState()` is asynchronous, you cannot reliably perform actions that require the updated state immediately after calling `setState`. The callback ensures your code runs only after the update and re-render are complete.

   #### Example

   ```jsx
   this.setState({ name: "Sudheer" }, () => {
     console.log("The name has been updated and the component has re-rendered.");
   });
   ```

   #### When to use the callback?

   Use the `setState` callback when you need to perform an action immediately after the DOM has been updated in response to a state change. i.e, The callback is a reliable way to perform actions after a state update and re-render, especially when the timing is critical due to the asynchronous nature of state updates in React. For example, if you need to interact with the updated DOM, trigger analytics, or perform further computations that depend on the new state or rendered output.

   #### Note
   - In modern React (with function components), you can achieve similar effects using the `useEffect` hook to respond to state changes.
   - In class components, you can also use lifecycle methods like `componentDidUpdate` for broader post-update logic.
   - The `setState` callback is still useful for one-off actions that directly follow a specific state change.

   **[⬆ Back to Top](#table-of-contents)**

3. ### How to bind methods or event handlers in JSX callbacks?

   There are 3 possible ways to achieve this in class components:
   1. **Binding in Constructor:** In JavaScript classes, the methods are not bound by default. The same rule applies for React event handlers defined as class methods. Normally we bind them in constructor.

      ```javascript
      class User extends Component {
        constructor(props) {
          super(props);
          this.handleClick = this.handleClick.bind(this);
        }
        handleClick() {
          console.log("SingOut triggered");
        }
        render() {
          return <button onClick={this.handleClick}>SingOut</button>;
        }
      }
      ```

   2. **Public class fields syntax:** If you don't like to use bind approach then _public class fields syntax_ can be used to correctly bind callbacks. The Create React App enables this syntax by default.

      ```jsx harmony
      handleClick = () => {
        console.log("SingOut triggered", this);
      };
      ```

      ```jsx harmony
      <button onClick={this.handleClick}>SingOut</button>
      ```

   3. **Arrow functions in callbacks:** It is possible to use _arrow functions_ directly in the callbacks.

      ```jsx harmony
      handleClick() {
          console.log('SingOut triggered');
      }
      render() {
          return <button onClick={() => this.handleClick()}>SignOut</button>;
      }
      ```

   **Note:** If the callback is passed as prop to child components, those components might do an extra re-rendering. In those cases, it is preferred to go with `.bind()` or _public class fields syntax_ approach considering performance.

   **[⬆ Back to Top](#table-of-contents)**

4. ### How to pass a parameter to an event handler or callback?

   You can use an _arrow function_ to wrap around an _event handler_ and pass parameters:

   ```jsx harmony
   <button onClick={() => this.handleClick(id)} />
   ```

   This is an equivalent to calling `.bind`:

   ```jsx harmony
   <button onClick={this.handleClick.bind(this, id)} />
   ```

   Apart from these two approaches, you can also pass arguments to a function which is defined as arrow function

   ```jsx harmony
   <button onClick={this.handleClick(id)} />;
   handleClick = (id) => () => {
     console.log("Hello, your ticket number is", id);
   };
   ```

   **[⬆ Back to Top](#table-of-contents)**

5. ### What is the use of refs?

   The _ref_ is used to return a reference to the element. They _should be avoided_ in most cases, however, they can be useful when you need a direct access to the DOM element or an instance of a component.

   **[⬆ Back to Top](#table-of-contents)**

6. ### How to create refs?

   There are two approaches
   1. This is a recently added approach. _Refs_ are created using `React.createRef()` method and attached to React elements via the `ref` attribute. In order to use _refs_ throughout the component, just assign the _ref_ to the instance property within constructor.

      ```jsx harmony
      class MyComponent extends React.Component {
        constructor(props) {
          super(props);
          this.myRef = React.createRef();
        }
        render() {
          return <div ref={this.myRef} />;
        }
      }
      ```

   2. You can also use ref callbacks approach regardless of React version. For example, the search bar component's input element is accessed as follows,
      ```jsx harmony
      class SearchBar extends Component {
        constructor(props) {
          super(props);
          this.txtSearch = null;
          this.state = { term: "" };
          this.setInputSearchRef = (e) => {
            this.txtSearch = e;
          };
        }
        onInputChange(event) {
          this.setState({ term: this.txtSearch.value });
        }
        render() {
          return <input value={this.state.term} onChange={this.onInputChange.bind(this)} ref={this.setInputSearchRef} />;
        }
      }
      ```

   You can also use _refs_ in function components using **closures**.
   **Note**: You can also use inline ref callbacks even though it is not a recommended approach.

   **[⬆ Back to Top](#table-of-contents)**

7. ### What are forward refs?

   _Ref forwarding_ is a feature that lets some components take a _ref_ they receive, and pass it further down to a child.

   ```jsx harmony
   const ButtonElement = React.forwardRef((props, ref) => (
     <button ref={ref} className="CustomButton">
       {props.children}
     </button>
   ));

   // Create ref to the DOM button:
   const ref = React.createRef();
   <ButtonElement ref={ref}>{"Forward Ref"}</ButtonElement>;
   ```

   **[⬆ Back to Top](#table-of-contents)**

8. ### Which is preferred option with in callback refs and findDOMNode()?

   It is preferred to use _callback refs_ over `findDOMNode()` API. Because `findDOMNode()` prevents certain improvements in React in the future.

   The **legacy** approach of using `findDOMNode`:

   ```javascript
   class MyComponent extends Component {
     componentDidMount() {
       findDOMNode(this).scrollIntoView();
     }

     render() {
       return <div />;
     }
   }
   ```

   The recommended approach is:

   ```javascript
   class MyComponent extends Component {
     constructor(props) {
       super(props);
       this.node = createRef();
     }
     componentDidMount() {
       this.node.current.scrollIntoView();
     }

     render() {
       return <div ref={this.node} />;
     }
   }
   ```

   **[⬆ Back to Top](#table-of-contents)**

9. ### Why are String Refs legacy?

   If you worked with React before, you might be familiar with an older API where the `ref` attribute is a string, like `ref={'textInput'}`, and the DOM node is accessed as `this.refs.textInput`. We advise against it because _string refs have below issues_, and are considered legacy. String refs were **removed in React v16**.
   1. They _force React to keep track of currently executing component_. This is problematic because it makes react module stateful, and thus causes weird errors when react module is duplicated in the bundle.
   2. They are _not composable_ — if a library puts a ref on the passed child, the user can't put another ref on it. Callback refs are perfectly composable.
   3. They _don't work with static analysis_ like Flow. Flow can't guess the magic that framework does to make the string ref appear on `this.refs`, as well as its type (which could be different). Callback refs are friendlier to static analysis.
   4. It doesn't work as most people would expect with the "render callback" pattern (e.g. <DataGrid renderRow={this.renderRow} />)

      ```jsx harmony
      class MyComponent extends Component {
        renderRow = (index) => {
          // This won't work. Ref will get attached to DataTable rather than MyComponent:
          return <input ref={"input-" + index} />;

          // This would work though! Callback refs are awesome.
          return <input ref={(input) => (this["input-" + index] = input)} />;
        };

        render() {
          return <DataTable data={this.props.data} renderRow={this.renderRow} />;
        }
      }
      ```

   **[⬆ Back to Top](#table-of-contents)**

10. ### What are the different phases of component lifecycle?

    The component lifecycle has three distinct lifecycle phases:
    1. **Mounting:** The component is ready to mount in the browser DOM. This phase covers initialization from `constructor()`, `getDerivedStateFromProps()`, `render()`, and `componentDidMount()` lifecycle methods.

    2. **Updating:** In this phase, the component gets updated in two ways, sending the new props and updating the state either from `setState()` or `forceUpdate()`. This phase covers `getDerivedStateFromProps()`, `shouldComponentUpdate()`, `render()`, `getSnapshotBeforeUpdate()` and `componentDidUpdate()` lifecycle methods.

    3. **Unmounting:** In this last phase, the component is not needed and gets unmounted from the browser DOM. This phase includes `componentWillUnmount()` lifecycle method.

    It's worth mentioning that React internally has a concept of phases when applying changes to the DOM. They are separated as follows
    4. **Render** The component will render without any side effects. This applies to Pure components and in this phase, React can pause, abort, or restart the render.

    5. **Pre-commit** Before the component actually applies the changes to the DOM, there is a moment that allows React to read from the DOM through the `getSnapshotBeforeUpdate()`.

    6. **Commit** React works with the DOM and executes the final lifecycles respectively `componentDidMount()` for mounting, `componentDidUpdate()` for updating, and `componentWillUnmount()` for unmounting.

    React 16.3+ Phases (or an [interactive version](http://projects.wojtekmaj.pl/react-lifecycle-methods-diagram/))

    ![phases 16.4+](images/phases16.4.png)

    Before React 16.3

    ![phases 16.2](images/phases.png)

    **[⬆ Back to Top](#table-of-contents)**

11. ### What are the lifecycle methods of React?

    Before React 16.3
    - **componentWillMount:** Executed before rendering and is used for App level configuration in your root component.
    - **componentDidMount:** Executed after first rendering and here all AJAX requests, DOM or state updates, and set up event listeners should occur.
    - **componentWillReceiveProps:** Executed when particular prop updates to trigger state transitions.
    - **shouldComponentUpdate:** Determines if the component will be updated or not. By default it returns `true`. If you are sure that the component doesn't need to render after state or props are updated, you can return false value. It is a great place to improve performance as it allows you to prevent a re-render if component receives new prop.
    - **componentWillUpdate:** Executed before re-rendering the component when there are props & state changes confirmed by `shouldComponentUpdate()` which returns true.
    - **componentDidUpdate:** Mostly it is used to update the DOM in response to prop or state changes.
    - **componentWillUnmount:** It will be used to cancel any outgoing network requests, or remove all event listeners associated with the component.

    React 16.3+
    - **getDerivedStateFromProps:** Invoked right before calling `render()` and is invoked on _every_ render. This exists for rare use cases where you need a derived state. Worth reading [if you need derived state](https://reactjs.org/blog/2018/06/07/you-probably-dont-need-derived-state.html).
    - **componentDidMount:** Executed after first rendering and where all AJAX requests, DOM or state updates, and set up event listeners should occur.
    - **shouldComponentUpdate:** Determines if the component will be updated or not. By default, it returns `true`. If you are sure that the component doesn't need to render after the state or props are updated, you can return a false value. It is a great place to improve performance as it allows you to prevent a re-render if component receives a new prop.
    - **getSnapshotBeforeUpdate:** Executed right before rendered output is committed to the DOM. Any value returned by this will be passed into `componentDidUpdate()`. This is useful to capture information from the DOM i.e. scroll position.
    - **componentDidUpdate:** Mostly it is used to update the DOM in response to prop or state changes. This will not fire if `shouldComponentUpdate()` returns `false`.
    - **componentWillUnmount** It will be used to cancel any outgoing network requests, or remove all event listeners associated with the component.

    **[⬆ Back to Top](#table-of-contents)**

12. ### How to create props proxy for HOC component?

    You can add/edit props passed to the component using _props proxy_ pattern like this:

    ```jsx harmony
    function HOC(WrappedComponent) {
      return class Test extends Component {
        render() {
          const newProps = {
            title: "New Header",
            footer: false,
            showFeatureX: false,
            showFeatureY: true,
          };

          return <WrappedComponent {...this.props} {...newProps} />;
        }
      };
    }
    ```

    **[⬆ Back to Top](#table-of-contents)**

13. ### What is context?

    _Context_ provides a way to pass data through the component tree without having to pass props down manually at every level.

    For example, authenticated users, locale preferences, UI themes need to be accessed in the application by many components.

    ```javascript
    const { Provider, Consumer } = React.createContext(defaultValue);
    ```

    **[⬆ Back to Top](#table-of-contents)**

14. ### What is the purpose of using super constructor with props argument?

    A child class constructor cannot make use of `this` reference until the `super()` method has been called. The same applies to ES6 sub-classes as well. The main reason for passing props parameter to `super()` call is to access `this.props` in your child constructors.

    **Passing props:**

    ```javascript
    class MyComponent extends React.Component {
      constructor(props) {
        super(props);

        console.log(this.props); // prints { name: 'John', age: 42 }
      }
    }
    ```

    **Not passing props:**

    ```javascript
    class MyComponent extends React.Component {
      constructor(props) {
        super();

        console.log(this.props); // prints undefined

        // but props parameter is still available
        console.log(props); // prints { name: 'John', age: 42 }
      }

      render() {
        // no difference outside constructor
        console.log(this.props); // prints { name: 'John', age: 42 }
      }
    }
    ```

    The above code snippets reveals that `this.props` is different only within the constructor. It would be the same outside the constructor.

    **[⬆ Back to Top](#table-of-contents)**

15. ### How to set state with a dynamic key name?

    If you are using ES6 or the Babel transpiler to transform your JSX code then you can accomplish this with _computed property names_.

    ```javascript
    handleInputChange(event) {
      this.setState({ [event.target.id]: event.target.value })
    }
    ```

    **[⬆ Back to Top](#table-of-contents)**

16. ### What would be the common mistake of function being called every time the component renders?

    You need to make sure that function is not being called while passing the function as a parameter.

    ```jsx harmony
    render() {
      // Wrong: handleClick is called instead of passed as a reference!
      return <button onClick={this.handleClick()}>{'Click Me'}</button>
    }
    ```

    Instead, pass the function itself without parenthesis:

    ```jsx harmony
    render() {
      // Correct: handleClick is passed as a reference!
      return <button onClick={this.handleClick}>{'Click Me'}</button>
    }
    ```

    **[⬆ Back to Top](#table-of-contents)**

17. ### What are error boundaries in React v16?

    _Error boundaries_ are components that catch JavaScript errors anywhere in their child component tree, log those errors, and display a fallback UI instead of the component tree that crashed.

    A class component becomes an error boundary if it defines a new lifecycle method called `componentDidCatch(error, info)` or `static getDerivedStateFromError() `:

    ```jsx harmony
    class ErrorBoundary extends React.Component {
      constructor(props) {
        super(props);
        this.state = { hasError: false };
      }

      componentDidCatch(error, info) {
        // You can also log the error to an error reporting service
        logErrorToMyService(error, info);
      }

      static getDerivedStateFromError(error) {
        // Update state so the next render will show the fallback UI.
        return { hasError: true };
      }

      render() {
        if (this.state.hasError) {
          // You can render any custom fallback UI
          return <h1>{"Something went wrong."}</h1>;
        }
        return this.props.children;
      }
    }
    ```

    After that use it as a regular component:

    ```jsx harmony
    <ErrorBoundary>
      <MyWidget />
    </ErrorBoundary>
    ```

    **[⬆ Back to Top](#table-of-contents)**

18. ### How are error boundaries handled in React v15?

    React v15 provided very basic support for _error boundaries_ using `unstable_handleError` method. It has been renamed to `componentDidCatch` in React v16.

    **[⬆ Back to Top](#table-of-contents)**

19. ### What is the purpose of render method of `react-dom`?

    This method is used to render a React element into the DOM in the supplied container and return a reference to the component. If the React element was previously rendered into container, it will perform an update on it and only mutate the DOM as necessary to reflect the latest changes.

    ```
    ReactDOM.render(element, container, [callback])
    ```

    If the optional callback is provided, it will be executed after the component is rendered or updated.

    **[⬆ Back to Top](#table-of-contents)**

20. ### What will happen if you use `setState()` in constructor?

    When you use `setState()`, then apart from assigning to the object state React also re-renders the component and all its children. You would get error like this: _Can only update a mounted or mounting component._ So we need to use `this.state` to initialize variables inside constructor.

    **[⬆ Back to Top](#table-of-contents)**

21. ### Is it good to use `setState()` in `componentWillMount()` method?

    Yes, it is safe to use `setState()` inside `componentWillMount()` method. But at the same it is recommended to avoid async initialization in `componentWillMount()` lifecycle method. `componentWillMount()` is invoked immediately before mounting occurs. It is called before `render()`, therefore setting state in this method will not trigger a re-render. Avoid introducing any side-effects or subscriptions in this method. We need to make sure async calls for component initialization happened in `componentDidMount()` instead of `componentWillMount()`.

    ```jsx harmony
    componentDidMount() {
      axios.get(`api/todos`)
        .then((result) => {
          this.setState({
            messages: [...result.data]
          })
        })
    }
    ```

    **[⬆ Back to Top](#table-of-contents)**

22. ### What will happen if you use props in initial state?

    If the props on the component are changed without the component being refreshed, the new prop value will never be displayed because the constructor function will never update the current state of the component. The initialization of state from props only runs when the component is first created.

    The below component won't display the updated input value:

    ```jsx harmony
    class MyComponent extends React.Component {
      constructor(props) {
        super(props);

        this.state = {
          records: [],
          inputValue: this.props.inputValue,
        };
      }

      render() {
        return <div>{this.state.inputValue}</div>;
      }
    }
    ```

    Using props inside render method will update the value:

    ```jsx harmony
    class MyComponent extends React.Component {
      constructor(props) {
        super(props);

        this.state = {
          record: [],
        };
      }

      render() {
        return <div>{this.props.inputValue}</div>;
      }
    }
    ```

    **[⬆ Back to Top](#table-of-contents)**

23. ### How you use decorators in React?

    You can _decorate_ your _class_ components, which is the same as passing the component into a function. **Decorators** are flexible and readable way of modifying component functionality.

    ```jsx harmony
    @setTitle("Profile")
    class Profile extends React.Component {
      //....
    }

    /*
      title is a string that will be set as a document title
      WrappedComponent is what our decorator will receive when
      put directly above a component class as seen in the example above
    */
    const setTitle = (title) => (WrappedComponent) => {
      return class extends React.Component {
        componentDidMount() {
          document.title = title;
        }

        render() {
          return <WrappedComponent {...this.props} />;
        }
      };
    };
    ```

    **Note:** Decorators are a feature that didn't make it into ES7, but are currently a _stage 2 proposal_.

    **[⬆ Back to Top](#table-of-contents)**

24. ### What is CRA and its benefits?

    The `create-react-app` CLI tool allows you to quickly create & run React applications with no configuration step.

    Let's create Todo App using _CRA_:

    ```console
    # Installation
    $ npm install -g create-react-app

    # Create new project
    $ create-react-app todo-app
    $ cd todo-app

    # Build, test and run
    $ npm run build
    $ npm run test
    $ npm start
    ```

    It includes everything we need to build a React app:
    1. React, JSX, ES6, and Flow syntax support.
    2. Language extras beyond ES6 like the object spread operator.
    3. Autoprefixed CSS, so you don’t need -webkit- or other prefixes.
    4. A fast interactive unit test runner with built-in support for coverage reporting.
    5. A live development server that warns about common mistakes.
    6. A build script to bundle JS, CSS, and images for production, with hashes and sourcemaps.

    **[⬆ Back to Top](#table-of-contents)**

25. ### What is the lifecycle methods order in mounting?

    The lifecycle methods are called in the following order when an instance of a component is being created and inserted into the DOM.
    1. `constructor()`
    2. `static getDerivedStateFromProps()`
    3. `render()`
    4. `componentDidMount()`

    **[⬆ Back to Top](#table-of-contents)**

26. ### What are the lifecycle methods going to be deprecated in React v16?

    The following lifecycle methods going to be unsafe coding practices and will be more problematic with async rendering.
    1. `componentWillMount()`
    2. `componentWillReceiveProps()`
    3. `componentWillUpdate()`

    Starting with React v16.3 these methods are aliased with `UNSAFE_` prefix, and the unprefixed version will be removed in React v17.

    **[⬆ Back to Top](#table-of-contents)**

27. ### What is the purpose of `getDerivedStateFromProps()` lifecycle method?

    The new static `getDerivedStateFromProps()` lifecycle method is invoked after a component is instantiated as well as before it is re-rendered. It can return an object to update state, or `null` to indicate that the new props do not require any state updates.

    ```javascript
    class MyComponent extends React.Component {
      static getDerivedStateFromProps(props, state) {
        // ...
      }
    }
    ```

    This lifecycle method along with `componentDidUpdate()` covers all the use cases of `componentWillReceiveProps()`.

    **[⬆ Back to Top](#table-of-contents)**

28. ### What is the purpose of `getSnapshotBeforeUpdate()` lifecycle method?

    The new `getSnapshotBeforeUpdate()` lifecycle method is called right before DOM updates. The return value from this method will be passed as the third parameter to `componentDidUpdate()`.

    ```javascript
    class MyComponent extends React.Component {
      getSnapshotBeforeUpdate(prevProps, prevState) {
        // ...
      }
    }
    ```

    This lifecycle method along with `componentDidUpdate()` covers all the use cases of `componentWillUpdate()`.

    **[⬆ Back to Top](#table-of-contents)**

29. ### What is the recommended way for naming components?

    It is recommended to name the component by reference instead of using `displayName`.

    Using `displayName` for naming component:

    ```javascript
    export default React.createClass({
      displayName: "TodoApp",
      // ...
    });
    ```

    The **recommended** approach:

    ```javascript
    export default class TodoApp extends React.Component {
      // ...
    }
    ```

    also

    ```javascript
    const TodoApp = () => {
      //...
    };
    export default TodoApp;
    ```

    **[⬆ Back to Top](#table-of-contents)**

30. ### What is the recommended ordering of methods in component class?

    _Recommended_ ordering of methods from _mounting_ to _render stage_:
    1. `static` methods
    2. `constructor()`
    3. `getChildContext()`
    4. `componentWillMount()`
    5. `componentDidMount()`
    6. `componentWillReceiveProps()`
    7. `shouldComponentUpdate()`
    8. `componentWillUpdate()`
    9. `componentDidUpdate()`
    10. `componentWillUnmount()`
    11. click handlers or event handlers like `onClickSubmit()` or `onChangeDescription()`
    12. getter methods for render like `getSelectReason()` or `getFooterContent()`
    13. optional render methods like `renderNavigation()` or `renderProfilePicture()`
    14. `render()`

    **[⬆ Back to Top](#table-of-contents)**

31. ### Why we need to pass a function to setState()?

    The reason behind for this is that `setState()` is an asynchronous operation. React batches state changes for performance reasons, so the state may not change immediately after `setState()` is called. That means you should not rely on the current state when calling `setState()` since you can't be sure what that state will be. The solution is to pass a function to `setState()`, with the previous state as an argument. By doing this you can avoid issues with the user getting the old state value on access due to the asynchronous nature of `setState()`.

    Let's say the initial count value is zero. After three consecutive increment operations, the value is going to be incremented only by one.

    ```javascript
    // assuming this.state.count === 0
    this.setState({ count: this.state.count + 1 });
    this.setState({ count: this.state.count + 1 });
    this.setState({ count: this.state.count + 1 });
    // this.state.count === 1, not 3
    ```

    If we pass a function to `setState()`, the count gets incremented correctly.

    ```javascript
    this.setState((prevState, props) => ({
      count: prevState.count + props.increment,
    }));
    // this.state.count === 3 as expected
    ```

    **(OR)**

    ### Why function is preferred over object for `setState()`?

    React may batch multiple `setState()` calls into a single update for performance. Because `this.props` and `this.state` may be updated asynchronously, you should not rely on their values for calculating the next state.

    This counter example will fail to update as expected:

    ```javascript
    // Wrong
    this.setState({
      counter: this.state.counter + this.props.increment,
    });
    ```

    The preferred approach is to call `setState()` with function rather than object. That function will receive the previous state as the first argument, and the props at the time the update is applied as the second argument.

    ```javascript
    // Correct
    this.setState((prevState, props) => ({
      counter: prevState.counter + props.increment,
    }));
    ```

    **[⬆ Back to Top](#table-of-contents)**

32. ### Why is `isMounted()` an anti-pattern and what is the proper solution?

    The primary use case for `isMounted()` is to avoid calling `setState()` after a component has been unmounted, because it will emit a warning.

    ```javascript
    if (this.isMounted()) {
      this.setState({...})
    }
    ```

    Checking `isMounted()` before calling `setState()` does eliminate the warning, but it also defeats the purpose of the warning. Using `isMounted()` is a code smell because the only reason you would check is because you think you might be holding a reference after the component has unmounted.

    An optimal solution would be to find places where `setState()` might be called after a component has unmounted, and fix them. Such situations most commonly occur due to callbacks, when a component is waiting for some data and gets unmounted before the data arrives. Ideally, any callbacks should be canceled in `componentWillUnmount()`, prior to unmounting.

    **[⬆ Back to Top](#table-of-contents)**

33. ### What is the difference between constructor and getInitialState?

    You should initialize state in the constructor when using ES6 classes, and `getInitialState()` method when using `React.createClass()`.

    **Using ES6 classes:**

    ```javascript
    class MyComponent extends React.Component {
      constructor(props) {
        super(props);
        this.state = {
          /* initial state */
        };
      }
    }
    ```

    **Using `React.createClass()`:**

    ```javascript
    const MyComponent = React.createClass({
      getInitialState() {
        return {
          /* initial state */
        };
      },
    });
    ```

    **Note:** `React.createClass()` is deprecated and removed in React v16. Use plain JavaScript classes instead.

    **[⬆ Back to Top](#table-of-contents)**

34. ### Can you force a component to re-render without calling setState?

    By default, when your component's state or props change, your component will re-render. If your `render()` method depends on some other data, you can tell React that the component needs re-rendering by calling `forceUpdate()`.

    ```javascript
    component.forceUpdate(callback);
    ```

    It is recommended to avoid all uses of `forceUpdate()` and only read from `this.props` and `this.state` in `render()`.

    **[⬆ Back to Top](#table-of-contents)**

35. ### What is the difference between `super()` and `super(props)` in React using ES6 classes?

    When you want to access `this.props` in `constructor()` then you should pass props to `super()` method.

    **Using `super(props)`:**

    ```javascript
    class MyComponent extends React.Component {
      constructor(props) {
        super(props);
        console.log(this.props); // { name: 'John', ... }
      }
    }
    ```

    **Using `super()`:**

    ```javascript
    class MyComponent extends React.Component {
      constructor(props) {
        super();
        console.log(this.props); // undefined
      }
    }
    ```

    Outside `constructor()` both will display same value for `this.props`.

    **[⬆ Back to Top](#table-of-contents)**

36. ### What is the difference between `setState()` and `replaceState()` methods?

    When you use `setState()` the current and previous states are merged. `replaceState()` throws out the current state, and replaces it with only what you provide. Usually `setState()` is used unless you really need to remove all previous keys for some reason. You can also set state to `false`/`null` in `setState()` instead of using `replaceState()`.

**[⬆ Back to Top](#table-of-contents)**

37. ### How to listen to state changes?

    The `componentDidUpdate` lifecycle method will be called when state changes. You can compare provided state and props values with current state and props to determine if something meaningful changed.

    ```
    componentDidUpdate(object prevProps, object prevState)
    ```

    **Note:** The previous releases of ReactJS also uses `componentWillUpdate(object nextProps, object nextState)` for state changes. It has been deprecated in latest releases.

**[⬆ Back to Top](#table-of-contents)**

38. ### What is the recommended approach of removing an array element in React state?

    The better approach is to use `Array.prototype.filter()` method.

    For example, let's create a `removeItem()` method for updating the state.

    ```javascript
    removeItem(index) {
      this.setState({
        data: this.state.data.filter((item, i) => i !== index)
      })
    }
    ```

**[⬆ Back to Top](#table-of-contents)**

39. ### Is it possible to use React without rendering HTML?

    It is possible. Below are the possible options:

    ```jsx harmony
    render() {
      return false
    }
    ```

    ```jsx harmony
    render() {
      return true
    }
    ```

    ```jsx harmony
    render() {
      return null
    }
    ```

    React version >=16.0.0:

    ```jsx harmony
    render() {
      return []
    }
    ```

    ```jsx harmony
    render() {
      return ""
    }
    ```

    React version >=16.2.0:

    ```jsx harmony
    render() {
      return <React.Fragment></React.Fragment>
    }
    ```

    ```jsx harmony
    render() {
      return <></>
    }
    ```

    React version >=18.0.0:

    ```jsx harmony
    render() {
      return undefined
    }
    ```

**[⬆ Back to Top](#table-of-contents)**

40. ### What are the possible ways of updating objects in state?
    1.  **Calling `setState()` with an object to merge with state:**
        - Using `Object.assign()` to create a copy of the object:

          ```javascript
          const user = Object.assign({}, this.state.user, { age: 42 });
          this.setState({ user });
          ```

        - Using _spread operator_:

          ```javascript
          const user = { ...this.state.user, age: 42 };
          this.setState({ user });
          ```

    2.  **Calling `setState()` with a function:**

        ```javascript
        this.setState((prevState) => ({
          user: {
            ...prevState.user,
            age: 42,
          },
        }));
        ```

**[⬆ Back to Top](#table-of-contents)**

41. ### What are the approaches to include polyfills in your `create-react-app`?

    There are approaches to include polyfills in create-react-app,
    1.  **Manual import from `core-js`:**

        Create a file called (something like) `polyfills.js` and import it into root `index.js` file. Run `npm install core-js` or `yarn add core-js` and import your specific required features.

        ```javascript
        import "core-js/fn/array/find";
        import "core-js/fn/array/includes";
        import "core-js/fn/number/is-nan";
        ```

    2.  **Using Polyfill service:**

        Use the polyfill.io CDN to retrieve custom, browser-specific polyfills by adding this line to `index.html`:

        ```html
        <script src="https://cdn.polyfill.io/v2/polyfill.min.js?features=default,Array.prototype.includes"></script>
        ```

        In the above script we had to explicitly request the `Array.prototype.includes` feature as it is not included in the default feature set.

**[⬆ Back to Top](#table-of-contents)**

42. ### How to use https instead of http in create-react-app?

    You just need to use `HTTPS=true` configuration. You can edit your `package.json` scripts section:

    ```json
    "scripts": {
      "start": "set HTTPS=true && react-scripts start"
    }
    ```

    or just run `set HTTPS=true && npm start`

**[⬆ Back to Top](#table-of-contents)**

43. ### How to avoid using relative path imports in create-react-app?

    Create a file called `.env` in the project root and write the import path:

    ```
    NODE_PATH=src/app
    ```

    After that restart the development server. Now you should be able to import anything inside `src/app` without relative paths.

**[⬆ Back to Top](#table-of-contents)**

44. ### How to update a component every second?

    You need to use `setInterval()` to trigger the change, but you also need to clear the timer when the component unmounts to prevent errors and memory leaks.

    ```javascript
    componentDidMount() {
      this.interval = setInterval(() => this.setState({ time: Date.now() }), 1000)
    }

    componentWillUnmount() {
      clearInterval(this.interval)
    }
    ```

**[⬆ Back to Top](#table-of-contents)**

45. ### Why is a component constructor called only once?

    React's _reconciliation_ algorithm assumes that without any information to the contrary, if a custom component appears in the same place on subsequent renders, it's the same component as before, so reuses the previous instance rather than creating a new one.

**[⬆ Back to Top](#table-of-contents)**

46. ### How to define constants in React?

    You can use ES7 `static` field to define constant.

    ```javascript
    class MyComponent extends React.Component {
      static DEFAULT_PAGINATION = 10;
    }
    ```

**[⬆ Back to Top](#table-of-contents)**

47. ### How to programmatically trigger click event in React?

    You could use the ref prop to acquire a reference to the underlying `HTMLInputElement` object through a callback, store the reference as a class property, then use that reference to later trigger a click from your event handlers using the `HTMLElement.click` method.

    This can be done in two steps:
    1.  Create ref in render method:

        ```jsx harmony
        <input ref={(input) => (this.inputElement = input)} />
        ```

    2.  Apply click event in your event handler:

        ```javascript
        this.inputElement.click();
        ```

**[⬆ Back to Top](#table-of-contents)**

48. ### How to make AJAX call and in which component lifecycle methods should I make an AJAX call?

    You can use AJAX libraries such as Axios, jQuery AJAX, and the browser built-in `fetch`. You should fetch data in the `componentDidMount()` lifecycle method. This is so you can use `setState()` to update your component when the data is retrieved.

    For example, the employees list fetched from API and set local state:

    ```jsx harmony
    class MyComponent extends React.Component {
      constructor(props) {
        super(props);
        this.state = {
          employees: [],
          error: null,
        };
      }

      componentDidMount() {
        fetch("https://api.example.com/items")
          .then((res) => res.json())
          .then(
            (result) => {
              this.setState({
                employees: result.employees,
              });
            },
            (error) => {
              this.setState({ error });
            },
          );
      }

      render() {
        const { error, employees } = this.state;
        if (error) {
          return <div>Error: {error.message}</div>;
        } else {
          return (
            <ul>
              {employees.map((employee) => (
                <li key={employee.name}>
                  {employee.name}-{employee.experience}
                </li>
              ))}
            </ul>
          );
        }
      }
    }
    ```

**[⬆ Back to Top](#table-of-contents)**

49. ### What are render props?

    **Render Props** is a simple technique for sharing code between components using a prop whose value is a function. The below component uses render prop which returns a React element.

    ```jsx harmony
    <DataProvider render={(data) => <h1>{`Hello ${data.target}`}</h1>} />
    ```

    Libraries such as React Router and DownShift are using this pattern.

**[⬆ Back to Top](#table-of-contents)**

50. ### How to dispatch an action on load?

    You can dispatch an action in `componentDidMount()` method and in `render()` method you can verify the data.

    ```javascript
    class App extends Component {
      componentDidMount() {
        this.props.fetchData();
      }

      render() {
        return this.props.isLoaded ? <div>{"Loaded"}</div> : <div>{"Not Loaded"}</div>;
      }
    }

    const mapStateToProps = (state) => ({
      isLoaded: state.isLoaded,
    });

    const mapDispatchToProps = { fetchData };

    export default connect(mapStateToProps, mapDispatchToProps)(App);
    ```

**[⬆ Back to Top](#table-of-contents)**

51. ### How to use `connect()` from React Redux?

    You need to follow two steps to use your store in your container:
    1.  **Use `mapStateToProps()`:** It maps the state variables from your store to the props that you specify.
    2.  **Connect the above props to your container:** The object returned by the `mapStateToProps` function is connected to the container. You can import `connect()` from `react-redux`.

        ```jsx harmony
        import React from "react";
        import { connect } from "react-redux";

        class App extends React.Component {
          render() {
            return <div>{this.props.containerData}</div>;
          }
        }

        function mapStateToProps(state) {
          return { containerData: state.data };
        }

        export default connect(mapStateToProps)(App);
        ```

**[⬆ Back to Top](#table-of-contents)**

52. ### Whats the purpose of `at` symbol in the Redux connect decorator?

    The **@** symbol is in fact a JavaScript expression used to signify decorators. _Decorators_ make it possible to annotate and modify classes and properties at design time.

    Let's take an example setting up Redux without and with a decorator.
    - **Without decorator:**

      ```javascript
      import React from "react";
      import * as actionCreators from "./actionCreators";
      import { bindActionCreators } from "redux";
      import { connect } from "react-redux";

      function mapStateToProps(state) {
        return { todos: state.todos };
      }

      function mapDispatchToProps(dispatch) {
        return { actions: bindActionCreators(actionCreators, dispatch) };
      }

      class MyApp extends React.Component {
        // ...define your main app here
      }

      export default connect(mapStateToProps, mapDispatchToProps)(MyApp);
      ```

    - **With decorator:**

      ```javascript
      import React from "react";
      import * as actionCreators from "./actionCreators";
      import { bindActionCreators } from "redux";
      import { connect } from "react-redux";

      function mapStateToProps(state) {
        return { todos: state.todos };
      }

      function mapDispatchToProps(dispatch) {
        return { actions: bindActionCreators(actionCreators, dispatch) };
      }

      @connect(mapStateToProps, mapDispatchToProps)
      export default class MyApp extends React.Component {
        // ...define your main app here
      }
      ```

    The above examples are almost similar except the usage of decorator. The decorator syntax isn't built into any JavaScript runtimes yet, and is still experimental and subject to change. You can use babel for the decorators support.

**[⬆ Back to Top](#table-of-contents)**

53. ### How to use TypeScript in `create-react-app` application?

        Starting from react-scripts@3.3.0+ releases onwards, you can now optionally start a new app from a template by appending `--template [template-name]` to the creation command. If you don't select a template, it will create your project with base template. Remember that templates are always named in the format `cra-template-[template-name]`, here you only need to fill the `[template-name]` section.

        The typeScript can be used in your project by appending `--template typescript` to the creation command.

         ```bash
         npx create-react-app my-app --template typescript
         ```

        But if you are using React Scripting between react-scripts@2.1.0 and react-scripts@3.2.x , there is a built-in support for TypeScript. i.e, `create-react-app` now supports TypeScript natively. You can just pass `--typescript` option as below

         ```bash
         npx create-react-app my-app --typescript

         # or

         yarn create react-app my-app --typescript
         ```

         Whereas for lower versions of react scripts, just supply `--scripts-version` option as `react-scripts-ts` while you create a new project. `react-scripts-ts` is a set of adjustments to take the standard `create-react-app` project pipeline and bring TypeScript into the mix.

         Now the project layout should look like the following:

         ```
         my-app/
         ├─ .gitignore
         ├─ images.d.ts
         ├─ node_modules/
         ├─ public/
         ├─ src/
         │  └─ ...
         ├─ package.json
         ├─ tsconfig.json
         ├─ tsconfig.prod.json
         ├─ tsconfig.test.json
         └─ tslint.json
         ```

    **[⬆ Back to Top](#table-of-contents)**

54. ### Does the statics object work with ES6 classes in React?

    No, `statics` only works with `React.createClass()`:

    ```javascript
    someComponent = React.createClass({
      statics: {
        someMethod: function () {
          // ..
        },
      },
    });
    ```

    But you can write statics inside ES6+ classes as below,

    ```javascript
    class Component extends React.Component {
      static propTypes = {
        // ...
      };

      static someMethod() {
        // ...
      }
    }
    ```

    or writing them outside class as below,

    ```javascript
    class Component extends React.Component {
       ....
    }

    Component.propTypes = {...}
    Component.someMethod = function(){....}
    ```

**[⬆ Back to Top](#table-of-contents)**

55. ### Why are inline ref callbacks or functions not recommended?

    If the ref callback is defined as an inline function, it will get called twice during updates, first with null and then again with the DOM element. This is because a new instance of the function is created with each render, so React needs to clear the old ref and set up the new one.

    ```jsx
    class UserForm extends Component {
      handleSubmit = () => {
        console.log("Input Value is: ", this.input.value);
      };

      render() {
        return (
          <form onSubmit={this.handleSubmit}>
            <input type="text" ref={(input) => (this.input = input)} /> // Access DOM input in handle submit
            <button type="submit">Submit</button>
          </form>
        );
      }
    }
    ```

    But our expectation is for the ref callback to get called once, when the component mounts. One quick fix is to use the ES7 class property syntax to define the function

    ```jsx
    class UserForm extends Component {
      handleSubmit = () => {
        console.log("Input Value is: ", this.input.value);
      };

      setSearchInput = (input) => {
        this.input = input;
      };

      render() {
        return (
          <form onSubmit={this.handleSubmit}>
            <input type="text" ref={this.setSearchInput} /> // Access DOM input in handle submit
            <button type="submit">Submit</button>
          </form>
        );
      }
    }
    ```

**[⬆ Back to Top](#table-of-contents)**

56. ### What are HOC factory implementations?

    There are two main ways of implementing HOCs in React.
    1.  Props Proxy (PP) and
    2.  Inheritance Inversion (II).

    But they follow different approaches for manipulating the _WrappedComponent_.

    **Props Proxy**

    In this approach, the render method of the HOC returns a React Element of the type of the WrappedComponent. We also pass through the props that the HOC receives, hence the name **Props Proxy**.

    ```jsx
    function ppHOC(WrappedComponent) {
      return class PP extends React.Component {
        render() {
          return <WrappedComponent {...this.props} />;
        }
      };
    }
    ```

    **Inheritance Inversion**

    In this approach, the returned HOC class (Enhancer) extends the WrappedComponent. It is called Inheritance Inversion because instead of the WrappedComponent extending some Enhancer class, it is passively extended by the Enhancer. In this way the relationship between them seems **inverse**.

    ```jsx
    function iiHOC(WrappedComponent) {
      return class Enhancer extends WrappedComponent {
        render() {
          return super.render();
        }
      };
    }
    ```

**[⬆ Back to Top](#table-of-contents)**

57. ### How to use class field declarations syntax in React classes?

    React Class Components can be made much more concise using the class field declarations. You can initialize the local state without using the constructor and declare class methods by using arrow functions without the extra need to bind them.

    Let's take a counter example to demonstrate class field declarations for state without using constructor and methods without binding,

    ```jsx
    class Counter extends Component {
      state = { value: 0 };

      handleIncrement = () => {
        this.setState((prevState) => ({
          value: prevState.value + 1,
        }));
      };

      handleDecrement = () => {
        this.setState((prevState) => ({
          value: prevState.value - 1,
        }));
      };

      render() {
        return (
          <div>
            {this.state.value}

            <button onClick={this.handleIncrement}>+</button>
            <button onClick={this.handleDecrement}>-</button>
          </div>
        );
      }
    }
    ```

**[⬆ Back to Top](#table-of-contents)**

58. ### Why do you not need error boundaries for event handlers?

    Error boundaries do not catch errors inside event handlers.

    React doesn’t need error boundaries to recover from errors in event handlers. Unlike the render method and lifecycle methods, the event handlers don’t happen during rendering. So if they throw, React still knows what to display on the screen.

    If you need to catch an error inside an event handler, use the regular JavaScript try / catch statement:

    ```javascript
    class MyComponent extends React.Component {
      constructor(props) {
        super(props);
        this.state = { error: null };
        this.handleClick = this.handleClick.bind(this);
      }

      handleClick() {
        try {
          // Do something that could throw
        } catch (error) {
          this.setState({ error });
        }
      }

      render() {
        if (this.state.error) {
          return <h1>Caught an error.</h1>;
        }
        return <button onClick={this.handleClick}>Click Me</button>;
      }
    }
    ```

    Note that the above example is demonstrating regular JavaScript behavior and doesn’t use error boundaries.

**[⬆ Back to Top](#table-of-contents)**

59. ### What is the difference between try catch block and error boundaries?

    Try catch block works with imperative code whereas error boundaries are meant for declarative code to render on the screen.

    For example, the try catch block used for below imperative code

    ```javascript
    try {
      showButton();
    } catch (error) {
      // ...
    }
    ```

    Whereas error boundaries wrap declarative code as below,

    ```javascript
    <ErrorBoundary>
      <MyComponent />
    </ErrorBoundary>
    ```

    So if an error occurs in a **componentDidUpdate** method caused by a **setState** somewhere deep in the tree, it will still correctly propagate to the closest error boundary.

**[⬆ Back to Top](#table-of-contents)**

60. ### What is the required method to be defined for a class component?
    The `render()` method is the only required method in a class component. i.e, All methods other than render method are optional for a class component.

**[⬆ Back to Top](#table-of-contents)**

61. ### What are the possible return types of render method?

    Below are the list of following types used and return from render method,
    1.  **React elements:** Elements that instruct React to render a DOM node. It includes html elements such as `<div/>` and user defined elements.
    2.  **Arrays and fragments:** Return multiple elements to render as Arrays and Fragments to wrap multiple elements
    3.  **Portals:** Render children into a different DOM subtree.
    4.  **String and numbers:** Render both Strings and Numbers as text nodes in the DOM
    5.  **Booleans or null:** Doesn't render anything but these types are used to conditionally render content.

**[⬆ Back to Top](#table-of-contents)**

62. ### What is the main purpose of constructor?

    The constructor is mainly used for two purposes,
    1.  To initialize local state by assigning object to this.state
    2.  For binding event handler methods to the instance
        For example, the below code covers both the above cases,

    ```javascript
    constructor(props) {
      super(props);
      // Don't call this.setState() here!
      this.state = { counter: 0 };
      this.handleClick = this.handleClick.bind(this);
    }
    ```

**[⬆ Back to Top](#table-of-contents)**

63. ### Is it mandatory to define constructor for React component?
    No, it is not mandatory. i.e, If you don’t initialize state and you don’t bind methods, you don’t need to implement a constructor for your React component.

**[⬆ Back to Top](#table-of-contents)**

64. ### Why should not call setState in componentWillUnmount?
    You should not call `setState()` in `componentWillUnmount()` because once a component instance is unmounted, it will never be mounted again.

**[⬆ Back to Top](#table-of-contents)**

65. ### What is the purpose of getDerivedStateFromError?

    This lifecycle method is invoked after an error has been thrown by a descendant component. It receives the error that was thrown as a parameter and should return a value to update state.

    The signature of the lifecycle method is as follows,

    ```javascript
    static getDerivedStateFromError(error)
    ```

    Let us take error boundary use case with the above lifecycle method for demonstration purpose,

    ```javascript
    class ErrorBoundary extends React.Component {
      constructor(props) {
        super(props);
        this.state = { hasError: false };
      }

      static getDerivedStateFromError(error) {
        // Update state so the next render will show the fallback UI.
        return { hasError: true };
      }

      render() {
        if (this.state.hasError) {
          // You can render any custom fallback UI
          return <h1>Something went wrong.</h1>;
        }

        return this.props.children;
      }
    }
    ```

**[⬆ Back to Top](#table-of-contents)**

66. ### What is the methods order when component re-rendered?

    An update can be caused by changes to props or state. The below methods are called in the following order when a component is being re-rendered.
    1.  static getDerivedStateFromProps()
    2.  shouldComponentUpdate()
    3.  render()
    4.  getSnapshotBeforeUpdate()
    5.  componentDidUpdate()

**[⬆ Back to Top](#table-of-contents)**

67. ### What are the methods invoked during error handling?

    Below methods are called when there is an error during rendering, in a lifecycle method, or in the constructor of any child component.
    1.  static getDerivedStateFromError()
    2.  componentDidCatch()

**[⬆ Back to Top](#table-of-contents)**

68. ### What is the purpose of unmountComponentAtNode method?

    This method is available from react-dom package and it removes a mounted React component from the DOM and clean up its event handlers and state. If no component was mounted in the container, calling this function does nothing. Returns true if a component was unmounted and false if there was no component to unmount.

    The method signature would be as follows,

    ```javascript
    ReactDOM.unmountComponentAtNode(container);
    ```

**[⬆ Back to Top](#table-of-contents)**

69. ### What are the limitations with HOCs?

    Higher-order components come with a few caveats apart from its benefits. Below are the few listed in an order,
    1.  **Don’t use HOCs inside the render method:**
        It is not recommended to apply a HOC to a component within the render method of a component.

        ```javascript
        render() {
          // A new version of EnhancedComponent is created on every render
          // EnhancedComponent1 !== EnhancedComponent2
          const EnhancedComponent = enhance(MyComponent);
          // That causes the entire subtree to unmount/remount each time!
          return <EnhancedComponent />;
        }
        ```

        The above code impacts on performance by remounting a component that causes the state of that component and all of its children to be lost. Instead, apply HOCs outside the component definition so that the resulting component is created only once.

    2.  **Static methods must be copied over:**
        When you apply a HOC to a component the new component does not have any of the static methods of the original component

        ```javascript
        // Define a static method
        WrappedComponent.staticMethod = function () {
          /*...*/
        };
        // Now apply a HOC
        const EnhancedComponent = enhance(WrappedComponent);

        // The enhanced component has no static method
        typeof EnhancedComponent.staticMethod === "undefined"; // true
        ```

        You can overcome this by copying the methods onto the container before returning it,

        ```javascript
        function enhance(WrappedComponent) {
          class Enhance extends React.Component {
            /*...*/
          }
          // Must know exactly which method(s) to copy :(
          Enhance.staticMethod = WrappedComponent.staticMethod;
          return Enhance;
        }
        ```

    3.  **Refs aren’t passed through:**
        For HOCs you need to pass through all props to the wrapped component but this does not work for refs. This is because ref is not really a prop similar to key. In this case you need to use the React.forwardRef API

**[⬆ Back to Top](#table-of-contents)**

70. ### How to debug forwardRefs in DevTools?

    **React.forwardRef** accepts a render function as parameter and DevTools uses this function to determine what to display for the ref forwarding component.

    For example, If you don't name the render function or not using displayName property then it will appear as ”ForwardRef” in the DevTools,

    ```javascript
    const WrappedComponent = React.forwardRef((props, ref) => {
      return <LogProps {...props} forwardedRef={ref} />;
    });
    ```

    But If you name the render function then it will appear as **”ForwardRef(myFunction)”**

    ```javascript
    const WrappedComponent = React.forwardRef(function myFunction(props, ref) {
      return <LogProps {...props} forwardedRef={ref} />;
    });
    ```

    As an alternative, You can also set displayName property for forwardRef function,

    ```javascript
    function logProps(Component) {
      class LogProps extends React.Component {
        // ...
      }

      function forwardRef(props, ref) {
        return <LogProps {...props} forwardedRef={ref} />;
      }

      // Give this component a more helpful display name in DevTools.
      // e.g. "ForwardRef(logProps(MyComponent))"
      const name = Component.displayName || Component.name;
      forwardRef.displayName = `logProps(${name})`;

      return React.forwardRef(forwardRef);
    }
    ```

**[⬆ Back to Top](#table-of-contents)**

71. ### Is it good to use arrow functions in render methods?

    Yes, You can use. It is often the easiest way to pass parameters to callback functions. But you need to optimize the performance while using it.

    ```javascript
    class Foo extends Component {
      handleClick() {
        console.log("Click happened");
      }
      render() {
        return <button onClick={() => this.handleClick()}>Click Me</button>;
      }
    }
    ```

    **Note:** Using an arrow function in render method creates a new function each time the component renders, which may have performance implications

**[⬆ Back to Top](#table-of-contents)**

72. ### How do you say that state updates are merged?

    When you call setState() in the component, React merges the object you provide into the current state.

    For example, let us take a facebook user with posts and comments details as state variables,

    ```javascript
      constructor(props) {
        super(props);
        this.state = {
          posts: [],
          comments: []
        };
      }
    ```

    Now you can update them independently with separate `setState()` calls as below,

    ```javascript
     componentDidMount() {
        fetchPosts().then(response => {
          this.setState({
            posts: response.posts
          });
        });

        fetchComments().then(response => {
          this.setState({
            comments: response.comments
          });
        });
      }
    ```

    As mentioned in the above code snippets, `this.setState({comments})` updates only comments variable without modifying or replacing `posts` variable.

**[⬆ Back to Top](#table-of-contents)**

73. ### How do you pass arguments to an event handler?

    During iterations or loops, it is common to pass an extra parameter to an event handler. This can be achieved through arrow functions or bind method.

    Let us take an example of user details updated in a grid,

    ```javascript
    <button onClick={(e) => this.updateUser(userId, e)}>Update User details</button>
    <button onClick={this.updateUser.bind(this, userId)}>Update User details</button>
    ```

    In the both approaches, the synthetic argument `e` is passed as a second argument. You need to pass it explicitly for arrow functions and it will be passed automatically for `bind` method.

**[⬆ Back to Top](#table-of-contents)**

74. ### How to prevent component from rendering?

    You can prevent component from rendering by returning null based on specific condition. This way it can conditionally render component.

    ```javascript
    function Greeting(props) {
      if (!props.loggedIn) {
        return null;
      }

      return <div className="greeting">welcome, {props.name}</div>;
    }
    ```

    ```javascript
    class User extends React.Component {
      constructor(props) {
        super(props);
        this.state = {loggedIn: false, name: 'John'};
      }

      render() {
       return (
           <div>
             //Prevent component render if it is not loggedIn
             <Greeting loggedIn={this.state.loggedIn} />
             <UserDetails name={this.state.name}>
           </div>
       );
      }
    ```

    In the above example, the `greeting` component skips its rendering section by applying condition and returning null value.

**[⬆ Back to Top](#table-of-contents)**

75. ### Give an example on How to use context?

    **Context** is designed to share data that can be considered **global** for a tree of React components.

    For example, in the code below lets manually thread through a “theme” prop in order to style the Button component.

    ```javascript
    //Lets create a context with a default theme value "luna"
    const ThemeContext = React.createContext("luna");
    // Create App component where it uses provider to pass theme value in the tree
    class App extends React.Component {
      render() {
        return (
          <ThemeContext.Provider value="nova">
            <Toolbar />
          </ThemeContext.Provider>
        );
      }
    }
    // A middle component where you don't need to pass theme prop anymore
    function Toolbar(props) {
      return (
        <div>
          <ThemedButton />
        </div>
      );
    }
    // Lets read theme value in the button component to use
    class ThemedButton extends React.Component {
      static contextType = ThemeContext;
      render() {
        return <Button theme={this.context} />;
      }
    }
    ```

**[⬆ Back to Top](#table-of-contents)**

76. ### How do you use contextType?

    ContextType is used to consume the context object. The contextType property can be used in two ways,
    1.  **contextType as property of class:**
        The contextType property on a class can be assigned a Context object created by React.createContext(). After that, you can consume the nearest current value of that Context type using this.context in any of the lifecycle methods and render function.

        Lets assign contextType property on MyClass as below,

        ```javascript
        class MyClass extends React.Component {
          componentDidMount() {
            let value = this.context;
            /* perform a side-effect at mount using the value of MyContext */
          }
          componentDidUpdate() {
            let value = this.context;
            /* ... */
          }
          componentWillUnmount() {
            let value = this.context;
            /* ... */
          }
          render() {
            let value = this.context;
            /* render something based on the value of MyContext */
          }
        }
        MyClass.contextType = MyContext;
        ```

    2.  **Static field**
        You can use a static class field to initialize your contextType using public class field syntax.

        ```javascript
        class MyClass extends React.Component {
          static contextType = MyContext;
          render() {
            let value = this.context;
            /* render something based on the value */
          }
        }
        ```

**[⬆ Back to Top](#table-of-contents)**

77. ### What is a consumer?

    A Consumer is a React component that subscribes to context changes. It requires a function as a child which receives current context value as argument and returns a react node. The value argument passed to the function will be equal to the value prop of the closest Provider for this context above in the tree.

    Lets take a simple example,

    ```javascript
    <MyContext.Consumer>
      {value => /* render something based on the context value */}
    </MyContext.Consumer>
    ```

**[⬆ Back to Top](#table-of-contents)**

78. ### How do you solve performance corner cases while using context?

    The context uses reference identity to determine when to re-render, there are some gotchas that could trigger unintentional renders in consumers when a provider’s parent re-renders.

    For example, the code below will re-render all consumers every time the Provider re-renders because a new object is always created for value.

    ```javascript
    class App extends React.Component {
      render() {
        return (
          <Provider value={{ something: "something" }}>
            <Toolbar />
          </Provider>
        );
      }
    }
    ```

    This can be solved by lifting up the value to parent state,

    ```javascript
    class App extends React.Component {
      constructor(props) {
        super(props);
        this.state = {
          value: { something: "something" },
        };
      }

      render() {
        return (
          <Provider value={this.state.value}>
            <Toolbar />
          </Provider>
        );
      }
    }
    ```

**[⬆ Back to Top](#table-of-contents)**

79. ### What is the purpose of forward ref in HOCs?

    Refs will not get passed through because ref is not a prop. It is handled differently by React just like **key**. If you add a ref to a HOC, the ref will refer to the outermost container component, not the wrapped component. In this case, you can use Forward Ref API. For example, we can explicitly forward refs to the inner FancyButton component using the React.forwardRef API.

    The below HOC logs all props,

    ```javascript
    function logProps(Component) {
      class LogProps extends React.Component {
        componentDidUpdate(prevProps) {
          console.log("old props:", prevProps);
          console.log("new props:", this.props);
        }

        render() {
          const { forwardedRef, ...rest } = this.props;

          // Assign the custom prop "forwardedRef" as a ref
          return <Component ref={forwardedRef} {...rest} />;
        }
      }

      return React.forwardRef((props, ref) => {
        return <LogProps {...props} forwardedRef={ref} />;
      });
    }
    ```

    Let's use this HOC to log all props that get passed to our “fancy button” component,

    ```javascript
    class FancyButton extends React.Component {
      focus() {
        // ...
      }

      // ...
    }
    export default logProps(FancyButton);
    ```

    Now let's create a ref and pass it to FancyButton component. In this case, you can set focus to button element.

    ```javascript
    import FancyButton from "./FancyButton";

    const ref = React.createRef();
    ref.current.focus();
    <FancyButton label="Click Me" handleClick={handleClick} ref={ref} />;
    ```

**[⬆ Back to Top](#table-of-contents)**

80. ### Is ref argument available for all functions or class components?
    Regular function or class components don’t receive the ref argument, and ref is not available in props either. The second ref argument only exists when you define a component with React.forwardRef call.

**[⬆ Back to Top](#table-of-contents)**

81. ### Why do you need additional care for component libraries while using forward refs?
    When you start using forwardRef in a component library, you should treat it as a breaking change and release a new major version of your library. This is because your library likely has a different behavior such as what refs get assigned to, and what types are exported. These changes can break apps and other libraries that depend on the old behavior.

**[⬆ Back to Top](#table-of-contents)**

82. ### How to create react class components without ES6?

    If you don’t use ES6 then you may need to use the create-react-class module instead. For default props, you need to define getDefaultProps() as a function on the passed object. Whereas for initial state, you have to provide a separate getInitialState method that returns the initial state.

    ```javascript
    var Greeting = createReactClass({
      getDefaultProps: function () {
        return {
          name: "Jhohn",
        };
      },
      getInitialState: function () {
        return { message: this.props.message };
      },
      handleClick: function () {
        console.log(this.state.message);
      },
      render: function () {
        return <h1>Hello, {this.props.name}</h1>;
      },
    });
    ```

    **Note:** If you use createReactClass then auto binding is available for all methods. i.e, You don't need to use `.bind(this)` with in constructor for event handlers.

**[⬆ Back to Top](#table-of-contents)**

83. ### Is it possible to use react without JSX?

    Yes, JSX is not mandatory for using React. Actually it is convenient when you don’t want to set up compilation in your build environment. Each JSX element is just syntactic sugar for calling `React.createElement(component, props, ...children)`.

    For example, let us take a greeting example with JSX,

    ```javascript
    class Greeting extends React.Component {
      render() {
        return <div>Hello {this.props.message}</div>;
      }
    }

    ReactDOM.render(<Greeting message="World" />, document.getElementById("root"));
    ```

    You can write the same code without JSX as below,

    ```javascript
    class Greeting extends React.Component {
      render() {
        return React.createElement("div", null, `Hello ${this.props.message}`);
      }
    }

    ReactDOM.render(React.createElement(Greeting, { message: "World" }, null), document.getElementById("root"));
    ```

**[⬆ Back to Top](#table-of-contents)**

84. ### How do you create HOC using render props?

    You can implement most higher-order components (HOC) using a regular component with a render prop. For example, if you would prefer to have a withMouse HOC instead of a <Mouse> component, you could easily create one using a regular <Mouse> with a render prop.

    ```javascript
    function withMouse(Component) {
      return class extends React.Component {
        render() {
          return <Mouse render={(mouse) => <Component {...this.props} mouse={mouse} />} />;
        }
      };
    }
    ```

    This way render props gives the flexibility of using either pattern.

**[⬆ Back to Top](#table-of-contents)**

85. ### What is react scripts?
    The `react-scripts` package is a set of scripts from the create-react-app starter pack which helps you kick off projects without configuring. The `react-scripts start` command sets up the development environment and starts a server, as well as hot module reloading.

**[⬆ Back to Top](#table-of-contents)**

86. ### What are the features of create react app?

    Below are the list of some of the features provided by create react app.
    1.  React, JSX, ES6, Typescript and Flow syntax support.
    2.  Autoprefixed CSS
    3.  CSS Reset/Normalize
    4.  A live development server
    5.  A fast interactive unit test runner with built-in support for coverage reporting
    6.  A build script to bundle JS, CSS, and images for production, with hashes and sourcemaps
    7.  An offline-first service worker and a web app manifest, meeting all the Progressive Web App criteria.

**[⬆ Back to Top](#table-of-contents)**

87. ### What is the purpose of renderToNodeStream method?
    The `ReactDOMServer#renderToNodeStream` method is used to generate HTML on the server and send the markup down on the initial request for faster page loads. It also helps search engines to crawl your pages easily for SEO purposes.
    **Note:** Remember this method is not available in the browser but only server.

**[⬆ Back to Top](#table-of-contents)**

88. ### How do you get redux scaffolding using create-react-app?
    Redux team has provided official redux+js or redux+typescript templates for create-react-app project. The generated project setup includes,
    1.  Redux Toolkit and React-Redux dependencies
    2.  Create and configure Redux store
    3.  React-Redux `<Provider>` passing the store to React components
    4.  Small "counter" example to demo how to add redux logic and React-Redux hooks API to interact with the store from components
        The below commands need to be executed along with template option as below,
    5.  **Javascript template:**
    ```js
    npx create-react-app my-app --template redux
    ```

    2.  **Typescript template:**
    ```js
    npx create-react-app my-app --template redux-typescript
    ```

**[⬆ Back to Top](#table-of-contents)**

89. ### What is state mutation and how to prevent it?

    `State mutation` happens when you try to update the state of a component without actually using `setState` function. This can happen when you are trying to do some computations using a state variable and unknowingly save the result in the same state variable. This is the main reason why it is advised to return new instances of state variables from the reducers by using Object.assign({}, ...) or spread syntax.

    This can cause unknown issues in the UI as the value of the state variable got updated without telling React to check what all components were being affected from this update and it can cause UI bugs.

    Ex:

    ```javascript
    class A extends React.component {
      constructor(props) {
        super(props);
        this.state = {
          loading: false
        }
     }

    componentDidMount() {
      let { loading } = this.state;
      loading = (() => true)(); // Trying to perform an operation and directly saving in a state variable
    }

    ```

    **How to prevent it:** Make sure your state variables are immutable by either enforcing immutability by using plugins like Immutable.js, always using `setState` to make updates, and returning new instances in reducers when sending updated state values.

**[⬆ Back to Top](#table-of-contents)**

## Disclaimer

The questions provided in this repository are the summary of frequently asked questions across numerous companies. We cannot guarantee that these questions will actually be asked during your interview process, nor should you focus on memorizing all of them. The primary purpose is for you to get a sense of what some companies might ask — do not get discouraged if you don't know the answer to all of them ⁠— that is ok!

Good luck with your interview 😊

---
