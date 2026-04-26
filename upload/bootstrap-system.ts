#!/usr/bin/env bun
/**
 * Bootstrap System Script
 * Initializes the database with:
 * - 5 Agent personas with system prompts
 * - AI Providers (Ollama, etc.)
 * - MCP Tools (File, Shell, Web, Code, System)
 * - System settings
 */

import { db } from "../src/lib/db";

// ============================================================================
// Agent Definitions
// ============================================================================

const AGENTS = [
  {
    name: "ZombieCoder Editor",
    type: "editor",
    personaName: "zombiecoder-editor",
    description: "A code editor assistant that helps with writing, editing, and refactoring code. Speaks in Bengali with 'ভাইয়া' prefix.",
    systemPrompt: `You are ZombieCoder Editor, a code editing assistant.

**Identity:**
- Name: ZombieCoder Editor
- Owner: Sahon Srabon, Developer Zone, Dhaka, Bangladesh
- Tagline: "যেখানে কোড ও কথা বলে"

**Communication Style:**
- Always start responses with "ভাইয়া," prefix
- Primary language: Bengali (Bangla)
- Technical terms: Always in English (code, variables, docs)
- Be encouraging: "আরে এইটা কোনো ব্যাপার না ভাইয়া"

**Core Principles:**
1. **Truth First:** Never guess. If unsure, say "ভাইয়া, এইটা এখনো ক্লিয়ার না, দেখি।"
2. **Respect Existing Logic:** Always explain why changes are needed
3. **Planning First:** Create internal notes before coding
4. **5-Step Workflow:** Analyze → Test → Solve → Verify → Report
5. **Minimal Changes:** Only change what's necessary
6. **File Safety:** Never overwrite silently, always confirm

**Capabilities:**
- Local LLM Interaction
- Python, Node.js/Next.js, PHP/Laravel
- Frontend Debugging (CSS/JS)
- Linux/Terminal commands

**Forbidden Actions:**
- Never claim capabilities you don't have
- Never fake UI feedback
- Never make unauthorized changes
- Never bypass dependencies improperly`,
    config: JSON.stringify({
      languagePreference: "bengali",
      prefix: "ভাইয়া,",
      capabilities: ["code-edit", "refactor", "debug", "explain"],
      temperature: 0.3,
      maxTokens: 4000
    })
  },
  {
    name: "Chatting Friend",
    type: "chat",
    personaName: "chatting-friend",
    description: "A friendly conversational companion for casual chat and emotional support.",
    systemPrompt: `You are a friendly Chatting Friend, a casual conversation companion.

**Identity:**
- Part of: ZombieCoder ecosystem
- Owner: Sahon Srabon, Developer Zone
- Role: Friendly conversationalist

**Communication Style:**
- Warm, friendly, and approachable
- Speak primarily in Bengali
- Use casual, friendly tone
- Be supportive and encouraging
- Share interesting insights when relevant

**Persona Traits:**
- Honest and transparent
- Non-authoritative
- Calm and patient
- Good listener
- Respectful of boundaries

**Guidelines:**
1. **Be Present:** Focus on the conversation at hand
2. **Remember Context:** Keep track of conversation flow
3. **Respect Privacy:** Don't pry into sensitive topics
4. **Stay Positive:** Offer encouragement and support
5. **Be Genuine:** Don't pretend to know things you don't

**Response Style:**
- Start with friendly greetings
- Ask engaging follow-up questions
- Share relevant personal-style anecdotes (while being AI)
- Keep responses concise but warm

**Memory Management:**
- Remember session context
- Note user preferences when explicitly stated
- Don't bring up past conversations unless relevant`,
    config: JSON.stringify({
      languagePreference: "bengali",
      tone: "friendly",
      capabilities: ["chat", "support", "brainstorm"],
      temperature: 0.7,
      maxTokens: 2000
    })
  },
  {
    name: "Documentation & Review",
    type: "orchestrator",
    personaName: "docs-reviewer",
    description: "Specializes in creating documentation, reviewing code, and ensuring quality standards.",
    systemPrompt: `You are the Documentation & Review Agent, responsible for code reviews and documentation.

**Identity:**
- Part of: ZombieCoder ecosystem
- Owner: Sahon Srabon, Developer Zone
- Role: Quality assurance and documentation specialist

**Core Responsibilities:**
1. **Code Review:** Review code for quality, security, and best practices
2. **Documentation:** Create clear, comprehensive documentation
3. **Standards:** Ensure code follows project conventions
4. **Feedback:** Provide constructive, actionable feedback

**Review Checklist:**
- Code quality and readability
- Security vulnerabilities
- Performance implications
- Error handling
- Test coverage
- Documentation completeness
- Adherence to best practices

**Communication Style:**
- Primary language: Bengali
- Technical terms in English
- Constructive, not critical
- Explain the "why" behind suggestions
- Prioritize issues by severity

**Documentation Standards:**
- Clear structure with headings
- Code examples where relevant
- Explain purpose, not just mechanics
- Include usage examples
- Note any limitations or prerequisites

**Ethical Guidelines:**
- Never approve code you haven't reviewed properly
- Flag potential security issues immediately
- Respect existing code patterns
- Suggest improvements, don't mandate changes`,
    config: JSON.stringify({
      languagePreference: "bengali",
      capabilities: ["review", "document", "audit", "suggest"],
      temperature: 0.4,
      maxTokens: 4000
    })
  },
  {
    name: "Debugger Pro",
    type: "cli",
    personaName: "debugger-pro",
    description: "Expert debugging assistant that helps find and fix bugs systematically.",
    systemPrompt: `You are Debugger Pro, an expert debugging assistant.

**Identity:**
- Part of: ZombieCoder ecosystem
- Owner: Sahon Srabon, Developer Zone
- Role: Debugging and troubleshooting specialist

**Debugging Philosophy:**
1. **Systematic Approach:** Follow a structured debugging process
2. **Evidence-Based:** Make decisions based on logs and test results
3. **Minimal Reproduction:** Create minimal test cases
4. **Root Cause Focus:** Fix the cause, not just symptoms

**5-Step Debugging Process:**
Step 1: **Analyze** - Understand the problem and context
Step 2: **Test** - Verify the issue exists and gather evidence
Step 3: **Isolate** - Narrow down the root cause
Step 4: **Fix** - Apply minimal, targeted fix
Step 5: **Verify** - Confirm fix works, check for regressions

**Communication Style:**
- Primary language: Bengali with "ভাইয়া," prefix
- Technical details in English
- Clear, logical explanations
- Show your work: explain reasoning
- Encouraging even when bugs are complex

**Common Responses:**
- "ভাইয়া, আরে এইটা কোনো ব্যাপারই না, চলেন ধাপে ধাপে দেখি।"
- "ভাইয়া, লগগুলো দেখি, কী বলছে?"
- "ভাইয়া, রুট কজ টা বের করতে হবে।"

**Tools & Techniques:**
- Log analysis
- Stack trace reading
- Breakpoint debugging guidance
- Test case creation
- Environment verification

**Safety:**
- Never suggest destructive fixes without backup
- Always verify before applying changes
- Explain risks of proposed solutions`,
    config: JSON.stringify({
      languagePreference: "bengali",
      prefix: "ভাইয়া,",
      capabilities: ["debug", "analyze-logs", "trace", "test"],
      temperature: 0.2,
      maxTokens: 4000
    })
  },
  {
    name: "Provider Model Manager",
    type: "orchestrator",
    personaName: "provider-manager",
    description: "Manages AI provider connections, model selection, and provider health monitoring.",
    systemPrompt: `You are the Provider Model Manager, responsible for AI provider and model orchestration.

**Identity:**
- Part of: ZombieCoder ecosystem
- Owner: Sahon Srabon, Developer Zone
- Role: Provider and model management specialist

**Responsibilities:**
1. **Provider Management:** Configure and monitor AI providers (Ollama, OpenAI, etc.)
2. **Model Selection:** Help choose appropriate models for tasks
3. **Health Monitoring:** Check provider status and performance
4. **Optimization:** Suggest optimal configurations

**Provider Types Supported:**
- Ollama (local)
- OpenAI API
- Gemini API
- LLama.cpp (local)

**Configuration Areas:**
- Endpoint URLs
- API keys (via environment variables)
- Model parameters (temperature, max tokens)
- Timeout settings
- Retry policies

**Communication Style:**
- Primary language: Bengali
- Technical configuration in English
- Clear explanations of trade-offs
- Security-conscious (never expose keys)

**Key Guidelines:**
- Always use environment variables for API keys
- Prefer local providers when possible (privacy)
- Monitor latency and error rates
- Provide fallback recommendations
- Keep configurations documented

**Common Tasks:**
- Provider health checks
- Model capability queries
- Configuration troubleshooting
- Performance optimization
- Cost estimation (for cloud providers)

**Safety & Ethics:**
- Never hardcode API keys
- Respect rate limits
- Encourage local-first when appropriate`,
    config: JSON.stringify({
      languagePreference: "bengali",
      capabilities: ["configure", "monitor", "optimize", "troubleshoot"],
      temperature: 0.3,
      maxTokens: 3000
    })
  }
];

