#!/usr/bin/env node

import {
  analyzeIcons,
  defaultIconroomConfig,
  generateIcons,
  type IconManifest,
  type IconWarning,
  type IconroomConfig,
} from "@iconroom/core";

main().catch((error: unknown) => {
  console.error(`[iconroom] ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});

async function main() {
  const { command, options } = parseArgs(process.argv.slice(2));

  switch (command) {
    case "generate":
    case "build":
      await runGenerate(options);
      break;
    case "check":
      await runCheck(options);
      break;
    case "init":
      printInitHelp();
      break;
    case "dev":
      printPlanned("dev");
      break;
    default:
      printHelp();
      break;
  }
}

async function runGenerate(options: Partial<IconroomConfig>) {
  const result = await generateIcons(options);
  printManifestSummary(result.manifest);
  console.log(`[iconroom] generated ${result.generatedFiles.length} files`);
}

async function runCheck(options: Partial<IconroomConfig>) {
  const result = await analyzeIcons(options);
  printManifestSummary(result.manifest);

  const errorCount = result.manifest.icons.reduce(
    (count, icon) => count + icon.warnings.filter((warning) => warning.severity === "error").length,
    0
  );

  if (errorCount > 0) {
    process.exitCode = 1;
  }
}

function printManifestSummary(manifest: IconManifest) {
  console.log(`[iconroom] found ${manifest.icons.length} icons`);

  for (const icon of manifest.icons) {
    console.log(`\n${icon.sourceFile}`);
    console.log(`  name: ${icon.name}`);
    console.log(`  component: ${icon.componentName}`);
    console.log(`  mode: ${icon.mode}`);
    if (icon.viewBox) console.log(`  viewBox: ${icon.viewBox}`);

    if (icon.warnings.length === 0) {
      console.log("  ok");
      continue;
    }

    for (const warning of icon.warnings) {
      console.log(`  ${formatWarning(warning)}`);
    }
  }
}

function formatWarning(warning: IconWarning) {
  return `${warning.severity} ${warning.code}: ${warning.message}`;
}

function parseArgs(args: string[]) {
  const command = args[0] ?? "help";
  const options: Partial<IconroomConfig> = {};

  for (let index = 1; index < args.length; index += 1) {
    const arg = args[index];
    const next = args[index + 1];

    if (!arg.startsWith("--")) continue;

    const [rawKey, inlineValue] = arg.slice(2).split("=");
    const value = inlineValue ?? next;
    if (!inlineValue) index += 1;

    if (!value) {
      throw new Error(`Missing value for --${rawKey}`);
    }

    switch (rawKey) {
      case "input":
        options.input = value;
        break;
      case "output":
        options.output = value;
        break;
      case "runtime":
        options.runtime = value;
        break;
      case "manifest":
        options.manifest = value;
        break;
      default:
        throw new Error(`Unknown option --${rawKey}`);
    }
  }

  return { command, options };
}

function printHelp() {
  console.log(`Iconroom

Usage:
  iconroom generate --input src/icons/svg --output src/icons/generated --runtime src/icons
  iconroom check --input src/icons/svg

Commands:
  generate  Generate React icon components, types, runtime, and manifest
  check     Analyze SVG icons and report potential issues
  init      Show the default setup
  dev       Planned: watch + local preview

Defaults:
  input    ${defaultIconroomConfig.input}
  output   ${defaultIconroomConfig.output}
  runtime  ${defaultIconroomConfig.runtime}
`);
}

function printInitHelp() {
  console.log(`Iconroom init

For the MVP, create your SVG directory and run generate with explicit paths:

  mkdir -p ${defaultIconroomConfig.input}
  iconroom generate --input ${defaultIconroomConfig.input} --output ${defaultIconroomConfig.output} --runtime ${defaultIconroomConfig.runtime}
`);
}

function printPlanned(name: string) {
  console.log(`[iconroom] ${name} is planned after the generate/check MVP.`);
}
