import type {CalendarRoster} from "@/lib/calendar/roster";
export type StudentStatus = "ACTIVE" | "ARCHIVED";
export type TennisCategory = "RED" | "ORANGE" | "GREEN" | null;

export type WorkoutSlot = "A" | "B" | "C" | "D";
export type WorkoutProtocol = "CONVENTIONAL" | "BISET" | "TRISET" | "B7" | "CIRCUIT" | "MIXED";

export type Exercise = {
  id: string;
  block?: string;
  name: string;
  sets: string;
  reps: string;
  load: string;
  notes?: string;
};

export type Workout = {
  id: string;
  name: string;
  week: number;
  active: boolean;
  slot?: WorkoutSlot;
  protocol?: WorkoutProtocol;
  sequenceSize?: number;
  notes?: string;
  archivedAt?: string;
  validityMode?: "NONE" | "PERIOD" | "SESSIONS";
  validityStartDate?: string;
  validityWeeks?: number;
  validitySessionTarget?: number;
  exercises: Exercise[];
};

export type SessionSource = "PLANNED" | "FREE" | "ATTENDANCE" | "ABSENCE" | "IMPORTED";

export type Session = {
  absenceMode?: import("@/lib/calendar/absence-policy").AbsenceMode;
  attendanceCorrections?: Array<{id:string;at:string;from:"ABSENCE";to:"ATTENDANCE";previousRevision:string;eventId?:string;googleEtag?:string;previousWorkoutName:string}>;
  id: string;
  date: string;
  workoutName: string;
  workoutId?: string;
  focus?: string;
  notes: string;
  completedExercises: Exercise[];
  source?: SessionSource;
  startedAt?: string;
  finishedAt?: string;
  calendarEvent?: Pick<CalendarEvent,"id"|"summary"|"description"|"start"|"end"|"allDay"|"location">;
};

export type Measurements = {
  neck?: string;
  shoulders?: string;
  chest?: string;
  waist?: string;
  abdomen?: string;
  hips?: string;
  rightArm?: string;
  leftArm?: string;
  rightForearm?: string;
  leftForearm?: string;
  rightThigh?: string;
  leftThigh?: string;
  rightCalf?: string;
  leftCalf?: string;
};

export type Assessment = {
  id: string;
  date: string;
  weight?: number | null;
  height?: number | null;
  bodyFatPercent?: number | null;
  fatMass?: number | null;
  leanMass?: number | null;
  leanMassPercent?: number | null;
  bmi?: number | null;
  waterPercent?: number | null;
  muscleMass?: number | null;
  basalMetabolicRate?: number | null;
  phaseAngle?: number | null;
  visceralFat?: number | null;
  bodyCellMass?: number | null;
  hydrationIndex?: number | null;
  totalBodyWaterLiters?: number | null;
  waterLeanPercent?: number | null;
  intracellularWaterLiters?: number | null;
  extracellularWaterLiters?: number | null;
  intracellularWaterPercent?: number | null;
  muscleMassPercent?: number | null;
  muscleFatRatio?: number | null;
  cellularAge?: number | null;
  sourceUrl?: string;
  sourceFileName?: string;
  measurements: Measurements;
  notes: string;
  photos: string[];
};

export type Student = {
  lifecycle?: import('@/lib/students/lifecycle').StudentLifecycle;
  undoneAbsences?: Array<{revision:string;at:string;session:Session;googleEtag?:string}>;
  id: string;
  name: string;
  phone: string;
  email?: string;
  birthDate: string;
  gender?: "MALE" | "FEMALE";
  startDate: string;
  goal: string;
  profession?: string;
  modality?: string;
  schedule86?: { from:string; slots:import("@/lib/schedule86/shared").Slot86[] };
  weeklyFrequency?: string;
  trainingSchedule?: string;
  financialActive?: boolean;
  monthlyAmount?: number;
  monthlyRates90?: import("@/lib/financeiro/rates90").Rates90;
  financeDueDay?: number;
  notes: string;
  notesUpdatedAt?: string;
  restrictions: string;
  injuries?: string;
  medications?: string;
  emergencyContact?: string;
  emergencyPhone?: string;
  status: StudentStatus;
  tennisCategory?: TennisCategory;
  workouts: Workout[];
  sessions: Session[];
  assessments: Assessment[];
};

export type CalendarEvent = {
  kidsLesson?:{date:string;time:string;category:import("@/types/kids").KidsCategory;lessonId:string};
  cancelled?: boolean;
  etag?: string;
  calendarRoster?: CalendarRoster;
  id: string;
  summary: string;
  description?: string;
  start: string;
  end: string;
  allDay?: boolean;
  htmlLink?: string;
  location?: string;
  matchedStudentId?: string | null;
  matchedStudentIds?: string[];
  recurrence?: string[];
  recurringEventId?: string;
  originalStartTime?: string;
};