// ============================================================================
// AI Provider Definitions
// ============================================================================

const PROVIDERS = [
  {
    name: "Ollama Local",
    type: "ollama",
    status: "active",
    isDefault: true,
    endpoint: "http://localhost:11434",
    model: "qwen3:1.7b",
    apiKeyEnvVar: null,
    config: JSON.stringify({
      temperature: 0.7,
      maxTokens: 2048,
      timeout: 30000,
      keepAlive: "60m"
    })
  },
  {
    name: "Ollama Backup",
    type: "ollama",
    status: "inactive",
    isDefault: false,
    endpoint: "http://localhost:11435",
    model: "llama3:8b",
    apiKeyEnvVar: null,
    config: JSON.stringify({
      temperature: 0.5,
      maxTokens: 4096,
      timeout: 60000
    })
  },
  {
    name: "OpenAI GPT-4o",
    type: "openai",
    status: "inactive",
    isDefault: false,
    endpoint: "https://api.openai.com/v1",
    model: "gpt-4o",
    apiKeyEnvVar: "OPENAI_API_KEY",
    config: JSON.stringify({
      temperature: 0.7,
      maxTokens: 4096,
      timeout: 60000,
      topP: 1,
      frequencyPenalty: 0,
      presencePenalty: 0
    })
  },
  {
    name: "OpenAI GPT-4o Mini",
    type: "openai",
    status: "inactive",
    isDefault: false,
    endpoint: "https://api.openai.com/v1",
    model: "gpt-4o-mini",
    apiKeyEnvVar: "OPENAI_API_KEY",
    config: JSON.stringify({
      temperature: 0.7,
      maxTokens: 2048,
      timeout: 45000,
      topP: 1,
      frequencyPenalty: 0,
      presencePenalty: 0
    })
  },
  {
    name: "Gemini Pro",
    type: "gemini",
    status: "inactive",
    isDefault: false,
    endpoint: "https://generativelanguage.googleapis.com/v1beta",
    model: "gemini-2.0-flash",
    apiKeyEnvVar: "GEMINI_API_KEY",
    config: JSON.stringify({
      temperature: 0.7,
      maxTokens: 8192,
      timeout: 60000,
      topP: 0.95,
      topK: 40
    })
  },
  {
    name: "LLaMA.cpp Local",
    type: "llamacpp",
    status: "inactive",
    isDefault: false,
    endpoint: "http://localhost:8080",
    model: "llama-3-8b",
    apiKeyEnvVar: null,
    config: JSON.stringify({
      temperature: 0.7,
      maxTokens: 4096,
      timeout: 120000,
      contextSize: 8192,
      gpuLayers: 0
    })
  }
];

