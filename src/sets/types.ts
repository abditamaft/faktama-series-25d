import type { MoodTheme } from "../engine/mood";

export interface SetProps {
  mood: MoodTheme;
  durationInFrames: number;
  options?: Record<string, unknown>;
}
