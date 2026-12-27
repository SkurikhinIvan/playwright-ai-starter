# App documents

Put anything that describes how your app should behave here, for example:

- requirements or user stories with acceptance criteria
- exported Jira or Azure DevOps tickets
- API documentation or a Swagger/OpenAPI file
- design notes, help-center articles, release notes

Markdown (`.md`) and plain text (`.txt`) files work best. Name files by area, for example `checkout-requirements.md` or `login-rules.md`, so agents can find the right one for each page.

The test-planner agent reads every file here before writing a plan. If a document and the live app disagree, the plan says so in a "Questions" section instead of guessing which one is right.

Never put passwords, tokens or real customer data in this folder.