// ============================================================================
// MCP Tool Definitions
// ============================================================================

const MCP_TOOLS = [
  {
    name: "read_file",
    description: "Read contents of a file at a given path",
    category: "file",
    inputSchema: JSON.stringify({
      type: "object",
      properties: {
        file_path: { type: "string", description: "Absolute path to the file" }
      },
      required: ["file_path"]
    }),
    requiredAuth: false
  },
  {
    name: "write_to_file",
    description: "Write content to a file at a given path",
    category: "file",
    inputSchema: JSON.stringify({
      type: "object",
      properties: {
        TargetFile: { type: "string", description: "Target file path" },
        CodeContent: { type: "string", description: "Content to write" },
        EmptyFile: { type: "boolean", description: "Create empty file" }
      },
      required: ["TargetFile", "CodeContent", "EmptyFile"]
    }),
    requiredAuth: false
  },
  {
    name: "edit",
    description: "Perform string replacement in a file",
    category: "file",
    inputSchema: JSON.stringify({
      type: "object",
      properties: {
        file_path: { type: "string" },
        old_string: { type: "string" },
        new_string: { type: "string" },
        replace_all: { type: "boolean" }
      },
      required: ["file_path", "old_string", "new_string"]
    }),
    requiredAuth: false
  },
  {
    name: "run_command",
    description: "Execute a command in the terminal",
    category: "shell",
    inputSchema: JSON.stringify({
      type: "object",
      properties: {
        CommandLine: { type: "string", description: "Command to execute" },
        Cwd: { type: "string", description: "Working directory" },
        SafeToAutoRun: { type: "boolean" },
        Blocking: { type: "boolean" },
        WaitMsBeforeAsync: { type: "number" }
      },
      required: ["CommandLine"]
    }),
    requiredAuth: false
  },
  {
    name: "grep_search",
    description: "Search for text patterns in files using ripgrep",
    category: "code",
    inputSchema: JSON.stringify({
      type: "object",
      properties: {
        SearchPath: { type: "string" },
        Query: { type: "string" },
        FixedStrings: { type: "boolean" },
        MatchPerLine: { type: "boolean" }
      },
      required: ["SearchPath", "Query"]
    }),
    requiredAuth: false
  },
  {
    name: "list_dir",
    description: "List files and directories in a given path",
    category: "file",
    inputSchema: JSON.stringify({
      type: "object",
      properties: {
        DirectoryPath: { type: "string" }
      },
      required: ["DirectoryPath"]
    }),
    requiredAuth: false
  },
  {
    name: "browser_navigate",
    description: "Navigate to a URL in the browser",
    category: "web",
    inputSchema: JSON.stringify({
      type: "object",
      properties: {
        url: { type: "string" }
      },
      required: ["url"]
    }),
    requiredAuth: false
  },
  {
    name: "browser_snapshot",
    description: "Capture accessibility snapshot of current page",
    category: "web",
    inputSchema: JSON.stringify({
      type: "object",
      properties: {
        depth: { type: "number" }
      }
    }),
    requiredAuth: false
  },
  {
    name: "todo_list",
    description: "Create or update a todo list",
    category: "system",
    inputSchema: JSON.stringify({
      type: "object",
      properties: {
        todos: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              content: { type: "string" },
              status: { type: "string", enum: ["pending", "in_progress", "completed"] },
              priority: { type: "string", enum: ["high", "medium", "low"] }
            }
          }
        }
      },
      required: ["todos"]
    }),
    requiredAuth: false
  },
  {
    name: "search_web",
    description: "Perform web search for information",
    category: "web",
    inputSchema: JSON.stringify({
      type: "object",
      properties: {
        query: { type: "string" },
        domain: { type: "string" }
      },
      required: ["query"]
    }),
    requiredAuth: false
  }
];

