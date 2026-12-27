// Allure 3 settings. Allure 3 runs on Node.js only: no Java needed.
// History (for trend charts) is kept in reports/allure-history.jsonl between runs.
export default {
  name: 'playwright-ai-starter',
  output: './reports/allure-report',
  historyPath: './reports/allure-history.jsonl',
  plugins: {
    awesome: {
      options: {
        reportName: 'playwright-ai-starter',
        singleFile: true, // one self-contained HTML file: reports/allure-report.html
        groupBy: ['parentSuite', 'suite', 'subSuite'],
      },
    },
  },
};
