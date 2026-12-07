import { TimeShift } from "@timeshift/sdk";

const startTime = new Date("2027-01-01T00:00:00.000Z");

// A probabilistic fault: 50% chance payment.charge fails.
// With a fixed seed, the sequence of fault decisions is reproducible.
async function runSimulation(seed: number) {
  const sim = new TimeShift({ startTime, seed });

  sim.addFault({
    id: "flaky-payment",
    name: "Flaky Payment Provider",
    type: "error",
    enabled: true,
    target: "payment.charge",
    probability: 0.5,
    errorMessage: "Injected payment failure.",
  });

  const outcomes: string[] = [];

  for (let i = 0; i < 10; i++) {
    try {
      await sim.execute(`payment.charge`, async () => ({
        transactionId: `TX-${i}`,
      }));
      outcomes.push("success");
    } catch {
      outcomes.push("failed");
    }
  }

  return {
    seed: sim.getSeed(),
    outcomes,
    faultDecisions: sim
      .getFaultExecutionHistory()
      .map((r) => `${r.operation}:${r.status}:${r.faultId ?? "none"}`),
  };
}

async function main() {
  const first = await runSimulation(123456);
  const second = await runSimulation(123456);
  const third = await runSimulation(987654);

  console.log("Run 1 (seed 123456):", first.outcomes.join(","));
  console.log("Run 2 (seed 123456):", second.outcomes.join(","));
  console.log("Run 3 (seed 987654):", third.outcomes.join(","));

  console.log(
    "\nSame seed reproducible:",
    JSON.stringify(first.faultDecisions) ===
      JSON.stringify(second.faultDecisions),
  );

  console.log(
    "Different seed differs:",
    JSON.stringify(first.faultDecisions) !==
      JSON.stringify(third.faultDecisions),
  );
}

main().catch(console.error);