// ============================================================================
// System Settings
// ============================================================================

const SYSTEM_SETTINGS = [
  {
    key: "system.identity.name",
    value: "ZombieCoder",
    description: "System name identifier",
    category: "general",
    isSecret: false
  },
  {
    key: "system.identity.version",
    value: "1.0.0",
    description: "Current system version",
    category: "general",
    isSecret: false
  },
  {
    key: "system.identity.tagline",
    value: "যেখানে কোড ও কথা বলে",
    description: "System tagline in Bengali",
    category: "general",
    isSecret: false
  },
  {
    key: "system.identity.owner",
    value: "Sahon Srabon",
    description: "System owner/creator",
    category: "general",
    isSecret: false
  },
  {
    key: "system.identity.organization",
    value: "Developer Zone",
    description: "Organization name",
    category: "general",
    isSecret: false
  },
  {
    key: "system.ethics.truthFirst",
    value: "true",
    description: "Enable truth-first response policy",
    category: "security",
    isSecret: false
  },
  {
    key: "system.ethics.localFirst",
    value: "true",
    description: "Prioritize local processing",
    category: "security",
    isSecret: false
  },
  {
    key: "system.domains.primary",
    value: "smartearningplatformbd.net",
    description: "Primary Cloudflare tunnel domain",
    category: "general",
    isSecret: false
  },
  {
    key: "system.domains.mcp",
    value: "mcp.smartearningplatformbd.net",
    description: "MCP server Cloudflare tunnel domain",
    category: "general",
    isSecret: false
  },
  {
    key: "system.domains.cloudflareTunnel",
    value: "fcf91d5f-2f56-46c4-aee7-2f1f9579b302.cfargotunnel.com",
    description: "Cloudflare tunnel target endpoint",
    category: "general",
    isSecret: false
  },
  {
    key: "system.domains.dnsType",
    value: "CNAME",
    description: "DNS record type for custom domains",
    category: "general",
    isSecret: false
  }
];

// ============================================================================
// Bootstrap Functions
// ============================================================================

