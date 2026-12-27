/**
 * npm run agents:build   Writes the agent and command files for Claude Code and VS Code Copilot from ai/.
 * npm run agents:check   Fails if those files are out of date, or if an agent uses a Playwright MCP tool
 *                        that the installed Playwright version doesn't have (tool names change between releases).
 *
 * Sources: ai/agents.config.ts (descriptions, tools, arguments, which editors) + ai/agents/*.md and
 * ai/commands/*.md (instructions).
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {
  agents,
  commands,
  editors,
  type Ability,
  type AgentDefinition,
  type CommandDefinition,
} from '../ai/agents.config';

const ROOT = path.resolve(__dirname, '..');
const MCP_SERVER = 'playwright-test';
const NOTICE = (source: string): string =>
  `<!-- Generated from ${source} by "npm run agents:build". Edit that file, not this one. -->`;

type Target = 'claude' | 'vscode';

const ABILITY_TOOLS: Record<Target, Record<Ability, string[]>> = {
  claude: { read: ['Glob', 'Grep', 'Read'], edit: ['Edit', 'Write'], execute: ['Bash'] },
  vscode: { read: ['read', 'search'], edit: ['edit'], execute: ['execute'] },
};

/** YAML scalar. JSON strings are valid YAML, which avoids quoting problems with ":" and "#". */
const q = (value: string): string => JSON.stringify(value);

function readSource(file: string): string {
  return fs.readFileSync(path.join(ROOT, file), 'utf8').trim();
}

