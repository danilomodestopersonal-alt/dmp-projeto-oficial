export type KidsCategory = "WHITE" | "PURPLE" | "RED" | "ORANGE" | "GREEN" | "YELLOW";
export type KidsAttendanceStatus = "PRESENT" | "ABSENT";
export type KidsLessonStatus = "SCHEDULED" | "COMPLETED" | "CANCELLED" | "HOLIDAY";
export type KidsReplacementStatus = "NONE" | "PENDING" | "SCHEDULED" | "COMPLETED";

export type KidsBillingMode = "ONE_TIME" | "RECURRING" | "INSTALLMENTS";
export type KidsStudent = {
  id:string; name:string; active:boolean; startDate?:string; birthDate?:string;
  fatherName?:string; fatherPhone?:string; motherName?:string; motherPhone?:string;
  primaryContact?:"FATHER"|"MOTHER"; financialResponsible?:string; notes?:string;
  monthlyAmount?:number; dueDay?:number; billingMode?:KidsBillingMode; installmentCount?:number;
  oneTimePaymentCompetence?:string;
};

export type KidsClass = {
  history?:Array<{from:string;value:Omit<KidsClass,"history">}>;
  id:string;
  name:string;
  weekday:number;
  startTime:string;
  endTime:string;
  category:KidsCategory;
  teacher:string;
  students:KidsStudent[];
  active:boolean;
  updatedAt:string;
};

export type KidsLessonImage = { name:string; dataUrl:string; mimeType?:string };

export type KidsLesson = {
  teacherSubstitution?:{operationId:string;date:string;recordedAt:string;googleEventIds:string[];teacherName?:string};
  id:string;
  classId:string;
  classSnapshot?:KidsClass;
  date:string;
  status:KidsLessonStatus;
  attendance:Record<string,KidsAttendanceStatus>;
  absenceReplacementRights?:Record<string,boolean>;
  objective:string;
  theme?:string;
  pedagogicalFocus?:string;
  stations?:string[];
  teacherTip?:string;
  plannedPlan:string;
  actualPlan:string;
  notes:string;
  cancelReason?:"RAIN"|"OTHER";
  cancelReasonOther?:string;
  image?:KidsLessonImage;
  replacementEligible:boolean;
  replacementStatus:KidsReplacementStatus;
  replacementDate?:string;
  kind?:"REGULAR"|"REPLACEMENT";
  replacementName?:string;
  replacementCategory?:KidsCategory;
  replacementStartTime?:string;
  replacementEndTime?:string;
  replacementCapacity?:number;
  replacementStudentIds?:string[];
  replacementOriginalStudentIds?:string[];
  replacementRosterMode?:"LEVEL_ALL"|"CUSTOM";
  replacementRosterLocked?:boolean;
  replacementIntegrityVersion?:number;
  updatedAt:string;
};

/** Individual attendance outside the personal agenda; never a KidsLesson. */
export type KidsExternalReplacement = {
  id:string; studentId:string; studentName:string; date:string; time:string;
  teacher:string; category:KidsCategory; notes:string;
  status:"ACTIVE"|"VOID"; revision:number; createdAt:string; updatedAt:string;
};
export type KidsExternalReplacementAudit = {
  operationId:string; requestKey:string; action:"create"|"update"|"void";
  recordId:string; before:KidsExternalReplacement|null; after:KidsExternalReplacement;
  balanceBefore:{due:number;replaced:number;balance:number};
  balanceAfter:{due:number;replaced:number;balance:number}; recordedAt:string;
};

export type KidsReplacementUsage = {
  id:string;
  studentId:string;
  lessonId:string;
  date:string;
  attendance:KidsAttendanceStatus;
  recordedAt:string;
};

export type KidsReplacement = {
  id:string; studentId:string; classId:string; sourceLessonId:string; sourceDate:string;
  origin?:"INDIVIDUAL_ABSENCE";
  reason:string; status:"PENDING"|"SCHEDULED"|"COMPLETED"; scheduledDate?:string; completedDate?:string;
  destinationLessonId?:string;
  attendance?:KidsAttendanceStatus;
};

export type KidsEventStatus = "PROGRAMMED" | "CONFIRMED" | "COMPLETED" | "CANCELLED";
export type KidsEventType = "CLINIC" | "TMC_ADULT" | "TMC_KIDS" | "RANKING" | "INTERNAL" | "OTHER";

export type KidsEvent = {
  id:string;
  name:string;
  startDate:string;
  endDate?:string;
  description?:string;
  notes?:string;
  year:number;
  driveUrl?:string;
  status?:KidsEventStatus;
  type?:KidsEventType;
};

export type KidsAbsenceAudit = {
  key:string; origin:"DS"|"DMP"; studentId:string; classId:string; lessonId:string; date:string;
  before:{attendance:KidsAttendanceStatus; replacementRight:boolean};
  after:{attendance:KidsAttendanceStatus; replacementRight:boolean}; recordedAt:string;
  revision?:number; sourceEventId?:string;
};

export type Plan68={start:string;end:string;deadline:string;classes:KidsClass[];ready:boolean};
export type KidsData = {
  plan68?: Plan68;
  regularEnd68?:string;
  // Snapshot owned by the server. A snapshot never nests earlier semesters.
  archivedSemesters?:KidsData[];
  // Preserve unexpected legacy occurrences, without showing or auto-confirming them.
  suspendedRegularLessons?:KidsLesson[];
  externalReplacements?:KidsExternalReplacement[];
  externalReplacementAudit?:KidsExternalReplacementAudit[];
  automaticAttendanceAudit?:import("@/lib/kids/automatic-attendance").AutomaticAttendanceAudit[];
  homeAttendanceAudit?:import("@/lib/kids/home-attendance").HomeAttendanceAudit[];
  replacementRosterAudit?:Array<{lessonId:string;date:string;added:string[];removed:string[];before:string[];after:string[];recordedAt:string}>;
  absenceAudit?:KidsAbsenceAudit[];
  version:1;
  semesterStart:string;
  semesterEnd:string;
  classes:KidsClass[];
  lessons:KidsLesson[];
  replacements?:KidsReplacement[];
  replacementUsages?:KidsReplacementUsage[];
  events?:KidsEvent[];
  deletedEventIds?:string[];
  updatedAt:string;
};
