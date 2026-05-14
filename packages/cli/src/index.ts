#!/usr/bin/env node

import { defaultIconroomConfig } from "@iconroom/core";

const command = process.argv[2] ?? "help";

switch (command) {
  case "init":
    printPlanned("init");
    break;
  case "build":
    printPlanned("build");
    break;
  case "dev":
    printPlanned("dev");
    break;
  case "check":
    printPlanned("check");
    break;
  default:
    printHelp();
    break;
}

function printHelp() {
  console.log(`Iconroom

Usage:
  iconroom init
  iconroom dev
  iconroom build
  iconroom check
`);
}

function printPlanned(name: string) {
  console.log(`[iconroom] ${name} is planned.`);
  console.log(`[iconroom] default input: ${defaultIconroomConfig.input}`);
}

