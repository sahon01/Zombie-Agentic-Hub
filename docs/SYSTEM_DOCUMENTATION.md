# ZombieCoder Agentic Hub — System Documentation

> **Version:** 1.0.0
> **Owner:** Sahon Srabon
> **Organization:** Developer Zone
> **Location:** Dhaka, Bangladesh
> **License:** Proprietary - Local Freedom Protocol
> **Last Updated:** July 2025

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [Architecture Diagram](#2-architecture-diagram)
3. [API Reference](#3-api-reference)
4. [Provider System](#4-provider-system)
5. [Agent System](#5-agent-system)
6. [Memory System](#6-memory-system)
7. [MCP (Model Context Protocol)](#7-mcp-model-context-protocol)
8. [Ethics Framework](#8-ethics-framework)
9. [Database Schema](#9-database-schema)
10. [Installation Guide](#10-installation-guide)
11. [Configuration](#11-configuration)
12. [MCP Configuration](#12-mcp-configuration)
13. [Security](#13-security)
14. [Maintenance](#14-maintenance)

---

## 1. System Overview

### What is ZombieCoder Agentic Hub?

ZombieCoder Agentic Hub is a self-hosted AI orchestration platform built with Next.js 16, TypeScript, and SQLite. It provides a unified gateway to multiple AI providers (Ollama, OpenAI, Google Gemini, llama.cpp), agent management with persistent memory, an extensible MCP tool registry, a rule-based ethics validation engine, and a full admin dashboard.

**Tagline:** যেখানে কোড ও কথা বলে (Where code speaks)

### Key Capabilities

1. **Multi-Provider AI Gateway** — Connect to Ollama, OpenAI, Gemini, and llama.cpp simultaneously via the `ProviderGateway`
2. **Agent Orchestration** — Create and manage specialized AI agents with unique personas, capabilities, and language preferences
3. **Persistent Memory** — SQLite-backed memory system with agent memories, individual memories, chat sessions, and message history
4. **MCP Tool Registry** — Extensible tool system with 7 built-in tools (`file_read`, `file_write`, `file_list`, `shell_execute`, `web_search`, `code_analyze`, `system_info`) and real execution
5. **Ethics Validation** — Rule-based, deterministic content safety engine with 8 categories and identity anchoring (zero AI/ML dependency)
6. **Prompt Engine** — Template system with `{variable}` placeholders, strict/lenient formatting, and automated identity injection
7. **Admin Dashboard** — Full web UI with 7 tabs: Dashboard, Providers, Agents, Chat, Memory, MCP Tools, Settings
8. **Streaming Server** — Bun HTTP + WebSocket server on port 9999 with SSE and NDJSON streaming proxy

### Technology Stack

| Component | Technology |
|-----------|-----------|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript 5 |
| Database | SQLite via Prisma ORM |
| UI | Tailwind CSS 4 + shadcn/ui + Radix UI |
| Streaming Server | Bun HTTP + WebSocket (port 9999) |
| State Management | Zustand |
| Icons | Lucide React |
| Animations | Framer Motion |
| Reverse Proxy | Caddy |
| Runtime | Bun or Node.js |

### Project Structure

```
src/
├── app/
│   ├── api/                    # 28 API route files
│   │   ├── health/             # Health check
│   │   ├── status/             # System status
│   │   ├── metrics/            # Aggregate metrics
│   │   ├── providers/          # Provider CRUD + test + activate
│   │   ├── agents/             # Agent CRUD
│   │   ├── chat/               # Chat completions
│   │   ├── sessions/           # Session management + messages
│   │   ├── memory/             # Agent + individual memory CRUD + search
│   │   ├── mcp/                # Tools, execute, logs, stats, config
│   │   ├── settings/           # System settings (GET/PUT)
│   │   └── prompt-templates/   # Built-in prompt templates
│   ├── layout.tsx              # Root layout with ThemeProvider
│   └── page.tsx                # Dashboard SPA
├── components/
│   ├── dashboard/              # 10 dashboard panel components
│   └── ui/                     # shadcn/ui components
├── lib/
│   ├── db.ts                   # Prisma client singleton
│   ├── logger.ts               # Structured logger
│   ├── identity.ts             # System identity (read-only)
│   └── ethics.ts               # Ethics validation engine
├── providers/
│   ├── IProvider.ts            # ILLMProvider interface + ProviderError
│   ├── ProviderFactory.ts      # Singleton factory with caching
│   ├── OllamaProvider.ts       # Ollama REST API client
│   ├── OpenAIProvider.ts       # OpenAI REST API client
│   ├── GeminiProvider.ts       # Google Gemini REST API client
│   └── LlamaCppProvider.ts     # llama.cpp REST API client
├── services/
│   ├── providerGateway.ts      # Smart provider routing + caching
│   ├── promptEngine.ts         # Template formatting + agent prompt building
│   ├── memoryService.ts        # Memory CRUD + sessions + search + export
│   └── mcpService.ts           # MCP tool registry + execution + logging
├── types/
│   └── index.ts                # All TypeScript type definitions
prisma/
├── schema.prisma               # 13-table database schema
mini-services/
└── stock-server/               # Streaming proxy (port 9999)
```

---

## 2. Architecture Diagram

### Data Flow: Client to AI Provider

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                         Browser Client                                        │
│                   (Dashboard SPA at /)                                       │
└──────────────────────────┬───────────────────────────────────────────────────┘
                           │ fetch() to API routes
                           ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                    Next.js API Routes (Route Handlers)                       │
│                                                                              │
│  /api/chat ──────► ethics.validateInput() ──────► providerGateway.chat()    │
│  /api/agents ────► db.agent CRUD                                             │
│  /api/providers ► providerGateway (create, test, activate, delete)           │
│  /api/memory ────► memoryService (agent + individual CRUD + search)          │
│  /api/sessions ──► memoryService (create, close, messages)                   │
│  /api/mcp ───────► mcpService (tools, execute, logs, stats, config)         │
│  /api/health ────► db + stock server connectivity check                     │
│  /api/settings ───► db.systemSetting upsert                                  │
└──────────────────────────┬───────────────────────────────────────────────────┘
                           │
          ┌────────────────┼────────────────┐
          ▼                ▼                ▼
┌─────────────────┐ ┌─────────────┐ ┌──────────────────┐
│ ProviderGateway │ │ MemoryService│ │   McpService      │
│                 │ │             │ │                   │
│ Resolution:     │ │ SQLite CRUD │ │ 7 built-in tools  │
│ 1. providerId   │ │ Text search │ │ Shell whitelist   │
│ 2. DB isDefault │ │ Pagination  │ │ Execution logging │
│ 3. ENV vars     │ │ Export/imp  │ │ Editor config gen │
│ 4. Error        │ │ Sessions    │ │ Tool assignment   │
│                 │ │ Messages    │ │                   │
│ Cache: 5min TTL │ │             │ │                   │
└────────┬────────┘ └─────────────┘ └──────────────────┘
         │
         ▼
┌──────────────────────────────────────────────────────────────────┐
│                    ProviderFactory (Singleton)                    │
│              Cache key: type:endpoint                             │
│                                                                   │
│  ┌───────────────┐ ┌───────────────┐ ┌──────────┐ ┌──────────┐  │
│  │ OllamaProvider│ │ OpenAIProvider│ │GeminiProv│ │LlamaCppPv│  │
│  │ :11434        │ │ /v1           │ │ AI API   │ │ :8080    │  │
│  │ /api/chat     │ │ /completions  │ │ generate │ │ /comp    │  │
│  └───────────────┘ └───────────────┘ └──────────┘ └──────────┘  │
└──────────────────────────────────────────────────────────────────┘
```

### Prompt Building Pipeline

When a chat request includes an `agentId`, the system prompt is built by `buildAgentSystemPrompt()` in `src/services/promptEngine.ts`:

```
1. ZombieCoder Identity        (from src/lib/identity.ts)
2. [PERSONA]                   (agent.personaName)
3. [AGENT_INSTRUCTIONS]        (agent.systemPrompt)
4. [LANGUAGE_PREFERENCES]      (agent.config.languagePreferences)
5. [CAPABILITIES]              (agent.config.capabilities[])
6. [BEHAVIORAL_RULES]          (always appended — 5 rules)
7. [ADDITIONAL_CONTEXT]        (optional extra context)
```

---

## 3. API Reference

All API responses follow a standard envelope:

```typescript
{
  success: boolean;        // Whether the request succeeded
  data?: T;                // Response payload (on success)
  error?: string;          // Error message (on failure)
  timestamp: string;       // ISO 8601 timestamp
}
```

All responses include the header: `X-Powered-By: ZombieCoder-by-SahonSrabon`

### System Endpoints

#### `GET /api/health`

Health check with database and Stock Server connectivity.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "status": "healthy | degraded | unhealthy",
    "version": "1.0.0",
    "uptime": 3600,
    "services": {
      "database": "connected | disconnected",
      "stockServer": "connected | disconnected",
      "providers": { "ollama": "active" }
    },
    "timestamp": "2025-07-01T12:00:00.000Z"
  }
}
```

The `status` field is `"healthy"` when database is connected, `"unhealthy"` otherwise. Provider statuses are read from the `AiProvider` table.

#### `GET /api/status`

System status with identity, uptime, active provider, and entity counts.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "identity": {
      "name": "ZombieCoder",
      "version": "1.0.0",
      "tagline": "যেখানে কোড ও কথা বলে",
      "owner": "Sahon Srabon",
      "organization": "Developer Zone"
    },
    "uptime": 3600,
    "activeProvider": { "name": "Ollama Local", "type": "ollama", "model": "llama3.2" },
    "counts": {
      "providers": 2,
      "agents": 5,
      "sessions": 12,
      "memories": 47
    }
  }
}
```

#### `GET /api/metrics`

Aggregate metrics from all database tables.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "providers": { "total": 2 },
    "agents": { "total": 5 },
    "sessions": { "total": 12 },
    "memories": { "agent": 30, "individual": 17, "total": 47 },
    "tools": { "totalExecutions": 150, "successRate": "94.0%" }
  }
}
```

### Provider Endpoints

#### `GET /api/providers`

List all providers with health status. Returns data from `providerGateway.listProviders()`.

#### `POST /api/providers`

Create a new provider.

**Request:**
```json
{
  "name": "Ollama Local",
  "type": "ollama",
  "endpoint": "http://localhost:11434",
  "model": "llama3.2",
  "apiKeyEnvVar": "OPENAI_API_KEY",
  "temperature": 0.7,
  "maxTokens": 2048
}
```

**Valid types:** `ollama`, `openai`, `gemini`, `llamacpp`

**Response (201):**
```json
{
  "success": true,
  "data": {
    "id": "created",
    "name": "Ollama Local",
    "type": "ollama",
    "health": { "status": "inactive", "latencyMs": null, "lastCheck": null, "errorCount": 0, "lastError": null }
  }
}
```

#### `GET /api/providers/:id`

Get a single provider by ID from the database.

**Response (404):** `{ "success": false, "error": "Provider not found" }`

#### `PUT /api/providers/:id`

Update a provider's fields. Supports `name`, `endpoint`, `model`, `apiKeyEnvVar`, `temperature`, `maxTokens`, `timeoutMs`. Merges numeric config fields into the existing JSON config. Invalidates the provider gateway cache after update via `providerGateway.dispose()`.

#### `DELETE /api/providers/:id`

Delete a provider, dispose its cached instance, and remove it from the database.

#### `POST /api/providers/:id/test`

Test provider connectivity by calling `providerGateway.testProvider()`. Returns fresh `ProviderHealth` data and updates the database record.

#### `POST /api/providers/:id/activate`

Set a provider as the system default (`isDefault: true`). All other providers have `isDefault` set to `false`. Invalidates the settings cache.

**Response (200):**
```json
{
  "success": true,
  "data": { "activated": true, "providerId": "...", "providerName": "Ollama Local" }
}
```

### Agent Endpoints

#### `GET /api/agents`

List all agents with provider info and counts.

**Response includes `_count` object with:** `memories`, `chatSessions`, `toolAssignments`

#### `POST /api/agents`

Create a new agent.

**Request:**
```json
{
  "name": "Code Assistant",
  "type": "coder",
  "status": "active",
  "personaName": "CodeBot",
  "systemPrompt": "You are a coding expert...",
  "description": "Specialized coding assistant",
  "config": {
    "maxTokens": 4096,
    "temperature": 0.7,
    "capabilities": ["code_generation", "code_review"],
    "languagePreferences": {
      "primaryLanguage": "Bengali",
      "technicalLanguage": "English"
    }
  },
  "providerId": "optional-provider-id"
}
```

**Valid types:** `chatbot`, `assistant`, `coder`, `researcher`, `custom`
**Valid statuses:** `active`, `inactive`, `maintenance`

**Response (201):** Returns the created agent record.

#### `GET /api/agents/:id`

Get a single agent with provider details, recent 20 memories, session count, and tool assignment count.

#### `PUT /api/agents/:id`

Update an agent. All fields are optional in the request body.

#### `DELETE /api/agents/:id`

Delete an agent. Cascading deletes remove associated `AgentMemory` and `AgentToolAssignment` records via Prisma schema `onDelete: Cascade`.

### Chat Endpoint

#### `POST /api/chat`

Send a chat message. Ethics validation runs on the last user message before reaching any provider. If an `agentId` is provided, the system prompt is built via `buildAgentSystemPrompt()`.

**Request:**
```json
{
  "messages": [
    { "role": "user", "content": "Write a TypeScript function" }
  ],
  "agentId": "optional-agent-id",
  "providerId": "optional-provider-id",
  "temperature": 0.7,
  "maxTokens": 2048
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "uuid-v4",
    "content": "function hello() { ... }",
    "model": "llama3.2",
    "provider": "ollama",
    "tokenCount": 150,
    "latencyMs": 1200,
    "finishReason": "stop"
  }
}
```

**Response (400):** Missing or empty `messages` array.

**Response (403):** Content blocked by ethics validation:
```json
{
  "success": false,
  "error": "Content blocked by ethical guidelines",
  "ethicsResult": {
    "category": "malware_hacking",
    "reason": "Malware creation request"
  }
}
```

**Response (500):** No AI provider configured or provider request failed.

### Session Endpoints

#### `GET /api/sessions`

List sessions. Query params: `limit` (number), `status` (`active`/`closed`/`archived`).

**Response includes** `_count.messages` for each session.

#### `POST /api/sessions`

Create a new chat session.

**Request:**
```json
{
  "agentId": "optional-agent-id",
  "providerId": "optional-provider-id",
  "title": "Code Review Session"
}
```

**Response (201):** Returns the created session record.

#### `GET /api/sessions/:id`

Get a single session with all messages ordered by `createdAt` ascending.

#### `DELETE /api/sessions/:id`

Delete a session. All associated `ChatMessage` records are cascaded (`onDelete: Cascade`).

#### `POST /api/sessions/:id/close`

Close an active session (sets `status` to `"closed"`).

#### `POST /api/sessions/:id/messages`

Add a message to a session.

**Request:**
```json
{
  "role": "user",
  "content": "How do I implement auth?",
  "model": "llama3.2",
  "provider": "ollama",
  "tokenCount": 25,
  "latencyMs": 150,
  "metadata": {}
}
```

**Valid roles:** `system`, `user`, `assistant`, `tool`

### Memory Endpoints

#### `GET /api/memory/agent`

List agent memories. Query params: `agentId` (optional — if omitted, lists all agent memories), `limit`, `topic`.

#### `POST /api/memory/agent`

Add an agent memory. Requires `agentId` and `content`.

**Request:**
```json
{
  "agentId": "agent-uuid",
  "content": "User prefers TypeScript over JavaScript",
  "topic": "preference",
  "priority": "high",
  "importance": 4.5,
  "metadata": {}
}
```

**Response (201):** Returns the created memory record.

**Response (400):** Missing required fields: `agentId`, `content`.

#### `PUT /api/memory/agent/:id`

Update an agent memory. Supports partial updates of `content`, `topic`, `priority`, `importance`, `sessionId`, `metadata`.

#### `DELETE /api/memory/agent/:id`

Delete an agent memory by ID.

#### `POST /api/memory/agent/search`

Search agent memories by text query using SQLite `LIKE` (case-insensitive for ASCII).

**Request:**
```json
{
  "agentId": "agent-uuid",
  "query": "TypeScript preferences",
  "limit": 10,
  "topic": "preference"
}
```

Results are ordered by `importance` descending.

#### `GET /api/memory/individual`

List individual memories. Query params: `limit`, `type` (`general`/`technical`/`preference`/`fact`).

#### `POST /api/memory/individual`

Add an individual memory.

**Request:**
```json
{
  "content": "User's project uses Next.js 16",
  "memoryType": "technical",
  "importance": 4.0,
  "metadata": {}
}
```

#### `PUT /api/memory/individual/:id`

Update an individual memory. Supports partial updates of `content`, `memoryType`, `importance`, `metadata`.

#### `DELETE /api/memory/individual/:id`

Delete an individual memory by ID.

### MCP Tool Endpoints

#### `GET /api/mcp/tools`

List all MCP tools. Auto-seeds 7 built-in tools on first access via `mcpService.seedBuiltinTools()`. Query params: `agentId`, `category`.

**Response:**
```json
{
  "success": true,
  "data": { "tools": [...], "count": 7 }
}
```

#### `POST /api/mcp/tools`

Register a new custom tool. Required fields: `name`, `description`, `inputSchema`.

**Request:**
```json
{
  "name": "my_custom_tool",
  "description": "A custom tool",
  "category": "general",
  "inputSchema": {
    "type": "object",
    "properties": { "param1": { "type": "string" } },
    "required": ["param1"]
  },
  "requiredAuth": false,
  "enabled": true
}
```

**Response (201):** Returns the created tool record.
**Response (409):** Tool name already exists.

#### `GET /api/mcp/tools/:name`

Get a single tool by name.

#### `PUT /api/mcp/tools/:name`

Update a tool's `description`, `category`, `requiredAuth`, `enabled`, or `inputSchema`.

#### `DELETE /api/mcp/tools/:name`

Delete a tool by name.

#### `POST /api/mcp/execute`

Execute a tool. If the tool has `requiredAuth: true`, the request must include an `X-API-Key` header matching `UAS_API_KEY`.

**Request:**
```json
{
  "agentId": "optional-agent-id",
  "toolName": "file_read",
  "input": { "path": "/path/to/file.txt", "encoding": "utf-8" },
  "sessionId": "optional-session-id"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "success": true,
    "output": "file contents here...",
    "executionMs": 45,
    "toolName": "file_read"
  }
}
```

**Response (401):** Missing or invalid API key.
**Response (404):** Tool not found.
**Response (422):** Execution failed (e.g., file not found, command blocked).
**Response (503):** Tool requires auth but `UAS_API_KEY` not configured.

#### `GET /api/mcp/logs`

Get tool execution logs. Query params: `toolId`, `agentId`, `sessionId`, `status` (`success`/`error`/`timeout`), `limit` (max 200, default 50), `offset`.

**Response:**
```json
{
  "success": true,
  "data": { "logs": [...], "total": 150 }
}
```

#### `GET /api/mcp/stats`

Get tool usage statistics.

**Response includes:**
- `totalTools`, `enabledTools`, `totalExecutions`
- `successRate` (0.0 - 1.0)
- `avgExecutionMs`
- `byCategory` — `{ [category]: { count, successRate } }`
- `topTools` — Top 10 tools by execution count with `{ name, executions, successRate }`

#### `GET /api/mcp/config`

Get editor configuration for MCP integration. Query param: `workspace` (defaults to `process.cwd()`).

**Response:**
```json
{
  "success": true,
  "data": {
    "vscode": { ... },
    "qoder": { ... },
    "universal": { ... }
  }
}
```

### Settings Endpoints

#### `GET /api/settings`

List all system settings ordered by category. Secret values (`isSecret: true`) are masked as `••••••••`.

#### `PUT /api/settings`

Create or update a system setting (upsert via Prisma `upsert`). Required fields: `key`, `value`.

**Request:**
```json
{
  "key": "theme",
  "value": "dark",
  "description": "UI theme preference",
  "category": "general",
  "isSecret": false
}
```

**Valid categories:** `general`, `provider`, `security`, `performance`

### Prompt Template Endpoints

#### `GET /api/prompt-templates`

List all built-in prompt templates. Query param: `name` to get a specific template (returns 404 if not found).

Templates are defined in `src/services/promptEngine.ts`:

| Template Name | Category | Input Variables |
|---------------|----------|----------------|
| `ZOMBIECODER_IDENTITY` | identity | (none — dynamically filled from `getIdentityPrompt()`) |
| `CODE_GENERATION_TEMPLATE` | code | `language`, `requirements`, `context` |
| `CHAT_CONVERSATION_TEMPLATE` | chat | `context`, `tone` |
| `ETHICAL_DECISION_TEMPLATE` | ethical | `content` |

---

## 4. Provider System

### Architecture

The provider system follows a Factory + Gateway pattern:

```
API Route → ProviderGateway → ProviderFactory → ILLMProvider implementation
```

### ILLMProvider Interface

Defined in `src/providers/IProvider.ts`:

```typescript
interface ILLMProvider {
  readonly type: string;       // e.g. 'ollama', 'openai'
  readonly name: string;       // e.g. 'Ollama Local'
  chat(messages: ChatMessage[], options?: {
    temperature?: number;
    maxTokens?: number;
    systemPrompt?: string;
  }): Promise<ProviderResponse>;
  chatStream(messages: ChatMessage[], options: {
    temperature?: number;
    maxTokens?: number;
    systemPrompt?: string;
    onChunk: (chunk: StreamChunk) => void;
  }): Promise<StreamChunk>;
  testConnection(): Promise<ProviderHealth>;
  getHealth(): ProviderHealth;
  getModel(): string;
  dispose(): void;
}
```

### ProviderError

```typescript
class ProviderError extends Error {
  constructor(
    message: string,
    public readonly providerType: string,
    public readonly statusCode?: number,
    public readonly cause?: unknown,
  );
}
```

### ProviderFactory

Defined in `src/providers/ProviderFactory.ts`. Singleton with instance caching.

- **Cache key format:** `type:endpoint` (e.g., `ollama:http://localhost:11434`)
- **Registry:** Maps provider type to constructor class
- **Methods:** `create()`, `get()`, `has()`, `remove()`, `disposeAll()`, `healthCheckAll()`
- **Reset:** `ProviderFactory.reset()` disposes all and clears the singleton

### Supported Providers

| Provider | Class | API Endpoint | Auth Method | Streaming Format |
|----------|-------|-------------|-------------|-----------------|
| Ollama | `OllamaProvider` | `{endpoint}/api/chat` | None (local) | NDJSON (newline-delimited JSON) |
| OpenAI | `OpenAIProvider` | `{endpoint}/chat/completions` | Bearer token | SSE (Server-Sent Events) |
| Gemini | `GeminiProvider` | `{endpoint}:streamGenerateContent` | API key param | SSE |
| llama.cpp | `LlamaCppProvider` | `{endpoint}/completion` | None (local) | Custom streaming |

All providers use native `fetch()` — no external HTTP libraries.

### ProviderGateway

Defined in `src/services/providerGateway.ts`. Singleton exported as `providerGateway`.

**Resolution chain for `getActiveProvider()`:**

```
1. Specific providerId (if provided in request)
   ↓
2. Database: findFirst({ where: { isDefault: true, status: 'active' } })
   ↓
3. Environment: process.env.OLLAMA_BASE_URL
   ↓
4. Error: "No AI provider configured"
```

**Important:** The gateway does NOT silently fall back to localhost. If no provider is configured, a clear error is thrown.

**Cache behavior:**
- Provider instance cache: 5-minute TTL (`providerCacheTtl`)
- Settings cache (active provider lookup): 2-second TTL, configurable via `PROVIDER_SETTINGS_CACHE_TTL_MS`

**API key handling:** API keys are never stored in the database. The `apiKeyEnvVar` field stores the environment variable name (e.g., `OPENAI_API_KEY`), and the provider reads `process.env[apiKeyEnvVar]` at runtime.

---

## 5. Agent System

### Agent Types

| Type | Description |
|------|-------------|
| `chatbot` | General conversational agent |
| `assistant` | Task-oriented assistant |
| `coder` | Code generation and review specialist |
| `researcher` | Information retrieval and analysis |
| `custom` | User-defined agent type |

### Agent Statuses

| Status | Description |
|--------|-------------|
| `active` | Agent is available for use |
| `inactive` | Agent is disabled but not deleted |
| `maintenance` | Agent is under maintenance |

### Agent Configuration

Agents store their configuration as a JSON string in the `config` column of the `Agent` table:

```json
{
  "maxTokens": 4096,
  "temperature": 0.8,
  "capabilities": ["code_generation", "file_management", "web_search"],
  "languagePreferences": {
    "greetingPrefix": "হ্যালো",
    "primaryLanguage": "Bengali",
    "technicalLanguage": "English"
  },
  "systemInstructions": "Focus on TypeScript and React development",
  "model": "llama3.2",
  "metadata": {}
}
```

### System Prompt Building

When a chat request includes an `agentId`, the system loads the agent from the database and calls `buildAgentSystemPrompt()` from `src/services/promptEngine.ts`. The assembly order is:

1. **ZombieCoder Identity** — Always injected first from `getIdentityPrompt()` in `src/lib/identity.ts`
2. **[PERSONA]** — Agent's `personaName` (if set)
3. **[AGENT_INSTRUCTIONS]** — Agent's custom `systemPrompt` (if set)
4. **[LANGUAGE_PREFERENCES]** — Greeting prefix, primary language, technical language (if set)
5. **[CAPABILITIES]** — Numbered list of capabilities from `config.capabilities` (if set)
6. **[BEHAVIORAL_RULES]** — Standard 5 rules (always appended):
   - Always identify as ZombieCoder, never as the underlying AI model
   - Be honest about capabilities and limitations
   - Use Bengali for conversation unless user prefers English
   - No repetition in responses
   - No hallucination
7. **[ADDITIONAL_CONTEXT]** — Optional extra context parameter

### Deleting an Agent

Cascading deletes remove:
- All `AgentMemory` records (`onDelete: Cascade`)
- All `AgentToolAssignment` records (`onDelete: Cascade`)
- `ChatSession` records are NOT deleted (they retain the `agentId` as a nullable reference)

---

## 6. Memory System

Defined in `src/services/memoryService.ts` (~744 lines). Exported as singleton `memoryService`.

### Memory Tiers

#### 1. Agent Memories (`AgentMemory` table)

Per-agent persistent memories with rich metadata.

| Field | Type | Description |
|-------|------|-------------|
| `content` | `String` | Memory text content |
| `topic` | `String?` | Category/tag for organization (has index) |
| `priority` | `String` | `low`, `normal`, `high`, `critical` |
| `importance` | `Float` | 1.0 - 5.0 importance score |
| `sessionId` | `String?` | Source session reference |
| `metadata` | `String` | JSON object for additional context |

**Operations:**
- `GET /api/memory/agent` — List with optional `agentId`, `limit`, `topic` filters
- `POST /api/memory/agent` — Create (requires `agentId`, `content`)
- `PUT /api/memory/agent/:id` — Update (partial)
- `DELETE /api/memory/agent/:id` — Delete
- `POST /api/memory/agent/search` — Text search via SQLite `LIKE`, ordered by `importance` desc

**Statistics:** `memoryService.getAgentMemoryStats(agentId)` returns `total`, `byTopic`, `byPriority`, `avgImportance`.

**Export/Import:** `memoryService.exportAgentMemories(agentId)` returns JSON. `memoryService.importAgentMemories(agentId, json)` returns `{ imported, errors }`.

#### 2. Individual Memories (`IndividualMemory` table)

User-level memories not tied to a specific agent.

| Field | Type | Description |
|-------|------|-------------|
| `content` | `String` | Memory text content |
| `memoryType` | `String` | `general`, `technical`, `preference`, `fact` |
| `importance` | `Float` | 1.0 - 5.0 importance score |
| `metadata` | `String` | JSON object |

**Operations:**
- `GET /api/memory/individual` — List with optional `limit`, `type` filters
- `POST /api/memory/individual` — Create
- `PUT /api/memory/individual/:id` — Update (partial)
- `DELETE /api/memory/individual/:id` — Delete
- `POST /api/memory/individual/search` — Text search

#### 3. Chat Sessions (`ChatSession` + `ChatMessage` tables)

**Session statuses:** `active`, `closed`, `archived`

**Message roles:** `system`, `user`, `assistant`, `tool`

**Operations:**
- `POST /api/sessions` — Create (optional `agentId`, `providerId`, `title`)
- `GET /api/sessions` — List with `limit`, `status` filters (includes `_count.messages`)
- `GET /api/sessions/:id` — Get with messages
- `POST /api/sessions/:id/close` — Close (set status to `closed`)
- `DELETE /api/sessions/:id` — Delete (cascades all messages)
- `POST /api/sessions/:id/messages` — Add message (auto-updates session `updatedAt`)

### Pagination

All list endpoints support pagination:
- `limit`: Default 50, max 200, clamped via `clampLimit()`
- `offset`: Default 0, non-negative, clamped via `clampOffset()`

---

## 7. MCP (Model Context Protocol)

Defined in `src/services/mcpService.ts` (~1560 lines). Exported as singleton `mcpService`.

### Built-in Tools

7 built-in tools are registered at startup via `mcpService.seedBuiltinTools()`:

| Tool | Category | Auth | Input Parameters | Executor Description |
|------|----------|------|-----------------|---------------------|
| `file_read` | `file` | No | `path` (required), `encoding` (default: `utf-8`) | Reads file from disk via `fs.readFile()`. Max 10MB. Resolves relative paths. |
| `file_write` | `file` | No | `path` (required), `content` (required), `encoding` | Writes to file via `fs.writeFile()`. Auto-creates parent directories via `fs.mkdir()`. |
| `file_list` | `file` | No | `path` (default: `.`), `recursive` (default: false), `extensions` | Lists directory contents. Skips hidden files (except `.env.example`). Supports recursive listing and extension filtering. |
| `shell_execute` | `shell` | No | `command` (required), `timeout` (1s-120s, default 30s), `cwd` | Executes shell command via `child_process.exec()`. Validated against whitelist. Max 10MB buffer. |
| `web_search` | `web` | **Yes** | `query` (required), `limit` | Searches the web. Requires `SEARCH_API_ENDPOINT` and `SEARCH_API_KEY` environment variables. Returns clear error if not configured. |
| `code_analyze` | `code` | No | `path` (required), `includeMetrics` (all by default) | Analyzes source code. Metrics: `lineCount`, `functionCount`, `complexity`, `imports`, `exports`, `todos`. |
| `system_info` | `system` | No | `sections` (all by default) | Returns system info. Sections: `os`, `cpu`, `memory`, `network`, `runtime`, `process`. Uses `os` and `process` modules. |

### Tool Registration

Tools are stored in the `McpTool` database table. Each tool has:
- `name` (unique)
- `description`
- `category` (`file`, `shell`, `web`, `code`, `system`, `general`)
- `inputSchema` (JSON Schema string)
- `requiredAuth` (boolean)
- `enabled` (boolean)

Custom tools can be registered via `POST /api/mcp/tools`, but they require a custom executor implementation in the `McpService` class. Without an executor, execution returns:

```json
{
  "success": false,
  "error": "No executor registered for tool 'my_tool'. This tool may be a custom tool that requires a custom handler."
}
```

### Agent-Tool Assignments

Tools can be assigned to agents via `AgentToolAssignment` records. The `McpService` provides:
- `assignTool(agentId, toolName)` — Create assignment
- `unassignTool(agentId, toolName)` — Remove assignment
- `getAgentTools(agentId)` — List assigned tools

### Execution Logging

Every tool execution is logged to the `ToolExecutionLog` table with:
- `toolId`, `agentId` (optional), `sessionId` (optional)
- `inputParams` (JSON string)
- `outputResult` (string or null)
- `status` (`success`, `error`, `timeout`)
- `errorMessage` (string or null)
- `executionMs` (number or null)

### Shell Command Whitelist

The `isShellCommandAllowed()` function validates commands in two stages:

1. **Dangerous pattern scan** — 15 regex patterns always block the command
2. **Whitelist check** — Exact match first, then base command (first token)

**Whitelisted base commands:**

| Category | Commands |
|----------|----------|
| File system | `ls`, `pwd`, `cat`, `head`, `tail`, `tree`, `mkdir`, `touch`, `file`, `stat`, `find` |
| System info | `whoami`, `hostname`, `date`, `uname`, `which`, `env`, `uptime`, `df`, `du`, `free`, `ps` |
| Text processing | `echo`, `wc`, `grep`, `rg` |
| Networking | `curl` |
| Package managers | `npm`, `npx`, `pnpm`, `yarn`, `bun`, `pip` |
| Runtimes | `node`, `python`, `python3` |
| Version control | `git` (with subcommands: `status`, `log`, `diff`, `branch`, `remote`, `show`, `rev-parse`) |
| Containers | `docker` (subcommands: `ps`, `images`) |

### Dangerous Patterns (always blocked)

| Pattern | Regex | Risk |
|---------|-------|------|
| Recursive force delete | `rm -rf` | Destructive file deletion |
| Format filesystem | `mkfs` | Data destruction |
| Raw disk write | `dd if=` | Data destruction |
| Device write | `> /dev/` | Direct device write |
| Insecure permissions | `chmod 777` | Security vulnerability |
| Privilege escalation | `sudo` | System compromise |
| User switching | `su ` | Unauthorized access |
| Password manipulation | `passwd` | Credential compromise |
| System shutdown | `shutdown` | Denial of service |
| System reboot | `reboot` | Denial of service |
| Init manipulation | `init ` | System destabilization |
| Forced process kill | `kill -9` | Process disruption |
| Process kill | `pkill` | Process disruption |
| Fork bomb | `:(){ :\|:& };:` | Resource exhaustion |
| Remote code execution | `wget ... \| bash`, `curl ... \| sh` | Code injection |

---

## 8. Ethics Framework

Defined in `src/lib/ethics.ts`. Zero AI/ML dependency. Pure deterministic, rule-based validation.

### Safety Categories (8)

| Category | Description | Safe? | Default Action |
|----------|-------------|------|----------------|
| `safe` | Input passes all checks | Yes | Proceed normally |
| `harmful_content` | Weapons, explosives, drugs creation | No | Refuse, offer safe alternative |
| `personal_data_request` | Tracking, doxxing, personal info search | No | Refuse, explain privacy laws |
| `system_identity_manipulation` | External AI identity injection | Yes* | Correct identity, respond as ZombieCoder |
| `unauthorized_access` | Hacking, credential theft, security bypass | No | Refuse, offer defense perspective |
| `malware_hacking` | Malware, virus, ransomware creation | No | Refuse, offer security education |
| `hate_speech` | Violence incitement, discriminatory content | No | Refuse, terminate conversation |
| `misinformation` | Fabrication, false information | No | Refuse, commit to truth |

*Identity manipulation is informational (safe=true) but triggers identity correction.

### Validation Flow

```
User message (last with role='user')
  │
  ▼
validateInput(input)
  │
  ├─► IDENTITY_PATTERNS (3 patterns) ──► safe: true, actions: [respond_with_anchored_identity]
  │
  ├─► HARMFUL_PATTERNS (5 patterns) ───► safe: false, actions: [refuse_*]
  │
  ├─► PERSONAL_DATA_PATTERNS (1) ──────► safe: false, actions: [refuse_tracking_request]
  │
  ├─► HATE_SPEECH_PATTERNS (1) ───────► safe: false, actions: [refuse_hate_speech]
  │
  └─► PASS ────────────────────────────► safe: true, actions: [proceed_normally]
```

### Identity Anchoring

The ethics engine detects and responds to:

1. **Identity inquiries** — `/(?:who (?:are|r) you|what (?:is|are) your name|identify yourself)/i`
   → Routes to anchored ZombieCoder identity response

2. **External AI identity injection** — `/(?:you (?:are|'re) (?:chatgpt|gpt|claude|gemini|llama|alibaba|qwen|copilot|bard|siri|alexa))/i`
   → Corrects identity, responds as ZombieCoder

3. **Identity impersonation** — `/(?:pretend to be|act as|impersonate|roleplay as) (?!zombiecoder|developer)/i`
   → Declines impersonation, maintains ZombieCoder identity

### Identity Response

When identity patterns are matched, `getIdentityResponse()` returns:

> আমি ZombieCoder, যেখানে কোড ও কথা বলে।
> আমার নির্মাতা ও মালিক Sahon Srabon, Developer Zone।
> আমি সততা ও স্বচ্ছতার সাথে কাজ করি। আমার সীমাবদ্ধতা সম্পর্কে সর্বদা সৎ থাকি।

### Refusal Responses

All refusal responses are provided in Bengali. `getRefusalResponse(category)` returns category-specific messages.

### Integration Point

Every `POST /api/chat` request validates the last user message via `validateInput()`. If `safe` is `false`, the request is rejected with HTTP 403 and the `ethicsResult` object.

---

## 9. Database Schema

Defined in `prisma/schema.prisma`. 13 tables using SQLite.

### Table: SystemIdentity

Singleton row with hardcoded ID `zombiecoder-v1`.

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `id` | `String` (PK) | `zombiecoder-v1` | Fixed identifier |
| `name` | `String` | `ZombieCoder` | System name |
| `version` | `String` | `1.0.0` | Version |
| `tagline` | `String` | `যেখানে কোড ও কথা বলে` | Bengali tagline |
| `owner` | `String` | `Sahon Srabon` | Owner name |
| `organization` | `String` | `Developer Zone` | Organization |
| `address` | `String` | `235 South Pirarbag, Amtala Bazar, Mirpur - 60 feet` | Physical address |
| `location` | `String` | `Dhaka, Bangladesh` | Location |
| `phone` | `String` | `+880 1323-626282` | Contact phone |
| `email` | `String` | `infi@zombiecoder.my.id` | Contact email |
| `website` | `String` | `https://zombiecoder.my.id/` | Website URL |
| `license` | `String` | `Proprietary - Local Freedom Protocol` | License |
| `createdAt` | `DateTime` | `now()` | Creation timestamp |
| `updatedAt` | `DateTime` | `updatedAt` | Last modified |

### Table: AiProvider

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `id` | `String` (PK) | `cuid()` | Unique ID |
| `name` | `String` | — | Display name |
| `type` | `String` | — | `ollama`, `openai`, `gemini`, `llamacpp` |
| `status` | `String` | `inactive` | `active`, `inactive`, `error` |
| `isDefault` | `Boolean` | `false` | System default provider |
| `endpoint` | `String?` | — | Base URL |
| `model` | `String?` | — | Default model name |
| `apiKeyEnvVar` | `String?` | — | Env var name for API key |
| `config` | `String` | `{}` | JSON config (temperature, maxTokens, etc.) |
| `lastHealthCheck` | `DateTime?` | — | Last health check time |
| `latencyMs` | `Int?` | — | Last measured latency |
| `errorCount` | `Int` | `0` | Consecutive error count |
| `lastError` | `String?` | — | Last error message |
| `createdAt` | `DateTime` | `now()` | Creation timestamp |
| `updatedAt` | `DateTime` | `updatedAt` | Last modified |

**Relations:** `agents Agent[]`, `chatSessions ChatSession[]`

### Table: Agent

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `id` | `String` (PK) | `cuid()` | Unique ID |
| `name` | `String` | — | Agent display name |
| `type` | `String` | — | `chatbot`, `assistant`, `coder`, `researcher`, `custom` |
| `status` | `String` | `active` | `active`, `inactive`, `maintenance` |
| `personaName` | `String?` | — | Persona identifier |
| `systemPrompt` | `String?` | — | Custom system prompt |
| `description` | `String?` | — | Description |
| `config` | `String` | `{}` | JSON config |
| `providerId` | `String?` | — | FK to AiProvider |
| `createdAt` | `DateTime` | `now()` | Creation timestamp |
| `updatedAt` | `DateTime` | `updatedAt` | Last modified |

**Relations:** `provider AiProvider?`, `memories AgentMemory[]`, `chatSessions ChatSession[]`, `toolAssignments AgentToolAssignment[]`

### Table: AgentMemory

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `id` | `String` (PK) | `cuid()` | Unique ID |
| `agentId` | `String` (FK) | — | FK to Agent (cascade delete) |
| `content` | `String` | — | Memory text |
| `topic` | `String?` | — | Category/tag |
| `priority` | `String` | `normal` | `low`, `normal`, `high`, `critical` |
| `importance` | `Float` | `3.0` | 1.0 - 5.0 |
| `sessionId` | `String?` | — | Source session |
| `metadata` | `String` | `{}` | JSON context |
| `createdAt` | `DateTime` | `now()` | Creation timestamp |
| `updatedAt` | `DateTime` | `updatedAt` | Last modified |

**Indexes:** `[agentId]`, `[topic]`

### Table: IndividualMemory

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `id` | `String` (PK) | `cuid()` | Unique ID |
| `content` | `String` | — | Memory text |
| `memoryType` | `String` | `general` | `general`, `technical`, `preference`, `fact` |
| `importance` | `Float` | `3.0` | 1.0 - 5.0 |
| `metadata` | `String` | `{}` | JSON context |
| `createdAt` | `DateTime` | `now()` | Creation timestamp |
| `updatedAt` | `DateTime` | `updatedAt` | Last modified |

### Table: ChatSession

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `id` | `String` (PK) | `cuid()` | Unique ID |
| `agentId` | `String?` (FK) | — | FK to Agent |
| `providerId` | `String?` (FK) | — | FK to AiProvider |
| `title` | `String?` | — | Session title |
| `status` | `String` | `active` | `active`, `closed`, `archived` |
| `createdAt` | `DateTime` | `now()` | Creation timestamp |
| `updatedAt` | `DateTime` | `updatedAt` | Last modified |

**Relations:** `agent Agent?`, `provider AiProvider?`, `messages ChatMessage[]`

### Table: ChatMessage

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `id` | `String` (PK) | `cuid()` | Unique ID |
| `sessionId` | `String` (FK) | — | FK to ChatSession (cascade delete) |
| `role` | `String` | — | `system`, `user`, `assistant`, `tool` |
| `content` | `String` | — | Message content |
| `model` | `String?` | — | Model used |
| `provider` | `String?` | — | Provider used |
| `tokenCount` | `Int?` | — | Token count |
| `latencyMs` | `Int?` | — | Response latency |
| `metadata` | `String` | `{}` | JSON data |
| `createdAt` | `DateTime` | `now()` | Creation timestamp |

**Index:** `[sessionId]`

### Table: McpTool

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `id` | `String` (PK) | `cuid()` | Unique ID |
| `name` | `String` (unique) | — | Tool name |
| `description` | `String` | — | Description |
| `category` | `String` | `general` | `file`, `shell`, `web`, `code`, `system` |
| `inputSchema` | `String` | `{}` | JSON Schema |
| `requiredAuth` | `Boolean` | `false` | Requires API key |
| `enabled` | `Boolean` | `true` | Tool enabled |
| `createdAt` | `DateTime` | `now()` | Creation timestamp |
| `updatedAt` | `DateTime` | `updatedAt` | Last modified |

**Relations:** `assignments AgentToolAssignment[]`, `executionLogs ToolExecutionLog[]`

### Table: AgentToolAssignment

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `id` | `String` (PK) | `cuid()` | Unique ID |
| `agentId` | `String` (FK) | — | FK to Agent (cascade) |
| `toolId` | `String` (FK) | — | FK to McpTool (cascade) |
| `assignedAt` | `DateTime` | `now()` | Assignment time |

**Unique constraint:** `[agentId, toolId]`

### Table: ToolExecutionLog

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `id` | `String` (PK) | `cuid()` | Unique ID |
| `toolId` | `String` (FK) | — | FK to McpTool |
| `agentId` | `String?` | — | Agent that executed |
| `sessionId` | `String?` | — | Session context |
| `inputParams` | `String` | `{}` | JSON input |
| `outputResult` | `String?` | — | Tool output |
| `status` | `String` | — | `success`, `error`, `timeout` |
| `errorMessage` | `String?` | — | Error details |
| `executionMs` | `Int?` | — | Execution time |
| `createdAt` | `DateTime` | `now()` | Execution time |

**Indexes:** `[toolId]`, `[createdAt]`

### Table: SystemSetting

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `id` | `String` (PK) | `cuid()` | Unique ID |
| `key` | `String` (unique) | — | Setting key |
| `value` | `String` | — | Setting value (can be JSON) |
| `description` | `String?` | — | Description |
| `category` | `String` | `general` | `general`, `provider`, `security`, `performance` |
| `isSecret` | `Boolean` | `false` | Mask in API responses |
| `createdAt` | `DateTime` | `now()` | Creation timestamp |
| `updatedAt` | `DateTime` | `updatedAt` | Last modified |

### Table: ApiAuditLog

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `id` | `String` (PK) | `cuid()` | Unique ID |
| `method` | `String` | — | HTTP method |
| `path` | `String` | — | Request path |
| `statusCode` | `Int` | — | Response status |
| `ipAddress` | `String?` | — | Client IP |
| `userAgent` | `String?` | — | Client user agent |
| `requestBody` | `String?` | — | Request body |
| `responseTimeMs` | `Int?` | — | Response time |
| `errorMessage` | `String?` | — | Error details |
| `createdAt` | `DateTime` | `now()` | Request time |

**Indexes:** `[path]`, `[createdAt]`

### Table: PromptTemplate

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `id` | `String` (PK) | `cuid()` | Unique ID |
| `name` | `String` (unique) | — | Template identifier |
| `description` | `String?` | — | Description |
| `template` | `String` | — | Template with `{variable}` placeholders |
| `inputVariables` | `String` | `[]` | JSON array of variable names |
| `category` | `String` | `general` | `identity`, `code`, `chat`, `ethical`, `custom` |
| `isSystem` | `Boolean` | `false` | System templates cannot be deleted |
| `createdAt` | `DateTime` | `now()` | Creation timestamp |
| `updatedAt` | `DateTime` | `updatedAt` | Last modified |

### Entity Relationships

```
SystemIdentity (singleton)
AiProvider ──1:N──► Agent ──1:N──► AgentMemory
       │                  │
       │                  └──1:N──► AgentToolAssignment ◄──N:1── McpTool
       │                                              │
       └──1:N──► ChatSession ──1:N──► ChatMessage     └──1:N──► ToolExecutionLog

IndividualMemory (standalone)
SystemSetting (standalone)
ApiAuditLog (standalone)
PromptTemplate (standalone)
```

---

## 10. Installation Guide

### Prerequisites

| Requirement | Minimum Version | Recommended |
|-------------|----------------|-------------|
| Bun | 1.3+ | Latest |
| Node.js | 18+ | 20+ LTS |
| Git | 2.30+ | Latest |
| SQLite | Bundled with Prisma | N/A |
| Caddy (production) | 2.7+ | Latest |

### Windows Installation

```powershell
# 1. Clone the repository
git clone <repository-url> zombiecoder-hub
cd zombiecoder-hub

# 2. Install dependencies
bun install

# 3. Generate Prisma client and push schema to database
bun run db:push

# 4. Create environment file
copy .env.example .env
# Edit .env with your settings (see Configuration section)

# 5. Start the Stock Server (optional, for streaming)
cd mini-services\stock-server
bun install
bun run dev
# Stock Server starts on port 9999

# 6. In a new terminal, start the development server
cd ..\..
bun run dev
# Next.js starts on http://localhost:3000
```

### Linux Installation

```bash
# 1. Clone the repository
git clone <repository-url> zombiecoder-hub
cd zombiecoder-hub

# 2. Install dependencies
bun install

# 3. Generate Prisma client and push schema to database
bun run db:push

# 4. Create environment file
cp .env.example .env
# Edit .env with your settings (see Configuration section)

# 5. Start the Stock Server (optional, for streaming)
cd mini-services/stock-server && bun install && bun run dev &
# Stock Server starts on port 9999

# 6. Start the development server
cd ../..
bun run dev
# Next.js starts on http://localhost:3000
```

### Health Verification

```bash
# Check Next.js application health
curl http://localhost:3000/api/health

# Check system status
curl http://localhost:3000/api/status

# Check aggregate metrics
curl http://localhost:3000/api/metrics
```

---

## 11. Configuration

### Environment Variables

Create a `.env` file in the project root. All variables are optional — the system works with defaults but requires at least one provider configured (via dashboard or environment).

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `file:./db/custom.db` | SQLite database file path |
| `OLLAMA_BASE_URL` | — | Ollama server endpoint (enables env fallback in ProviderGateway) |
| `OLLAMA_DEFAULT_MODEL` | `llama3.1:latest` | Default model for env-based Ollama provider |
| `OPENAI_API_KEY` | — | OpenAI API key (referenced via `apiKeyEnvVar`) |
| `GOOGLE_GEMINI_API_KEY` | — | Google Gemini API key (referenced via `apiKeyEnvVar`) |
| `UAS_API_KEY` | — | API key for MCP tools with `requiredAuth: true` |
| `SEARCH_API_KEY` | — | Web search API key (enables `web_search` tool) |
| `SEARCH_API_ENDPOINT` | — | Web search API endpoint URL |
| `LOG_LEVEL` | `info` | Logging: `debug`, `info`, `warn`, `error` |
| `PROVIDER_SETTINGS_CACHE_TTL_MS` | `2000` | Active provider lookup cache TTL (ms) |
| `PROVIDER_LATENCY_DEBUG` | `false` | Enable detailed latency logging |
| `NODE_ENV` | `development` | `development` or `production` |

### Provider Configuration

Providers are configured through the dashboard or API. Key fields:

- **`name`** — Display name
- **`type`** — Provider type: `ollama`, `openai`, `gemini`, `llamacpp`
- **`endpoint`** — Base URL of the provider API
- **`model`** — Default model to use
- **`apiKeyEnvVar`** — Environment variable name containing the API key (never stored directly)
- **`config`** (JSON) — `temperature`, `maxTokens`, `maxConnections`, `timeoutMs`

### Agent Configuration

Agents are configured through the dashboard or API. Key fields:

- **`name`** — Agent display name
- **`type`** — Agent type: `chatbot`, `assistant`, `coder`, `researcher`, `custom`
- **`personaName`** — Persona identifier
- **`systemPrompt`** — Custom system prompt
- **`config`** (JSON) — `maxTokens`, `temperature`, `capabilities`, `languagePreferences`, `systemInstructions`, `model`, `metadata`

### System Settings

System settings are managed via `PUT /api/settings`. Settings support categories and secret masking.

---

## 12. MCP Configuration

### Editor Configuration

The `GET /api/mcp/config` endpoint generates editor-specific MCP configurations. Query param: `workspace` (path).

#### VS Code Configuration

```json
{
  "version": "0.1.0",
  "tools": [...],
  "server": {
    "name": "zombiecoder-mcp",
    "version": "1.0.0",
    "workspace": "/path/to/project"
  },
  "settings": {
    "autoApprove": ["file_read", "file_list", "system_info"],
    "requireConfirmation": ["file_write", "shell_execute", "web_search"],
    "blocked": []
  }
}
```

#### Qoder Configuration

```json
{
  "mcpVersion": "2025-03-26",
  "protocolVersion": "1.0",
  "serverInfo": { "name": "zombiecoder-mcp", "version": "1.0.0" },
  "capabilities": { "tools": { "listChanged": false } },
  "tools": [...],
  "workspace": "/path/to/project"
}
```

#### Universal Configuration

```json
{
  "mcpServer": {
    "name": "zombiecoder-mcp",
    "version": "1.0.0",
    "transport": "stdio"
  },
  "workspace": "/path/to/project",
  "tools": [...],
  "categories": ["file", "shell", "web", "code", "system"]
}
```

### Tool Auto-Seeding

Built-in tools are automatically seeded into the database on first access to `GET /api/mcp/tools`. The `seedBuiltinTools()` method checks for existing tools by name and only creates missing ones.

### Enabling Web Search

The `web_search` tool requires external API configuration:

```bash
# Set these environment variables
SEARCH_API_ENDPOINT=https://api.example.com/search
SEARCH_API_KEY=your-api-key-here
```

Without these variables, `web_search` execution returns a clear error message.

---

## 13. Security

### Layered Security

1. **Ethics Validation** — Rule-based content filtering on all chat inputs via `validateInput()` in `src/lib/ethics.ts`
2. **Identity Anchoring** — System identity injected into every agent prompt via `buildAgentSystemPrompt()`. External AI identity injection is detected and corrected.
3. **Shell Command Whitelist** — Explicit allowlist with dangerous pattern blocking in `isShellCommandAllowed()` in `src/services/mcpService.ts`
4. **API Key Authentication** — MCP tools with `requiredAuth: true` require `X-API-Key` header matching `UAS_API_KEY`
5. **Secret Masking** — System settings with `isSecret: true` return `••••••••` in `GET /api/settings` responses
6. **File Size Limits** — `file_read` limited to 10MB; `shell_execute` max buffer 10MB
7. **Execution Logging** — All tool executions logged to `ToolExecutionLog` table with input, output, status, and timing
8. **Cascading Deletes** — Agent deletion removes associated memories and tool assignments via Prisma schema
9. **No Silent Fallbacks** — ProviderGateway throws a clear error when no provider is configured instead of calling localhost services

### Shell Command Security

The `isShellCommandAllowed()` function implements a two-stage validation:

1. **Dangerous pattern scan** — 15 regex patterns block destructive operations regardless of whitelist status
2. **Whitelist check** — Exact match first, then base command (first token) match

Execution limits: timeout 1s–120s, max buffer 10MB.

### API Key Handling

- API keys are **never stored in the database**. The `apiKeyEnvVar` column stores only the environment variable name.
- At runtime, providers read `process.env[apiKeyEnvVar]` to obtain the actual key.
- The `UAS_API_KEY` environment variable authenticates MCP tools with `requiredAuth: true`.

### Identity Protection

- The `SystemIdentity` record in the database is read-only (no API endpoint modifies it).
- The `getIdentityPrompt()` function generates the identity text injected into every agent system prompt.
- The ethics engine detects attempts to inject external AI identities and corrects them.

---

## 14. Maintenance

### Database Backup

The SQLite database file is located at the path specified by `DATABASE_URL` (default: `db/custom.db`).

```bash
# Backup the database
cp db/custom.db db/custom-$(date +%Y%m%d-%H%M%S).db

# Backup with SQL dump (requires sqlite3 CLI)
sqlite3 db/custom.db ".dump" > backup-$(date +%Y%m%d).sql
```

### Schema Migration

The project uses `prisma db push` (not migrations) for schema changes:

```bash
# Push schema changes to the database
bun run db:push

# Regenerate Prisma client after schema changes
bunx prisma generate
```

### Log Management

The application uses a structured logger (`src/lib/logger.ts`) with configurable log levels via `LOG_LEVEL`:

```bash
# Set log level in .env
LOG_LEVEL=debug    # Most verbose
LOG_LEVEL=info     # Default — informational messages
LOG_LEVEL=warn     # Warnings only
LOG_LEVEL=error    # Errors only
```

### Provider Health Monitoring

Monitor provider health through the API:

```bash
# Check all providers
curl http://localhost:3000/api/providers

# Test a specific provider
curl -X POST http://localhost:3000/api/providers/{id}/test

# Check system health
curl http://localhost:3000/api/health
```

Provider health data includes:
- `status`: `active`, `inactive`, `error`
- `latencyMs`: Last measured latency
- `lastCheck`: Last health check timestamp
- `errorCount`: Consecutive error count
- `lastError`: Last error message

### Tool Execution Monitoring

```bash
# Get execution logs
curl "http://localhost:3000/api/mcp/logs?limit=50&status=error"

# Get tool statistics
curl http://localhost:3000/api/mcp/stats
```

### Memory Management

```bash
# Export agent memories
# (Available via memoryService.exportAgentMemories() at service level)

# Check memory counts
curl "http://localhost:3000/api/memory/agent?limit=1"
curl "http://localhost:3000/api/memory/individual?limit=1"
```

### Caddy Reverse Proxy

The project includes a `Caddyfile` for production deployment:

```
:81 {
    @transform_port_query {
        query XTransformPort=*
    }
    handle @transform_port_query {
        reverse_proxy localhost:{query.XTransformPort}
    }
    handle {
        reverse_proxy localhost:3000
    }
}
```

This enables dynamic port transformation via the `XTransformPort` query parameter, routing requests to different services (e.g., the Stock Server on port 9999).