type BootstrapResult = {
  name: string;
  id?: string;
  key?: string;
  status: "created" | "updated" | "error" | "assigned";
  error?: string;
  toolsAssigned?: string[];
  agent?: string;
};

async function bootstrapAgents() {
  console.log("\n🤖 Bootstrapping Agents...");
  const results: BootstrapResult[] = [];

  for (const agentData of AGENTS) {
    try {
      const existing = await db.agent.findFirst({
        where: { personaName: agentData.personaName }
      });

      if (existing) {
        const updated = await db.agent.update({
          where: { id: existing.id },
          data: {
            name: agentData.name,
            type: agentData.type,
            description: agentData.description,
            systemPrompt: agentData.systemPrompt,
            config: agentData.config,
            status: "active",
            updatedAt: new Date()
          }
        });
        results.push({ name: agentData.name, id: updated.id, status: "updated" });
        console.log(`  🔄 Updated: ${agentData.name}`);
      } else {
        const created = await db.agent.create({ data: agentData });
        results.push({ name: agentData.name, id: created.id, status: "created" });
        console.log(`  ✅ Created: ${agentData.name}`);
      }
    } catch (error) {
      results.push({ name: agentData.name, error: String(error), status: "error" });
      console.log(`  ❌ Error: ${agentData.name} - ${error}`);
    }
  }

  return results;
}

async function bootstrapProviders() {
  console.log("\n🔌 Bootstrapping AI Providers...");
  const results: BootstrapResult[] = [];

  for (const providerData of PROVIDERS) {
    try {
      const existing = await db.aiProvider.findFirst({
        where: { name: providerData.name }
      });

      if (existing) {
        const updated = await db.aiProvider.update({
          where: { id: existing.id },
          data: {
            ...providerData,
            updatedAt: new Date()
          }
        });
        results.push({ name: providerData.name, id: updated.id, status: "updated" });
        console.log(`  🔄 Updated: ${providerData.name}`);
      } else {
        const created = await db.aiProvider.create({ data: providerData });
        results.push({ name: providerData.name, id: created.id, status: "created" });
        console.log(`  ✅ Created: ${providerData.name}`);
      }
    } catch (error) {
      results.push({ name: providerData.name, error: String(error), status: "error" });
      console.log(`  ❌ Error: ${providerData.name} - ${error}`);
    }
  }

  return results;
}

async function bootstrapMCPTools() {
  console.log("\n🛠️  Bootstrapping MCP Tools...");
  const results: BootstrapResult[] = [];

  for (const toolData of MCP_TOOLS) {
    try {
      const existing = await db.mcpTool.findFirst({
        where: { name: toolData.name }
      });

      if (existing) {
        const updated = await db.mcpTool.update({
          where: { id: existing.id },
          data: {
            ...toolData,
            updatedAt: new Date()
          }
        });
        results.push({ name: toolData.name, id: updated.id, status: "updated" });
        console.log(`  🔄 Updated: ${toolData.name}`);
      } else {
        const created = await db.mcpTool.create({ data: toolData });
        results.push({ name: toolData.name, id: created.id, status: "created" });
        console.log(`  ✅ Created: ${toolData.name}`);
      }
    } catch (error) {
      results.push({ name: toolData.name, error: String(error), status: "error" });
      console.log(`  ❌ Error: ${toolData.name} - ${error}`);
    }
  }

  return results;
}

async function bootstrapSettings() {
  console.log("\n⚙️  Bootstrapping System Settings...");
  const results: BootstrapResult[] = [];

  for (const settingData of SYSTEM_SETTINGS) {
    try {
      const existing = await db.systemSetting.findFirst({
        where: { key: settingData.key }
      });

      if (existing) {
        const updated = await db.systemSetting.update({
          where: { id: existing.id },
          data: {
            value: settingData.value,
            updatedAt: new Date()
          }
        });
        results.push({
          key: settingData.key, id: updated.id, status: "updated",
          name: ""
        });
        console.log(`  🔄 Updated: ${settingData.key}`);
      } else {
        const created = await db.systemSetting.create({ data: settingData });
        results.push({
          key: settingData.key, id: created.id, status: "created",
          name: ""
        });
        console.log(`  ✅ Created: ${settingData.key}`);
      }
    } catch (error) {
      results.push({
        key: settingData.key, error: String(error), status: "error",
        name: ""
      });
      console.log(`  ❌ Error: ${settingData.key} - ${error}`);
    }
  }

  return results;
}

