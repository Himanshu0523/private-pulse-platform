/**
 * Pulse Platform — CI/CD Pipeline Tracking & Continuous Monitoring CLI Tool
 * Usage:
 *   node scripts/track-cicd.js               -> Displays latest CI/CD workflow runs & job statuses
 *   node scripts/track-cicd.js --latest      -> Detailed job & step breakdown for the latest run
 *   node scripts/track-cicd.js --watch       -> Real-time continuous status polling (every 10s)
 *   node scripts/track-cicd.js --export      -> Generate markdown report in logs/cicd-status-report.md
 *   node scripts/track-cicd.js --trigger     -> Trigger a manual workflow dispatch
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const COLORS = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  magenta: '\x1b[35m',
  bgGreen: '\x1b[42m\x1b[30m',
  bgRed: '\x1b[41m\x1b[37m',
  bgYellow: '\x1b[43m\x1b[30m',
  bgBlue: '\x1b[44m\x1b[37m'
};

function runGhCommand(cmd) {
  try {
    const output = execSync(`gh ${cmd}`, { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'pipe'] });
    return JSON.parse(output);
  } catch (err) {
    try {
      const raw = execSync(`gh ${cmd}`, { encoding: 'utf-8' });
      return raw;
    } catch (e) {
      console.error(`${COLORS.red}Error executing gh ${cmd}:${COLORS.reset}`, err.message);
      return null;
    }
  }
}

function getStatusBadge(status, conclusion) {
  if (status === 'completed') {
    if (conclusion === 'success') return `${COLORS.green}✔ SUCCESS${COLORS.reset}`;
    if (conclusion === 'failure') return `${COLORS.red}✖ FAILURE${COLORS.reset}`;
    if (conclusion === 'cancelled') return `${COLORS.yellow}⊘ CANCELLED${COLORS.reset}`;
    if (conclusion === 'skipped') return `${COLORS.dim}⊝ SKIPPED${COLORS.reset}`;
    return `${COLORS.yellow}${conclusion ? conclusion.toUpperCase() : 'COMPLETED'}${COLORS.reset}`;
  }
  if (status === 'in_progress') return `${COLORS.cyan}⏳ IN_PROGRESS${COLORS.reset}`;
  if (status === 'queued') return `${COLORS.magenta}⏸ QUEUED${COLORS.reset}`;
  return `${COLORS.dim}${status.toUpperCase()}${COLORS.reset}`;
}

function formatDuration(startTime, endTime) {
  if (!startTime) return 'N/A';
  const start = new Date(startTime).getTime();
  const end = endTime ? new Date(endTime).getTime() : Date.now();
  const durationSec = Math.floor((end - start) / 1000);
  const mins = Math.floor(durationSec / 60);
  const secs = durationSec % 60;
  return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
}

function fetchRuns(limit = 8) {
  const jsonStr = execSync(`gh api "repos/Himanshu0523/private-pulse-platform/actions/runs?per_page=${limit}"`, {
    encoding: 'utf-8'
  });
  const data = JSON.parse(jsonStr);
  return data.workflow_runs || [];
}

function fetchJobs(runId) {
  const jsonStr = execSync(`gh api "repos/Himanshu0523/private-pulse-platform/actions/runs/${runId}/jobs"`, {
    encoding: 'utf-8'
  });
  const data = JSON.parse(jsonStr);
  return data.jobs || [];
}

function displaySummaryDashboard(runs) {
  console.clear();
  console.log(`================================================================================`);
  console.log(`        ⚡ PULSE PLATFORM — CI/CD PIPELINE MONITOR & TRACKER ⚡`);
  console.log(`        Repo: Himanshu0523/private-pulse-platform | Time: ${new Date().toLocaleString()}`);
  console.log(`================================================================================\n`);

  if (!runs || runs.length === 0) {
    console.log(`${COLORS.yellow}No workflow runs found.${COLORS.reset}`);
    return;
  }

  const successCount = runs.filter(r => r.conclusion === 'success').length;
  const failureCount = runs.filter(r => r.conclusion === 'failure').length;
  const runningCount = runs.filter(r => r.status === 'in_progress').length;

  console.log(`${COLORS.bright}📊 PIPELINE HEALTH OVERVIEW${COLORS.reset}`);
  console.log(`Total Tracked: ${runs.length} | Success: ${COLORS.green}${successCount}${COLORS.reset} | Failed: ${COLORS.red}${failureCount}${COLORS.reset} | Running: ${COLORS.cyan}${runningCount}${COLORS.reset}\n`);

  console.log(`${COLORS.bright}🔄 RECENT WORKFLOW RUNS${COLORS.reset}`);
  console.log(`---------------------------------------------------------------------------------------------------------`);
  console.log(`ID          │ WORKFLOW NAME          │ BRANCH   │ EVENT   │ STATUS      │ DURATION │ COMMIT SUMMARY`);
  console.log(`---------------------------------------------------------------------------------------------------------`);

  runs.forEach(run => {
    const id = String(run.id).padEnd(11);
    const name = (run.name || 'CI/CD').slice(0, 22).padEnd(22);
    const branch = (run.head_branch || 'main').slice(0, 8).padEnd(8);
    const event = (run.event || 'push').slice(0, 7).padEnd(7);
    const badge = getStatusBadge(run.status, run.conclusion).padEnd(21);
    const duration = formatDuration(run.run_started_at || run.created_at, run.updated_at).padEnd(8);
    const commitMsg = (run.head_commit ? run.head_commit.message.split('\n')[0] : 'Manual run').slice(0, 28);

    console.log(`${id} │ ${name} │ ${branch} │ ${event} │ ${badge} │ ${duration} │ ${commitMsg}`);
  });
  console.log(`---------------------------------------------------------------------------------------------------------\n`);
}

function displayLatestRunDetails(latestRun) {
  if (!latestRun) return;
  console.log(`${COLORS.bright}🔍 LATEST RUN DRILLDOWN [Run #${latestRun.id}]${COLORS.reset}`);
  console.log(`Commit: ${COLORS.cyan}${latestRun.head_sha.slice(0, 7)}${COLORS.reset} - ${latestRun.head_commit ? latestRun.head_commit.message.split('\n')[0] : 'N/A'}`);
  console.log(`Author: ${latestRun.head_commit ? latestRun.head_commit.author.name : latestRun.actor.login} | Trigger: ${latestRun.event} | Branch: ${latestRun.head_branch}`);
  console.log(`URL: ${COLORS.blue}${latestRun.html_url}${COLORS.reset}\n`);

  console.log(`${COLORS.bright}📦 JOB & STEP BREAKDOWN${COLORS.reset}`);
  const jobs = fetchJobs(latestRun.id);

  jobs.forEach(job => {
    const jobBadge = getStatusBadge(job.status, job.conclusion);
    const jobDur = formatDuration(job.started_at, job.completed_at);
    console.log(` ► Job: ${COLORS.bright}${job.name}${COLORS.reset} [${jobBadge}] (${jobDur})`);
    
    if (job.steps && job.steps.length > 0) {
      job.steps.forEach(step => {
        const stepBadge = getStatusBadge(step.status, step.conclusion);
        const stepDur = formatDuration(step.started_at, step.completed_at);
        console.log(`    └─ Step ${step.number}: ${step.name.padEnd(45)} [${stepBadge}] (${stepDur})`);
      });
    }
    console.log('');
  });
}

function exportReport(runs) {
  const logsDir = path.join(__dirname, '..', 'logs');
  if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
  }

  const latestRun = runs[0];
  const jobs = latestRun ? fetchJobs(latestRun.id) : [];

  let md = `# Pulse Platform — CI/CD Pipeline Tracking Report\n\n`;
  md += `**Generated At:** ${new Date().toISOString()}\n`;
  md += `**Repository:** \`Himanshu0523/private-pulse-platform\`\n\n`;

  md += `## 📊 Pipeline Summary\n\n`;
  md += `| Metric | Count |\n`;
  md += `| :--- | :--- |\n`;
  md += `| Total Runs Tracked | ${runs.length} |\n`;
  md += `| Successful Runs | ${runs.filter(r => r.conclusion === 'success').length} |\n`;
  md += `| Failed Runs | ${runs.filter(r => r.conclusion === 'failure').length} |\n`;
  md += `| In-Progress Runs | ${runs.filter(r => r.status === 'in_progress').length} |\n\n`;

  md += `## 🚀 Recent Workflow Executions\n\n`;
  md += `| Run ID | Workflow | Branch | Event | Status | Duration | Commit |\n`;
  md += `| :--- | :--- | :--- | :--- | :--- | :--- | :--- |\n`;

  runs.forEach(r => {
    const statusText = r.status === 'completed' ? r.conclusion.toUpperCase() : r.status.toUpperCase();
    const dur = formatDuration(r.run_started_at || r.created_at, r.updated_at);
    const msg = r.head_commit ? r.head_commit.message.split('\n')[0].replace(/\|/g, '\\|') : 'Manual Dispatch';
    md += `| [${r.id}](${r.html_url}) | ${r.name} | \`${r.head_branch}\` | \`${r.event}\` | **${statusText}** | ${dur} | ${msg} |\n`;
  });

  if (latestRun) {
    md += `\n## 🔍 Latest Run Details (Run #${latestRun.id})\n\n`;
    jobs.forEach(j => {
      md += `### Job: ${j.name} (${j.conclusion ? j.conclusion.toUpperCase() : j.status.toUpperCase()})\n\n`;
      md += `| Step # | Step Name | Status | Duration |\n`;
      md += `| :--- | :--- | :--- | :--- |\n`;
      (j.steps || []).forEach(s => {
        const sDur = formatDuration(s.started_at, s.completed_at);
        md += `| ${s.number} | ${s.name} | ${s.conclusion || s.status} | ${sDur} |\n`;
      });
      md += `\n`;
    });
  }

  const reportPath = path.join(logsDir, 'cicd-status-report.md');
  fs.writeFileSync(reportPath, md, 'utf-8');
  console.log(`${COLORS.green}✔ CI/CD Status Report successfully exported to: ${reportPath}${COLORS.reset}\n`);
}

function triggerWorkflow() {
  console.log(`${COLORS.cyan}🚀 Triggering CI/CD Workflow Dispatch...${COLORS.reset}`);
  try {
    execSync('gh workflow run ci.yml --ref main', { stdio: 'inherit' });
    console.log(`${COLORS.green}✔ Workflow dispatch initiated! Tracking status in 5s...${COLORS.reset}`);
  } catch (err) {
    console.error(`${COLORS.red}Failed to trigger workflow:${COLORS.reset}`, err.message);
  }
}

// MAIN ENTRYPOINT
async function main() {
  const args = process.argv.slice(2);
  const isWatch = args.includes('--watch') || args.includes('-w');
  const isLatest = args.includes('--latest') || args.includes('-l');
  const isExport = args.includes('--export') || args.includes('-e');
  const isTrigger = args.includes('--trigger') || args.includes('-t');

  if (isTrigger) {
    triggerWorkflow();
    return;
  }

  const runs = fetchRuns(10);
  displaySummaryDashboard(runs);

  if (isLatest && runs.length > 0) {
    displayLatestRunDetails(runs[0]);
  }

  if (isExport) {
    exportReport(runs);
  }

  if (isWatch) {
    console.log(`${COLORS.yellow}🔄 Watch mode active. Polling CI/CD pipeline status every 10 seconds... (Press Ctrl+C to stop)${COLORS.reset}`);
    setInterval(() => {
      const updatedRuns = fetchRuns(10);
      displaySummaryDashboard(updatedRuns);
      if (isLatest && updatedRuns.length > 0) {
        displayLatestRunDetails(updatedRuns[0]);
      }
    }, 10000);
  }
}

main();
