/**
 * Source of truth for the AI agents and slash commands.
 *
 * Instructions live in ai/agents/<name>.md and ai/commands/<name>.md (plain Markdown).
 * This file adds what each editor needs around them: descriptions, tools, arguments.
 *
 * After any change:  npm run agents:build
 * That writes:
 *   Claude Code       → .claude/agents/<name>.md, .claude/commands/<name>.md
 *   VS Code Copilot   → .github/agents/<name>.agent.md, .github/prompts/<name>.prompt.md
 *
 * The agents are based on Playwright's own Test Agents (npx playwright init-agents),
 * with this project's page-by-page workflow, conventions and guardrails added.
 */

/** Generic editor abilities, translated to each editor's tool names by scripts/agents.ts. */
export type Ability = 'read' | 'edit' | 'execute';

export interface AgentDefinition {
  name: string;
  /** Shown in the editor and used by the AI to decide when to use the agent. */
  description: string;
  abilities: Ability[];
  /** Tools from the playwright-test MCP server (npx playwright run-test-mcp-server). */
  mcpTools: string[];
  /** Claude Code model alias. */
  claudeModel: 'sonnet' | 'opus' | 'haiku' | 'inherit';
  claudeColor: string;
  /** VS Code only: buttons shown after the agent finishes, to start the next step. */
  handoffs?: { label: string; agent: string; prompt: string }[];
}

export interface CommandDefinition {
  name: string;
  description: string;
  /**
   * Which agent runs the command in VS Code ("agent" = Copilot's normal Agent mode).
   * Claude Code calls the agent as a subagent from the command text.
   */
  agent: string;
  /**
   * Arguments, in order. Written as {{name}} in the command's Markdown.
   * `rest: true` (last argument only): it gets everything typed after the earlier arguments, spaces included.
   */
  args: { name: string; hint: string; rest?: boolean }[];
}

const BROWSER_LOOK = [
  'browser_snapshot',
  'browser_find',
  'browser_navigate',
  'browser_navigate_back',
  'browser_click',
  'browser_hover',
  'browser_type',
  'browser_fill_form',
  'browser_press_key',
  'browser_select_option',
  'browser_check',
  'browser_uncheck',
  'browser_handle_dialog',
  'browser_tabs',
  'browser_wait_for',
  'browser_resize',
  'browser_take_screenshot',
  'browser_generate_locator',
  'browser_evaluate',
  'browser_console_messages',
  'browser_network_requests',
  'browser_network_request',
];

export const agents: AgentDefinition[] = [
  {
    name: 'page-explorer',
    description:
      'Explores one page of the web app in a real browser and writes its page profile (knowledge/pages), page object (src/app/pages), fixture and a page check test. Also maps the whole site into knowledge/pages/index.md. Use it first for every new page, or when a page changed.',
    abilities: ['read', 'edit', 'execute'],
    mcpTools: ['planner_setup_page', ...BROWSER_LOOK, 'browser_close', 'test_list', 'test_run'],
    claudeModel: 'sonnet',
    claudeColor: 'purple',
    handoffs: [
      {
        label: 'Plan tests for this page',
        agent: 'test-planner',
        prompt: 'Write the test plan for the page that was just explored.',
      },
    ],
  },
  {
    name: 'test-planner',
    description:
      'Writes a test plan for one page (specs/<page>.plan.md) from its page profile, the app docs in knowledge/app and a live look at the page. Use it after page-explorer, before generating tests.',
    abilities: ['read', 'edit', 'execute'],
    mcpTools: ['planner_setup_page', 'planner_save_plan', ...BROWSER_LOOK, 'browser_close'],
    claudeModel: 'sonnet',
    claudeColor: 'green',
    handoffs: [
      {
        label: 'Generate tests (after you approve the plan)',
        agent: 'test-generator',
        prompt: 'Generate tests for the approved plan of this page.',
      },
    ],
  },
  {
    name: 'test-generator',
    description:
      'Turns an approved test plan (specs/<page>.plan.md with "Status: approved") into Playwright tests in tests/<page>/ that use the page objects, fixtures and tags of this project. Runs each step in a real browser first.',
    abilities: ['read', 'edit', 'execute'],
    mcpTools: [
      'generator_setup_page',
      'generator_read_log',
      'generator_write_test',
      'browser_snapshot',
      'browser_navigate',
      'browser_click',
      'browser_drag',
      'browser_hover',
      'browser_type',
      'browser_fill_form',
      'browser_press_key',
      'browser_select_option',
      'browser_check',
      'browser_uncheck',
      'browser_file_upload',
      'browser_handle_dialog',
      'browser_wait_for',
      'browser_evaluate',
      'browser_generate_locator',
      'browser_verify_element_visible',
      'browser_verify_list_visible',
      'browser_verify_text_visible',
      'browser_verify_value',
      'test_run',
    ],
    claudeModel: 'sonnet',
    claudeColor: 'blue',
    handoffs: [{ label: 'Fix failing tests', agent: 'test-healer', prompt: 'Fix the failing tests for this page.' }],
  },
  {
    name: 'test-healer',
    description:
      'Debugs and fixes failing Playwright tests without weakening them. Fixes locators and timing, stops on environment problems, and reports possible app bugs in the plan with test.fixme instead of changing expected results.',
    abilities: ['read', 'edit', 'execute'],
    mcpTools: [
      'test_list',
      'test_run',
      'test_debug',
      'browser_snapshot',
      'browser_console_messages',
      'browser_network_requests',
      'browser_network_request',
      'browser_evaluate',
      'browser_generate_locator',
    ],
    claudeModel: 'sonnet',
    claudeColor: 'red',
  },
  {
    name: 'recording-converter',
    description:
      'Turns a recording made with "npm run record" (tests/.scratch/recording.spec.ts) into project code: locators and actions in the page object, a scenario in the plan, and a test that follows the conventions. Use it when someone recorded a flow instead of planning it.',
    abilities: ['read', 'edit', 'execute'],
    mcpTools: ['test_list', 'test_run', 'test_debug', 'browser_snapshot', 'browser_generate_locator'],
    claudeModel: 'sonnet',
    claudeColor: 'yellow',
    handoffs: [{ label: 'Fix failing tests', agent: 'test-healer', prompt: 'Fix the failing tests for this page.' }],
  },
];

