// ============================================================================
// Ollama Agent Test Suite - Clean Version (No Secrets)
// ============================================================================

import { spawn } from 'child_process';
import { promisify } from 'util';
import fs from 'fs/promises';
import path from 'path';

// ============================================================================
// Type Definitions
// ============================================================================

interface AgentTestResult {
  agentName: string;
  status: 'success' | 'error' | 'timeout';
  response?: string;
  error?: string;
  duration: number;
  timestamp: Date;
}

interface MCPConfigResult {
  serverName: string;
  status: 'success' | 'error' | 'timeout';
  response?: string;
  error?: string;
  duration: number;
  timestamp: Date;
}

interface TestSuiteResults {
  timestamp: Date;
  totalAgents: number;
  successfulAgents: number;
  totalMCPServers: number;
  successfulMCPServers: number;
  agentResults: AgentTestResult[];
  mcpResults: MCPConfigResult[];
}

// ============================================================================
// Configuration
// ============================================================================

const CONFIG = {
  OLLAMA_BASE_URL: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
  DEFAULT_MODEL: process.env.OLLAMA_DEFAULT_MODEL || 'gemma3:1b',
  API_KEY: process.env.OLLAMA_API_KEY || 'your_ollama_api_key_here',
  TEST_TIMEOUT: 30000, // 30 seconds
  MAX_RETRIES: 3,
  RETRY_DELAY: 2000, // 2 seconds
};

// ============================================================================
// Utility Functions
// ============================================================================

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  return `${(ms / 60000).toFixed(1)}m`;
}

function getCurrentTimestamp(): string {
  return new Date().toISOString();
}

// ============================================================================
// Ollama API Functions
// ============================================================================

