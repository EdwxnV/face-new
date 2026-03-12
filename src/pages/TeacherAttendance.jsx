import { useMemo, useState } from "react";
import { useAppState } from "../context/AppStateContext";

const SUBJECTS_STORAGE_KEY = "face-attendance-subjects";
const SUBJECT_ATTENDANCE_STORAGE_KEY = "face-attendance-subject-attendance";

const loadJson = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

export default function TeacherAttendance() {
  const { students } = useAppState();
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const subjects = loadJson(SUBJECTS_STORAGE_KEY, []);
  const subjectAttendance = loadJson(SUBJECT_ATTENDANCE_STORAGE_KEY, {});

  const selectedStudent = useMemo(
    () => students.find((student) => student.id === selectedStudentId) ?? null,
    [students, selectedStudentId]
  );

  const rows = useMemo(() => {
    if (!selectedStudent) return [];

    return subjects.map((subject) => {
      const record = subjectAttendance?.[selectedStudent.id]?.[subject.id] ?? null;
      const totalHours = Number(record?.totalHours ?? 0);
      const presentHours = Number(record?.presentHours ?? 0);
      const percentage = totalHours > 0 ? (presentHours / totalHours) * 100 : 0;

      return {
        id: subject.id,
        subjectName: subject.subjectName,
        subjectCode: subject.subjectCode,
        totalHours,
        presentHours,
        percentage: `${percentage.toFixed(2)}%`
      };
    });
  }, [selectedStudent, subjects, subjectAttendance]);

  return (
    <main className="grid">
      <section className="card full-width">
        <h2>Student Subject Attendance</h2>
        <label className="field">
          <span>Select Student</span>
          <select
            value={selectedStudentId}
            onChange={(event) => setSelectedStudentId(event.target.value)}
          >
            <option value="">Choose a student</option>
            {students.map((student) => (
              <option key={student.id} value={student.id}>
                {student.name} ({student.rollNo})
              </option>
            ))}
          </select>
        </label>
      </section>

      <section className="card full-width">
        <h2>Attendance by Subject</h2>
        {!selectedStudent ? (
          <p>Select a student to view attendance.</p>
        ) : subjects.length === 0 ? (
          <p>No subjects found. Add subjects from the Home tab first.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Subject Name</th>
                  <th>Subject Code</th>
                  <th>Total Hours</th>
                  <th>Present Hours</th>
                  <th>Attendance %</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td>{row.subjectName}</td>
                    <td>{row.subjectCode}</td>
                    <td>{row.totalHours}</td>
                    <td>{row.presentHours}</td>
                    <td>{row.percentage}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
