export interface SimulationConfig {
  startTime: Date;
  speed?: number;
  seed?: number | string;
}

export interface SimulationEvent {
  id: string;
  name: string;
  scheduledAt: Date;
  payload?: unknown;
  recurrenceId?: string;
  occurrence?: number;
  sourceEventId?: string;
}

export type SimulationStatus =
  | "idle"
  | "running"
  | "paused"
  | "completed";