/**
 * Which AI coding tools to build agent files for. Using only one? Remove the other here and run
 * "npm run agents:build": its generated agent and command files are deleted.
 *   claude   Claude Code      → .claude/agents, .claude/commands
 *   copilot  GitHub Copilot   → .github/agents, .github/prompts
 * Their hand-written settings stay where they are; delete them too if you like:
 *   claude   CLAUDE.md, .mcp.json, .claude/settings.json
 *   copilot  .github/copilot-instructions.md, .vscode/mcp.json, .github/workflows/copilot-setup-steps.yml
 */
export const editors: ('claude' | 'copilot')[] = ['claude', 'copilot'];

export const commands: CommandDefinition[] = [
  {
    name: 'what-next',
    description: 'Not sure what to do? Looks at your project and tells you the next step',
    agent: 'agent',
    args: [],
  },
  {
    name: 'map-site',
    description: 'List the pages of your site in knowledge/pages/index.md (optional first step)',
    agent: 'page-explorer',
    args: [],
  },
  {
    name: 'explore-page',
    description: 'Step 1 for a page: explore it and write its profile, page object and page check test',
    agent: 'page-explorer',
    args: [
      { name: 'page', hint: 'Page name, for example home or order-history' },
      { name: 'url', hint: 'URL path, for example / or /account/orders' },
    ],
  },
  {
    name: 'plan-page',
    description: 'Step 2 for a page: write its test plan for you to review',
    agent: 'test-planner',
    args: [{ name: 'page', hint: 'Page name, for example home' }],
  },
  {
    name: 'generate-tests',
    description: 'Step 3 for a page: write Playwright tests from its approved plan',
    agent: 'test-generator',
    args: [
      { name: 'page', hint: 'Page name, for example home' },
      { name: 'scenarios', hint: 'Scenario numbers like 1.1, 2.3, or leave empty for all new ones', rest: true },
    ],
  },
  {
    name: 'heal-tests',
    description: 'Step 4 for a page: fix failing tests and report possible bugs',
    agent: 'test-healer',
    args: [{ name: 'page', hint: 'Page name, for example home, or leave empty for all tests' }],
  },
  {
    name: 'from-recording',
    description: 'Turn your recording (npm run record) into a page object, a plan scenario and a proper test',
    agent: 'recording-converter',
    args: [
      { name: 'page', hint: 'Page name the flow belongs to, for example checkout' },
      { name: 'title', hint: 'What the flow does, for example "guest can buy one item"', rest: true },
    ],
  },
];
