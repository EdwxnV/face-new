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

export default function TeacherManual() {
  const { students, currentUser, addNotification } = useAppState();
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [mode, setMode] = useState("add_both");
  const [message, setMessage] = useState("");

  const subjects = loadJson(SUBJECTS_STORAGE_KEY, []);

  const teacherSubjects = useMemo(
    () => subjects.filter((subject) => subject.teacherId === currentUser?.id),
    [subjects, currentUser]
  );

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!selectedStudentId || !selectedSubjectId) {
      setMessage("Please select both student and subject.");
      return;
    }

    const data = loadJson(SUBJECT_ATTENDANCE_STORAGE_KEY, {});
    const current = data?.[selectedStudentId]?.[selectedSubjectId] ?? {
      totalHours: 0,
      presentHours: 0
    };

    let nextTotal = Number(current.totalHours) || 0;
    let nextPresent = Number(current.presentHours) || 0;

    if (mode === "add_both") {
      nextTotal += 1;
      nextPresent += 1;
    } else if (mode === "add_total_only") {
      nextTotal += 1;
    } else if (mode === "add_present_only") {
      nextPresent += 1;
    }

    const nextData = {
      ...data,
      [selectedStudentId]: {
        ...(data[selectedStudentId] ?? {}),
        [selectedSubjectId]: {
          totalHours: nextTotal,
          presentHours: nextPresent
        }
      }
    };

    localStorage.setItem(SUBJECT_ATTENDANCE_STORAGE_KEY, JSON.stringify(nextData));
    setMessage("Attendance updated.");

    const selectedStudent = students.find((student) => student.id === selectedStudentId);
    const selectedSubject = teacherSubjects.find((subject) => subject.id === selectedSubjectId);
    if (selectedStudent && selectedSubject) {
      addNotification({
        message: `Manual attendance updated for ${selectedStudent.name} in ${selectedSubject.subjectName}.`,
        targetRole: "teacher"
      });
      addNotification({
        message: `Attendance updated in ${selectedSubject.subjectName} (${selectedSubject.subjectCode}).`,
        targetRole: "student",
        targetUserId: selectedStudent.id
      });
    }
  };

  return (
    <main className="manual-attendance-shell">
      <section className="card manual-attendance-card">
        <h2>Manual Attendance</h2>

        <form className="stack manual-attendance-form" onSubmit={handleSubmit}>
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

          <label className="field">
            <span>Select Subject</span>
            <select
              value={selectedSubjectId}
              onChange={(event) => setSelectedSubjectId(event.target.value)}
              disabled={teacherSubjects.length === 0}
            >
              <option value="">
                {teacherSubjects.length === 0
                  ? "No subjects assigned to you"
                  : "Choose a subject"}
              </option>
              {teacherSubjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.subjectName} ({subject.subjectCode})
                </option>
              ))}
            </select>
          </label>

          <div className="field radio-group">
            <span>Update Mode</span>
            <label className="radio-item">
              <input
                type="radio"
                name="mode"
                value="add_both"
                checked={mode === "add_both"}
                onChange={(event) => setMode(event.target.value)}
              />
              {" Add total and present"}
            </label>
            <label className="radio-item">
              <input
                type="radio"
                name="mode"
                value="add_total_only"
                checked={mode === "add_total_only"}
                onChange={(event) => setMode(event.target.value)}
              />
              {" Add total only"}
            </label>
            <label className="radio-item">
              <input
                type="radio"
                name="mode"
                value="add_present_only"
                checked={mode === "add_present_only"}
                onChange={(event) => setMode(event.target.value)}
              />
              {" Add present only"}
            </label>
          </div>

          {message && <p className="form-note">{message}</p>}
          <button type="submit">Submit</button>
        </form>
      </section>
    </main>
  );
}
