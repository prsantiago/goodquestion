#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const MAX_STANDARD_LINES = 400;

// Legacy files that currently exceed the standard budget.
// These are grandfathered with strict ceilings: they must not grow further,
// and should ratchet downward as deepening refactors land.
const LEGACY_CEILINGS = {
  'src/orchestrator/research-answer.ts': 1600,
  'src/agents/builder.ts': 1500,
  'src/agents/storyteller.ts': 660,
  'src/agents/researcher.ts': 470,
  'src/adapters/search/live-search.ts': 460,
};

function collectSourceFiles(dir, fileList = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectSourceFiles(fullPath, fileList);
    } else if (entry.isFile() && (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx'))) {
      fileList.push(fullPath);
    }
  }
  return fileList;
}

const rootDir = process.cwd();
const srcDir = path.join(rootDir, 'src');

if (!fs.existsSync(srcDir)) {
  console.error('Error: src directory not found');
  process.exit(1);
}

const sourceFiles = collectSourceFiles(srcDir);
const violations = [];
const legacyWarnings = [];

for (const filePath of sourceFiles) {
  const relPath = path.relative(rootDir, filePath);
  const content = fs.readFileSync(filePath, 'utf-8');
  const lineCount = content.split('\n').length;

  const legacyCeiling = LEGACY_CEILINGS[relPath];
  if (legacyCeiling !== undefined) {
    if (lineCount > legacyCeiling) {
      violations.push({
        file: relPath,
        lineCount,
        limit: legacyCeiling,
        isLegacy: true,
      });
    } else {
      legacyWarnings.push({
        file: relPath,
        lineCount,
        ceiling: legacyCeiling,
      });
    }
  } else if (lineCount > MAX_STANDARD_LINES) {
    violations.push({
      file: relPath,
      lineCount,
      limit: MAX_STANDARD_LINES,
      isLegacy: false,
    });
  }
}

if (legacyWarnings.length > 0) {
  console.log(`[check-file-sizes] Monitored legacy files (${legacyWarnings.length}):`);
  for (const item of legacyWarnings) {
    console.log(`  - ${item.file}: ${item.lineCount} lines (ceiling: ${item.ceiling})`);
  }
}

if (violations.length > 0) {
  console.error('\n[check-file-sizes] FAILED: The following files exceed line count budgets:');
  for (const v of violations) {
    if (v.isLegacy) {
      console.error(
        `  - ${v.file}: ${v.lineCount} lines exceeds grandfathered ceiling of ${v.limit} lines!`
      );
    } else {
      console.error(
        `  - ${v.file}: ${v.lineCount} lines exceeds standard budget of ${v.limit} lines!`
      );
    }
  }
  console.error('\nAction: Extract sub-modules or decompose responsibilities before committing.\n');
  process.exit(1);
}

console.log(`\n[check-file-sizes] PASS: All ${sourceFiles.length} source files within budgets.\n`);
