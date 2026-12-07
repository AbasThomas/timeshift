import { TimeShift } from "@timeshift/sdk";

const DAY = 24 * 60 * 60 * 1000;

async function main() {
  const timeshift = new TimeShift({
    startTime: new Date("2027-01-01T00:00:00.000Z")
  });

  timeshift.on("trial.expired", () => {
    console.log("Trial expired at:", timeshift.now().toISOString());

    return { action: "billing_started" };
  });

  timeshift.on("payment.failed", () => {
    throw new Error("Insufficient funds");
  });

  timeshift.on("payment.retry", () => {
    console.log("Retry executed");
  });

  timeshift.schedule({
    id: "trial-1",
    name: "trial.expired",
    scheduledAt: new Date("2027-01-04T00:00:00.000Z")
  });

  timeshift.schedule({
    id: "payment-1",
    name: "payment.failed",
    scheduledAt: new Date("2027-01-06T00:00:00.000Z")
  });

  timeshift.schedule({
    id: "retry-1",
    name: "payment.retry",
    scheduledAt: new Date("2027-01-08T00:00:00.000Z")
  });

  await timeshift.start();
  await timeshift.advanceBy(10 * DAY);

  console.log("\nExecution history:");

  console.table(
    timeshift.getExecutionHistory().map((record) => ({
      id: record.eventId,
      event: record.eventName,
      scheduled: record.scheduledAt.toISOString(),
      status: record.status,
      error: record.error?.message ?? "-"
    }))
  );

  console.log("\nFinal time:", timeshift.now().toISOString());
}

main().catch(console.error);