/** Keeps the blocks for one editor (<!-- claude --> ... <!-- /claude -->) and drops the other's. */
function forTarget(markdown: string, target: Target): string {
  const other: Target = target === 'claude' ? 'vscode' : 'claude';
  return markdown
    .replace(new RegExp(`<!-- ${other} -->[\\s\\S]*?<!-- /${other} -->\\n?`, 'g'), '')
    .replace(new RegExp(`<!-- /?${target} -->\\n?`, 'g'), '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function fillArgs(markdown: string, command: CommandDefinition, target: Target): string {
  return command.args.reduce((text, arg) => {
    const token = `{{${arg.name}}}`;
    // Claude Code: named arguments from the `arguments:` front matter ($page). A missing one becomes empty.
    if (target === 'claude') return text.replaceAll(token, `$${arg.name}`);
    // VS Code asks once per variable; only the first mention needs the hint.
    return text.replace(token, `\${input:${arg.name}:${arg.hint}}`).replaceAll(token, `\${input:${arg.name}}`);
  }, markdown);
}

function claudeAgent(agent: AgentDefinition): string {
  const tools = [
    ...agent.abilities.flatMap((a) => ABILITY_TOOLS.claude[a]),
    ...agent.mcpTools.map((t) => `mcp__${MCP_SERVER}__${t}`),
  ];
  const source = `ai/agents/${agent.name}.md`;
  return [
    '---',
    `name: ${agent.name}`,
    `description: ${q(agent.description)}`,
    `tools: ${tools.join(', ')}`,
    `model: ${agent.claudeModel}`,
    `color: ${agent.claudeColor}`,
    '---',
    '',
    NOTICE(source),
    '',
    forTarget(readSource(source), 'claude'),
    '',
  ].join('\n');
}

function vscodeAgent(agent: AgentDefinition): string {
  const tools = [
    ...agent.abilities.flatMap((a) => ABILITY_TOOLS.vscode[a]),
    ...agent.mcpTools.map((t) => `${MCP_SERVER}/${t}`),
  ];
  const handoffs = agent.handoffs?.length
    ? [
        'handoffs:',
        ...agent.handoffs.flatMap((h) => [
          `  - label: ${q(h.label)}`,
          `    agent: ${h.agent}`,
          `    prompt: ${q(h.prompt)}`,
          '    send: false',
        ]),
      ]
    : [];
  const source = `ai/agents/${agent.name}.md`;
  return [
    '---',
    `name: ${agent.name}`,
    `description: ${q(agent.description)}`,
    'tools:',
    ...tools.map((t) => `  - ${t}`),
    ...handoffs,
    // Used by the Copilot coding agent on GitHub; VS Code itself reads .vscode/mcp.json.
    'mcp-servers:',
    `  ${MCP_SERVER}:`,
    '    type: stdio',
    '    command: npx',
    '    args:',
    '      - playwright',
    '      - run-test-mcp-server',
    '    tools:',
    '      - "*"',
    '---',
    '',
    NOTICE(source),
    '',
    forTarget(readSource(source), 'vscode'),
    '',
  ].join('\n');
}

function claudeCommand(command: CommandDefinition): string {
  const source = `ai/commands/${command.name}.md`;
  const hint = command.args.map((a) => (a.rest ? `[${a.name}...]` : `<${a.name}>`)).join(' ');
  const rest = command.args.find((a) => a.rest);
  // Claude Code splits arguments on spaces, so "1.1, 2.3" would be two arguments.
  // The full input ($ARGUMENTS) lets the assistant read everything that belongs to the last one.
  const restNote = rest
    ? [
        '',
        `Full input: \`$ARGUMENTS\`. Everything after the first ${command.args.length - 1} word(s) is the ${rest.name}.`,
      ]
    : [];
  return [
    '---',
    `description: ${q(command.description)}`,
    ...(hint ? [`argument-hint: ${q(hint)}`] : []),
    ...(command.args.length ? [`arguments: [${command.args.map((a) => a.name).join(', ')}]`] : []),
    '---',
    '',
    NOTICE(source),
    '',
    fillArgs(forTarget(readSource(source), 'claude'), command, 'claude'),
    ...restNote,
    '',
  ].join('\n');
}

function vscodeCommand(command: CommandDefinition): string {
  const source = `ai/commands/${command.name}.md`;
  return [
    '---',
    `agent: ${command.agent}`,
    `description: ${q(command.description)}`,
    '---',
    '',
    NOTICE(source),
    '',
    fillArgs(forTarget(readSource(source), 'vscode'), command, 'vscode'),
    '',
  ].join('\n');
}

/** Every generated file: path → content. */
function render(): Map<string, string> {
  const files = new Map<string, string>();
  const claude = editors.includes('claude');
  const copilot = editors.includes('copilot');
  for (const agent of agents) {
    if (claude) files.set(`.claude/agents/${agent.name}.md`, claudeAgent(agent));
    if (copilot) files.set(`.github/agents/${agent.name}.agent.md`, vscodeAgent(agent));
  }
  for (const command of commands) {
    if (claude) files.set(`.claude/commands/${command.name}.md`, claudeCommand(command));
    if (copilot) files.set(`.github/prompts/${command.name}.prompt.md`, vscodeCommand(command));
  }
  return files;
}

const GENERATED_DIRS = ['.claude/agents', '.claude/commands', '.github/agents', '.github/prompts'];

/** Generated files that no longer have a source (for example after renaming an agent). */
function staleFiles(expected: Map<string, string>): string[] {
  return GENERATED_DIRS.flatMap((dir) => {
    const full = path.join(ROOT, dir);
    if (!fs.existsSync(full)) return [];
    return fs
      .readdirSync(full)
      .map((f) => `${dir}/${f}`)
      .filter(
        (f) =>
          f.endsWith('.md') &&
          !expected.has(f) &&
          fs.readFileSync(path.join(ROOT, f), 'utf8').includes('npm run agents:build'),
      );
  });
}

function build(): void {
  const files = render();
  for (const [file, content] of files) {
    fs.mkdirSync(path.dirname(path.join(ROOT, file)), { recursive: true });
    fs.writeFileSync(path.join(ROOT, file), content);
  }
  for (const file of staleFiles(files)) fs.rmSync(path.join(ROOT, file));
  const names = { claude: 'Claude Code (.claude/)', copilot: 'GitHub Copilot (.github/agents, .github/prompts)' };
  console.log(
    `✓ Wrote ${agents.length} agents and ${commands.length} commands for: ${editors.map((e) => names[e]).join(', ')}`,
  );
}

/** Starts the playwright-test MCP server and asks it which tools it has. */
function listMcpTools(): Promise<string[]> {
  const cli = path.join(ROOT, 'node_modules', '@playwright', 'test', 'cli.js');
  const server = spawn(process.execPath, [cli, 'run-test-mcp-server', '--headless'], {
    cwd: ROOT,
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  const send = (message: object): void => {
    server.stdin.write(`${JSON.stringify(message)}\n`);
  };

  return new Promise((resolve, reject) => {
    let buffer = '';
    let stderr = '';
    const timer = setTimeout(() => {
      server.kill();
      reject(new Error(`The MCP server did not answer within 30 seconds.\n${stderr}`));
    }, 30_000);

    server.stderr.on('data', (chunk: Buffer) => (stderr += chunk.toString()));
    server.on('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
    server.stdout.on('data', (chunk: Buffer) => {
      buffer += chunk.toString();
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines.filter(Boolean)) {
        const message = JSON.parse(line) as { id?: number; result?: { tools?: { name: string }[] } };
        if (message.id === 1) {
          send({ jsonrpc: '2.0', method: 'notifications/initialized' });
          send({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
        }
        if (message.id === 2) {
          clearTimeout(timer);
          server.kill();
          resolve((message.result?.tools ?? []).map((t) => t.name));
        }
      }
    });

    send({
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'agents-check', version: '1' } },
    });
  });
}

async function check(): Promise<void> {
  const problems: string[] = [];

  // 1. Generated files match their sources.
  const files = render();
  for (const [file, content] of files) {
    const full = path.join(ROOT, file);
    if (!fs.existsSync(full) || fs.readFileSync(full, 'utf8') !== content) problems.push(`${file} is out of date`);
  }
  for (const file of staleFiles(files)) problems.push(`${file} has no source in ai/ any more`);

  // 2. Every argument placeholder was replaced, and no Claude command uses numbered arguments
  //    ($1 is the SECOND argument in Claude Code, which caused shifted arguments before).
  for (const [file, content] of files) {
    if (content.includes('{{')) problems.push(`${file} still has an unreplaced {{argument}}`);
    if (file.startsWith('.claude/commands/') && /\$\d/.test(content)) {
      problems.push(`${file} uses a numbered argument like $1; use {{name}} in the source instead`);
    }
  }

  // 3. Agents and commands refer to agents that exist.
  const names = new Set(agents.map((a) => a.name));
  for (const command of commands) {
    if (command.agent !== 'agent' && !names.has(command.agent))
      problems.push(`command ${command.name} uses unknown agent "${command.agent}"`);
  }
  for (const agent of agents) {
    for (const h of agent.handoffs ?? []) {
      if (!names.has(h.agent)) problems.push(`agent ${agent.name} hands off to unknown agent "${h.agent}"`);
    }
  }

  // 4. Every MCP tool an agent uses exists in the installed Playwright.
  const available = new Set(await listMcpTools());
  for (const agent of agents) {
    const missing = agent.mcpTools.filter((t) => !available.has(t));
    if (missing.length)
      problems.push(`agent ${agent.name} uses tools this Playwright version doesn't have: ${missing.join(', ')}`);
  }

  if (problems.length) {
    console.error(`✗ Agent files have problems:\n${problems.map((p) => `  • ${p}`).join('\n')}`);
    console.error(
      '\n  Fix: update ai/ (see knowledge/workflow.md, "After upgrading Playwright"), then run "npm run agents:build".',
    );
    process.exit(1);
  }
  console.log(
    `✓ ${agents.length} agents and ${commands.length} commands are up to date, and every Playwright MCP tool they use exists.`,
  );
}

const mode = process.argv[2];
if (mode === 'build') build();
else if (mode === 'check')
  check().catch((error: unknown) => {
    console.error(`✗ Could not check the agents: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  });
else {
  console.error('Usage: tsx scripts/agents.ts build | check');
  process.exit(1);
}
