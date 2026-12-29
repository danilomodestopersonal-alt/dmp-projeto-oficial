// Dedicated dmp_data row per student, included by the existing full backup.
// Hex keeps arbitrary student ids out of the backup policy's credential filters.
export function studentPhotoKey(studentId: string) {
  return "student_photo_v1:" + Buffer.from(studentId, "utf8").toString("hex");
}