async function testOllamaConnection(): Promise<boolean> {
  try {
    const response = await fetch(`${CONFIG.OLLAMA_BASE_URL}/api/version`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${CONFIG.API_KEY}`,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(5000),
    });

    return response.ok;
  } catch (error) {
    console.error('❌ Ollama connection failed:', error);
    return false;
  }
}

async function testAgentWithOllama(agentName: string, prompt: string): Promise<AgentTestResult> {
  const startTime = Date.now();
  const timestamp = new Date();

  try {
    const response = await fetch(`${CONFIG.OLLAMA_BASE_URL}/api/generate`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${CONFIG.API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: CONFIG.DEFAULT_MODEL,
        prompt: `[${agentName}] ${prompt}`,
        stream: false,
        options: {
          temperature: 0.7,
          max_tokens: 256,
        },
      }),
      signal: AbortSignal.timeout(CONFIG.TEST_TIMEOUT),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    const duration = Date.now() - startTime;

    return {
      agentName,
      status: 'success',
      response: data.response || 'No response generated',
      duration,
      timestamp,
    };
  } catch (error) {
    const duration = Date.now() - startTime;
    return {
      agentName,
      status: error instanceof Error && error.name === 'AbortError' ? 'timeout' : 'error',
      error: error instanceof Error ? error.message : 'Unknown error',
      duration,
      timestamp,
    };
  }
}

// ============================================================================
// MCP Server Configuration Test
// ============================================================================

async function testMCPServers(): Promise<MCPConfigResult[]> {
  const results: MCPConfigResult[] = [];
  const mcpServers = [
    { name: "browser", url: "https://broadfield-dev-browser.hf.space/gradio_api/mcp/sse" },
    { name: "huggingface", url: "https://huggingface.co/mcp", auth: "Bearer your_huggingface_token_here" },
    { name: "figma-remote", url: "https://mcp.figma.com/mcp" },
    { name: "jina-search", url: "https://Svngoku-jina-search-mcp.hf.space/gradio_api/mcp/sse" },
    { name: "multi-agent-research", url: "https://Agents-MCP-Hackathon-multi-agent-deep-research.hf.space/gradio_api/mcp/sse" },
    { name: "websearch", url: "https://victor-websearch.hf.space/gradio_api/mcp/sse" },
    { name: "z-image-turbo", url: "https://mrfakename-Z-Image-Turbo.hf.space/gradio_api/mcp/sse" }
  ];

  console.log("\n🔌 Testing MCP Server Configurations...\n");

  for (const server of mcpServers) {
    const startTime = Date.now();
    const timestamp = new Date();

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };

      if (server.auth) {
        headers['Authorization'] = server.auth;
      }

      const response = await fetch(server.url, {
        method: 'GET',
        headers,
        signal: AbortSignal.timeout(10000),
      });

      const duration = Date.now() - startTime;
      
      results.push({
        serverName: server.name,
        status: response.ok ? 'success' : 'error',
        response: response.ok ? `HTTP ${response.status}` : undefined,
        error: response.ok ? undefined : `HTTP ${response.status}: ${response.statusText}`,
        duration,
        timestamp,
      });

      console.log(`${response.ok ? '✅' : '❌'} ${server.name}: ${response.status} (${formatDuration(duration)})`);
    } catch (error) {
      const duration = Date.now() - startTime;
      
      results.push({
        serverName: server.name,
        status: 'error',
        error: error instanceof Error ? error.message : 'Unknown error',
        duration,
        timestamp,
      });

      console.log(`❌ ${server.name}: Error (${formatDuration(duration)})`);
    }

    // Small delay between requests
    await delay(500);
  }

  return results;
}

// ============================================================================
// Agent Test Suite
// ============================================================================

const AGENT_TEST_PROMPTS = {
  'Code-Generator': 'Generate a simple TypeScript function that adds two numbers.',
  'Data-Analyst': 'Analyze this dataset and provide insights: [1, 2, 3, 4, 5]',
  'Chat-Assistant': 'Hello! How can you help me today?',
  'Code-Reviewer': 'Review this code for improvements: function add(a, b) { return a + b; }',
  'Documentation-Helper': 'Generate documentation for a REST API endpoint.',
  'Debug-Helper': 'Help debug this error: "Cannot read property of undefined"',
  'Test-Generator': 'Generate unit tests for a simple calculator class.',
  'Performance-Optimizer': 'Suggest optimizations for a slow database query.',
};

async function runAgentTestSuite(): Promise<TestSuiteResults> {
  console.log('🚀 Starting Agent Test Suite...\n');
  console.log(`📊 Configuration:`);
  console.log(`   - Ollama URL: ${CONFIG.OLLAMA_BASE_URL}`);
  console.log(`   - Model: ${CONFIG.DEFAULT_MODEL}`);
  console.log(`   - Timeout: ${CONFIG.TEST_TIMEOUT}ms`);
  console.log(`   - Agents to test: ${Object.keys(AGENT_TEST_PROMPTS).length}\n`);

  // Test Ollama connection first
  const isOllamaConnected = await testOllamaConnection();
  if (!isOllamaConnected) {
    console.error('❌ Cannot connect to Ollama. Please check your configuration.');
    process.exit(1);
  }

  console.log('✅ Ollama connection established.\n');

  const agentResults: AgentTestResult[] = [];
  
  // Test each agent
  for (const [agentName, prompt] of Object.entries(AGENT_TEST_PROMPTS)) {
    console.log(`🤖 Testing ${agentName}...`);
    
    let retryCount = 0;
    let result: AgentTestResult | null = null;
    
    while (retryCount < CONFIG.MAX_RETRIES && (!result || result.status === 'error')) {
      if (retryCount > 0) {
        console.log(`   🔄 Retry ${retryCount}/${CONFIG.MAX_RETRIES}...`);
        await delay(CONFIG.RETRY_DELAY);
      }
      
      result = await testAgentWithOllama(agentName, prompt);
      retryCount++;
    }
    
    if (result) {
      agentResults.push(result);
      
      const statusIcon = result.status === 'success' ? '✅' : result.status === 'timeout' ? '⏰' : '❌';
      console.log(`   ${statusIcon} ${result.status.toUpperCase()} (${formatDuration(result.duration)})`);
      
      if (result.response) {
        const preview = result.response.substring(0, 100);
        console.log(`   📝 Response: "${preview}${result.response.length > 100 ? '...' : ''}"`);
      }
      
      if (result.error) {
        console.log(`   🚨 Error: ${result.error}`);
      }
    }
    
    console.log('');
  }

  // Test MCP servers
  const mcpResults = await testMCPServers();

  // Calculate statistics
  const successfulAgents = agentResults.filter(r => r.status === 'success').length;
  const successfulMCPServers = mcpResults.filter(r => r.status === 'success').length;

  const results: TestSuiteResults = {
    timestamp: new Date(),
    totalAgents: agentResults.length,
    successfulAgents,
    totalMCPServers: mcpResults.length,
    successfulMCPServers,
    agentResults,
    mcpResults,
  };

  return results;
}

// ============================================================================
// Results Reporting
// ============================================================================

function generateReport(results: TestSuiteResults): void {
  console.log('📊 Test Suite Results Report');
  console.log('='.repeat(50));
  console.log(`📅 Timestamp: ${results.timestamp.toISOString()}`);
  console.log(`🤖 Agents: ${results.successfulAgents}/${results.totalAgents} successful`);
  console.log(`🔌 MCP Servers: ${results.successfulMCPServers}/${results.totalMCPServers} successful`);
  console.log('');

  // Agent Results Summary
  console.log('🤖 Agent Results Summary:');
  console.log('-'.repeat(30));
  
  const agentStats = results.agentResults.reduce((acc, result) => {
    acc[result.status] = (acc[result.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  Object.entries(agentStats).forEach(([status, count]) => {
    const icon = status === 'success' ? '✅' : status === 'timeout' ? '⏰' : '❌';
    console.log(`${icon} ${status.toUpperCase()}: ${count}`);
  });
  console.log('');

  // MCP Server Results Summary
  console.log('🔌 MCP Server Results Summary:');
  console.log('-'.repeat(35));
  
  const mcpStats = results.mcpResults.reduce((acc, result) => {
    acc[result.status] = (acc[result.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  Object.entries(mcpStats).forEach(([status, count]) => {
    const icon = status === 'success' ? '✅' : '❌';
    console.log(`${icon} ${status.toUpperCase()}: ${count}`);
  });
  console.log('');

  // Performance Statistics
  const avgAgentDuration = results.agentResults.reduce((sum, r) => sum + r.duration, 0) / results.agentResults.length;
  const avgMCPDuration = results.mcpResults.reduce((sum, r) => sum + r.duration, 0) / results.mcpResults.length;
  
  console.log('⚡ Performance Statistics:');
  console.log('-'.repeat(30));
  console.log(`🤖 Average Agent Response: ${formatDuration(avgAgentDuration)}`);
  console.log(`🔌 Average MCP Response: ${formatDuration(avgMCPDuration)}`);
  console.log('');

  // Failed Agents
  const failedAgents = results.agentResults.filter(r => r.status !== 'success');
  if (failedAgents.length > 0) {
    console.log('❌ Failed Agents:');
    console.log('-'.repeat(20));
    failedAgents.forEach(agent => {
      console.log(`🤖 ${agent.agentName}: ${agent.error || 'Timeout'}`);
    });
    console.log('');
  }

  // Failed MCP Servers
  const failedMCPServers = results.mcpResults.filter(r => r.status !== 'success');
  if (failedMCPServers.length > 0) {
    console.log('❌ Failed MCP Servers:');
    console.log('-'.repeat(25));
    failedMCPServers.forEach(server => {
      console.log(`🔌 ${server.serverName}: ${server.error || 'Timeout'}`);
    });
    console.log('');
  }
}

async function saveResultsToFile(results: TestSuiteResults): Promise<void> {
  try {
    const resultsDir = path.join(process.cwd(), 'test-results');
    await fs.mkdir(resultsDir, { recursive: true });
    
    const filename = `agent-test-results-${results.timestamp.toISOString().replace(/[:.]/g, '-')}.json`;
    const filepath = path.join(resultsDir, filename);
    
    await fs.writeFile(filepath, JSON.stringify(results, null, 2));
    console.log(`💾 Results saved to: ${filepath}`);
  } catch (error) {
    console.error('❌ Failed to save results:', error);
  }
}

// ============================================================================
// Main Execution
// ============================================================================

async function main(): Promise<void> {
  try {
    const results = await runAgentTestSuite();
    generateReport(results);
    await saveResultsToFile(results);
    
    // Exit with appropriate code
    const allAgentsSuccessful = results.successfulAgents === results.totalAgents;
    const allMCPServersSuccessful = results.successfulMCPServers === results.totalMCPServers;
    
    if (allAgentsSuccessful && allMCPServersSuccessful) {
      console.log('🎉 All tests completed successfully!');
      process.exit(0);
    } else {
      console.log('⚠️  Some tests failed. Check the report above for details.');
      process.exit(1);
    }
  } catch (error) {
    console.error('💥 Test suite failed:', error);
    process.exit(1);
  }
}

// Run the test suite if this file is executed directly
if (require.main === module) {
  main();
}

export {
  testAgentWithOllama,
  testMCPServers,
  runAgentTestSuite,
  generateReport,
  saveResultsToFile,
  type AgentTestResult,
  type MCPConfigResult,
  type TestSuiteResults,
};
