import fs from "node:fs";
import {
  APP_URL,
  OUT,
  createReport,
  launchBrowser,
  makePage,
  startLocalServer,
} from "./e2e-lib.mjs";
import { runZh } from "./e2e-zh.mjs";
import { runZhFlows } from "./e2e-zh-flows.mjs";
import { runEn } from "./e2e-en.mjs";
import { runEnFlows } from "./e2e-en-flows.mjs";
import { runPersistence } from "./e2e-persist.mjs";
import { runMobile } from "./e2e-mobile.mjs";
import { runSubpath } from "./e2e-subpath.mjs";
import { runExtras, runFontFailure } from "./e2e-extras.mjs";

const server = await startLocalServer();
const report = createReport();
report.target = APP_URL;
const browser = await launchBrowser();

async function guard(label, fn) {
  try {
    await fn();
  } catch (error) {
    report.pageErrors.push(`${label}: ${error?.stack || error}`);
  }
}

try {
  const page = await makePage(browser, report);
  await guard("desktop-zh-en", async () => {
    await runZh(page, report);
    await runZhFlows(page, report);
    await runEn(page, report);
    await runEnFlows(page, report);
  });
  await page.context().close().catch(() => {});

  await guard("persistence", async () => {
    await runPersistence(browser, report);
  });
  await guard("mobile", async () => {
    await runMobile(browser, report);
  });
  await guard("subpath", async () => {
    await runSubpath(browser, report);
  });
  await guard("extras", async () => {
    await runExtras(browser, report);
    await runFontFailure(browser, report);
  });
} finally {
  await browser.close().catch(() => {});
  if (server) await new Promise((resolve) => server.close(resolve));
}

report.summary = {
  passed: report.checks.filter((c) => c.pass).length,
  failed: report.checks.filter((c) => !c.pass).length,
  consoleErrors: report.consoleErrors.length,
  pageErrors: report.pageErrors.length,
  failedRequests: report.failedRequests.length,
  badResponses: report.badResponses.length,
};
fs.writeFileSync(OUT + "e2e-report.json", JSON.stringify(report, null, 2), "utf8");
console.log(JSON.stringify(report.summary));
for (const c of report.checks.filter((c) => !c.pass)) {
  console.log("FAIL", c.name, "::", c.detail.slice(0, 1400));
}
if (
  report.consoleErrors.length ||
  report.pageErrors.length ||
  report.failedRequests.length ||
  report.badResponses.length
) {
  console.log(
    "errors:",
    JSON.stringify(
      {
        e: report.consoleErrors,
        p: report.pageErrors,
        f: report.failedRequests,
        b: report.badResponses,
      },
      null,
      2,
    ),
  );
}
process.exitCode =
  report.summary.failed > 0 ||
  report.summary.consoleErrors > 0 ||
  report.summary.pageErrors > 0 ||
  report.summary.failedRequests > 0 ||
  report.summary.badResponses > 0
    ? 1
    : 0;