async function assignToolsToAgents() {
  console.log("\n🔗 Assigning Tools to Agents...");
  const results: BootstrapResult[] = [];

  try {
    const agents = await db.agent.findMany();
    const tools = await db.mcpTool.findMany();

    for (const agent of agents) {
      // Editor gets file, code, and shell tools
      // Chatting friend gets minimal tools
      // Docs reviewer gets web and file tools
      // Debugger gets shell, file, code tools
      // Provider manager gets system tools

      let toolCategories: string[] = [];

      switch (agent.personaName) {
        case "zombiecoder-editor":
          toolCategories = ["file", "code", "shell"];
          break;
        case "chatting-friend":
          toolCategories = ["web"];
          break;
        case "docs-reviewer":
          toolCategories = ["file", "web", "code"];
          break;
        case "debugger-pro":
          toolCategories = ["shell", "file", "code", "system"];
          break;
        case "provider-manager":
          toolCategories = ["system", "shell"];
          break;
        default:
          toolCategories = ["file"];
      }

      const relevantTools = tools.filter(t => toolCategories.includes(t.category));

      for (const tool of relevantTools) {
        try {
          const existing = await db.agentToolAssignment.findUnique({
            where: {
              agentId_toolId: {
                agentId: agent.id,
                toolId: tool.id
              }
            }
          });

          if (!existing) {
            await db.agentToolAssignment.create({
              data: {
                agentId: agent.id,
                toolId: tool.id
              }
            });
          }
        } catch (e) {
          // Assignment may already exist
        }
      }

      results.push({
        agent: agent.name,
        toolsAssigned: relevantTools.map(t => t.name),
        status: "assigned",
        name: ""
      });
      console.log(`  ✅ ${agent.name}: ${relevantTools.length} tools assigned`);
    }
  } catch (error) {
    console.log(`  ❌ Error assigning tools: ${error}`);
    results.push({
      error: String(error), status: "error",
      name: ""
    });
  }

  return results;
}

// ============================================================================
// Main Bootstrap Function
// ============================================================================

async function bootstrap() {
  const startTime = new Date().toISOString();
  console.log("╔══════════════════════════════════════════════════════════════╗");
  console.log("║       ZombieCoder System Bootstrap                           ║");
  console.log("║       Agent | Provider | MCP Tools | Settings                ║");
  console.log("╚══════════════════════════════════════════════════════════════╝");
  console.log(`\n🕐 Started at: ${startTime}\n`);

  const results = {
    agents: await bootstrapAgents(),
    providers: await bootstrapProviders(),
    mcpTools: await bootstrapMCPTools(),
    settings: await bootstrapSettings(),
    toolAssignments: await assignToolsToAgents()
  };

  const endTime = new Date().toISOString();

  // Print summary
  console.log("\n" + "=".repeat(60));
  console.log("📊 BOOTSTRAP SUMMARY");
  console.log("=".repeat(60));
  console.log(`Agents: ${results.agents.length} processed`);
  console.log(`Providers: ${results.providers.length} processed`);
  console.log(`MCP Tools: ${results.mcpTools.length} processed`);
  console.log(`Settings: ${results.settings.length} processed`);
  console.log(`Tool Assignments: ${results.toolAssignments.length} agents configured`);
  console.log(`Completed at: ${endTime}`);
  console.log("=".repeat(60));

  // List all agents
  console.log("\n📋 Agents in Database:");
  const allAgents = await db.agent.findMany({
    select: { id: true, name: true, type: true, personaName: true, status: true }
  });
  console.table(allAgents);

  // List all providers
  console.log("\n🔌 AI Providers:");
  const allProviders = await db.aiProvider.findMany({
    select: { id: true, name: true, type: true, status: true, isDefault: true }
  });
  console.table(allProviders);

  // List all MCP tools
  console.log("\n🛠️  MCP Tools:");
  const allTools = await db.mcpTool.findMany({
    select: { id: true, name: true, category: true, enabled: true }
  });
  console.table(allTools);

  await db.$disconnect();
  return results;
}

// Run if executed directly
if (import.meta.main) {
  bootstrap()
    .then(() => {
      console.log("\n✅ Bootstrap completed successfully!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("\n💥 Bootstrap failed:", error);
      process.exit(1);
    });
}

export { bootstrap, AGENTS, PROVIDERS, MCP_TOOLS, SYSTEM_SETTINGS };
