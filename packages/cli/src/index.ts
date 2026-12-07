#!/usr/bin/env node

import { Command } from "commander";
import { TimeShift } from "@timeshift/sdk";

const program = new Command();

program
  .name("timeshift")
  .description("TimeShift — Test tomorrow. Today.")
  .version("0.1.0");

program
  .command("simulate")
  .description("Run a virtual-time simulation")
  .option("-s, --start <date>", "Simulation start date", new Date().toISOString())
  .option("-a, --advance <days>", "Advance virtual time by days", "1")
  .action(async (options) => {
    const startTime = new Date(options.start);
    const days = Number(options.advance);

    if (Number.isNaN(startTime.getTime())) {
      console.error("Invalid start date.");
      process.exitCode = 1;
      return;
    }

    if (!Number.isFinite(days) || days < 0) {
      console.error("Advance must be a non-negative number.");
      process.exitCode = 1;
      return;
    }

    const simulation = new TimeShift({ startTime });

    await simulation.start();

    console.log("Simulation started.");
    console.log("Start:", simulation.now().toISOString());

    await simulation.advanceBy(days * 24 * 60 * 60 * 1000);

    console.log("Current:", simulation.now().toISOString());

    simulation.stop();

    console.log("Status:", simulation.getStatus());
  });

program.parse();
