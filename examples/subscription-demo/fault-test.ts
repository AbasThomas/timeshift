import { TimeShift } from "@timeshift/sdk";

async function main() {
  const timeShift = new TimeShift({
    startTime: new Date("2027-01-01T00:00:00.000Z"),
  });

  timeShift.addFault({
    id: "payment-provider-down",
    name: "Payment Provider Unavailable",
    type: "unavailable",
    enabled: true,
    target: "payment.charge",
  });

  timeShift.addFault({
    id: "email-network-delay",
    name: "Email Network Delay",
    type: "latency",
    enabled: true,
    target: "email.send",
    latencyMs: 100,
  });

  const operations: {
    name: string;
    handler: () => Promise<unknown>;
  }[] = [
    {
      name: "payment.charge",
      handler: async () => ({
        transactionId: "TX-001",
        amount: 5000,
      }),
    },
    {
      name: "email.send",
      handler: async () => ({
        message: "Subscription reminder sent",
      }),
    },
    {
      name: "user.create",
      handler: async () => ({
        userId: "USER-001",
      }),
    },
  ];

  for (const operation of operations) {
    try {
      const result = await timeShift.execute(
        operation.name,
        operation.handler,
      );

      console.log(`SUCCESS: ${operation.name}`, result);
    } catch (error) {
      console.log(
        `FAILED: ${operation.name}`,
        error instanceof Error ? error.message : error,
      );
    }
  }

  console.log("\nFAULT EXECUTION HISTORY");

  console.table(timeShift.getFaultExecutionHistory());
}

main().catch(console.error);
