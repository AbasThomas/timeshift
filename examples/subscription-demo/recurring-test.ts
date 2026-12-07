import { TimeShift } from "@timeshift/sdk";

const DAY = 24 * 60 * 60 * 1000;

async function main() {
  const simulation = new TimeShift({
    startTime: new Date("2027-01-01T00:00:00.000Z")
  });

  simulation.on("subscription.charge", (event) => {
    console.log(
      `Charge occurrence ${event.occurrence}:`,
      simulation.now().toISOString()
    );

    return {
      subscriptionId: "sub-123",
      occurrence: event.occurrence
    };
  });

  simulation.on("subscription.reminder", () => {
    console.log("Reminder:", simulation.now().toISOString());
  });

  const billingId = simulation.scheduleRecurring(
    {
      id: "monthly-charge",
      name: "subscription.charge",
      scheduledAt: new Date("2027-01-02T00:00:00.000Z")
    },
    {
      intervalMs: 7 * DAY,
      maxOccurrences: 4
    }
  );

  simulation.scheduleRecurring(
    {
      id: "daily-reminder",
      name: "subscription.reminder",
      scheduledAt: new Date("2027-01-03T00:00:00.000Z")
    },
    {
      intervalMs: DAY,
      maxOccurrences: 5
    }
  );

  await simulation.start();
  await simulation.advanceBy(35 * DAY);

  console.log("\nBilling recurrence ID:", billingId);
  console.log("\nExecution history:");

  console.table(
    simulation.getExecutionHistory().map((record) => ({
      event: record.eventName,
      occurrence: record.occurrence ?? "-",
      time: record.scheduledAt.toISOString(),
      status: record.status
    }))
  );

  console.log("\nFinal time:", simulation.now().toISOString());
}

main().catch(console.error);
