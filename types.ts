export enum ProjectStatus {
  NEW = 'New',
  IN_PROGRESS = 'In Process',
  COMPLETE = 'Complete'
}

export interface WeekEntry {
  weekNumber: number;
  projectName: string;
  status: ProjectStatus;
  notes: string;
  timeSpent: number; // in hours
  // New scorecard fields
  outcomeQuality: number; // 1-5
  timeSaved: number; // 0-100
  repeatability: string;
  useAgain: boolean | null;
}

export interface ProjectStats {
  totalHours: number;
  completedWeeks: number;
  averageHoursPerWeek: number;
  progressPercentage: number;
  avgOutcomeQuality: number;
  avgEfficiencyBoost: number;
}