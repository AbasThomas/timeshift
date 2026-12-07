export interface SimulationConfig {
  startTime: Date;
  speed?: number;
}

export interface SimulationEvent {
  id: string;
  name: string;
  scheduledAt: Date;
  payload?: unknown;

  // Populated automatically for recurring events.
  recurrenceId?: string;
  occurrence?: number;
  sourceEventId?: string;
}

export type SimulationStatus =
  | "idle"
  | "running"
  | "paused"
  | "completed";
