import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = new Set(process.argv.slice(2));

const isFast = args.has('--fast');
const skipBuild = args.has('--skip-build');
const skipSmoke = args.has('--skip-smoke');

const results = [];

function record(name, status, durationMs, note = '') {
  results.push({ name, status, durationMs, note });
}

function runNodeScript(name, relPath) {
  console.log(`\n=== [verify] ${name} ===`);
  const start = Date.now();
  const fullPath = join(ROOT, relPath);
  const res = spawnSync(process.execPath, [fullPath], {
    stdio: 'inherit',
    cwd: ROOT,
  });
  const durationMs = Date.now() - start;
  const ok = !res.error && res.status === 0;
  record(name, ok ? 'PASS' : 'FAIL', durationMs, res.error ? res.error.message : '');
  return ok;
}

function runShellCommand(name, command) {
  console.log(`\n=== [verify] ${name} ===`);
  const start = Date.now();
  const res = spawnSync(command, {
    shell: true,
    stdio: 'inherit',
    cwd: ROOT,
  });
  const durationMs = Date.now() - start;
  const ok = !res.error && res.status === 0;
  record(name, ok ? 'PASS' : 'FAIL', durationMs, res.error ? res.error.message : '');
  return ok;
}

function printSummary() {
  const totalMs = results.reduce((sum, r) => sum + r.durationMs, 0);
  console.log('\n============================================================');
  console.log('验证工作流汇总');
  console.log('------------------------------------------------------------');
  for (const r of results) {
    const sec = (r.durationMs / 1000).toFixed(1).padStart(5, ' ');
    const note = r.note ? `  (${r.note})` : '';
    console.log(`  [${r.status.padEnd(4, ' ')}] ${r.name.padEnd(28, ' ')} ${sec}s${note}`);
  }
  console.log('------------------------------------------------------------');
  console.log(`总耗时: ${(totalMs / 1000).toFixed(1)}s`);
  console.log('============================================================\n');
}

let failed = false;

try {
  if (!runShellCommand('TypeScript 类型检查', 'npx tsc --noEmit')) {
    failed = true;
  } else if (!runShellCommand('ESLint 代码检查', 'npm run lint')) {
    failed = true;
  } else if (!runShellCommand('Vitest 单元测试', 'npx vitest run')) {
    failed = true;
  } else if (!runNodeScript('数据联动与资源完整性', 'scripts/data_integrity_check.mjs')) {
    failed = true;
  } else {
    const hasRouteGate = existsSync(join(ROOT, 'scripts', 'route_audit_gate.js'));
    const hasRouteCfg = existsSync(join(ROOT, 'data', 'routes.config.json'));
    if (hasRouteGate && hasRouteCfg) {
      if (!runNodeScript('本地路线几何门禁 (G1-G8)', 'scripts/route_audit_gate.js')) {
        failed = true;
      }
    } else {
      record('本地路线几何门禁 (G1-G8)', 'SKIP', 0, 'local-only assets not present');
    }
  }

  if (!failed && !isFast) {
    if (skipBuild) {
      record('生产静态构建', 'SKIP', 0, '--skip-build');
    } else if (!runShellCommand('生产静态构建', 'npm run build')) {
      failed = true;
    }

    if (!failed && !runNodeScript('静态导出产物检查', 'scripts/check_export.mjs')) {
      failed = true;
    }

    if (!failed) {
      if (skipSmoke) {
        record('Playwright 静态站冒烟', 'SKIP', 0, '--skip-smoke');
      } else if (!runShellCommand('Playwright 静态站冒烟', 'npx playwright test')) {
        failed = true;
      }
    }
  }
} finally {
  printSummary();
}

if (failed) {
  process.exit(1);
}
