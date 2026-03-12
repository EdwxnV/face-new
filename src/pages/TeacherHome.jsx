import { useEffect, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { useAppState } from "../context/AppStateContext";
import { db } from "../firebase";

const SUBJECTS_STORAGE_KEY = "face-attendance-subjects";

const loadSubjects = () => {
  try {
    const raw = localStorage.getItem(SUBJECTS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

export default function TeacherHome() {
  const { students, attendance, currentUser, isFirebaseConfigured, addNotification } =
    useAppState();
  const [teachers, setTeachers] = useState([]);
  const [teacherId, setTeacherId] = useState("");
  const [subjectName, setSubjectName] = useState("");
  const [subjectCode, setSubjectCode] = useState("");
  const [subjects, setSubjects] = useState(loadSubjects);
  const [loadingTeachers, setLoadingTeachers] = useState(true);
  const [formMessage, setFormMessage] = useState("");

  useEffect(() => {
    let active = true;

    const loadTeachers = async () => {
      if (!isFirebaseConfigured || !db) {
        if (!active) return;
        const fallback = currentUser ? [currentUser] : [];
        setTeachers(fallback);
        setTeacherId(fallback[0]?.id ?? "");
        setLoadingTeachers(false);
        return;
      }

      try {
        const q = query(collection(db, "users"), where("role", "==", "teacher"));
        const snap = await getDocs(q);
        const found = snap.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            name: data.name || `${data.firstName ?? ""} ${data.lastName ?? ""}`.trim(),
            email: data.email || ""
          };
        });

        if (!active) return;
        const nextTeachers = found.length ? found : currentUser ? [currentUser] : [];
        setTeachers(nextTeachers);
        setTeacherId(nextTeachers[0]?.id ?? "");
      } catch {
        if (!active) return;
        const fallback = currentUser ? [currentUser] : [];
        setTeachers(fallback);
        setTeacherId(fallback[0]?.id ?? "");
      } finally {
        if (active) setLoadingTeachers(false);
      }
    };

    loadTeachers();
    return () => {
      active = false;
    };
  }, [currentUser, isFirebaseConfigured]);

  const handleAddSubject = (event) => {
    event.preventDefault();
    const trimmedName = subjectName.trim();
    const trimmedCode = subjectCode.trim().toUpperCase();

    if (!trimmedName || !trimmedCode || !teacherId) {
      setFormMessage("Please fill all fields.");
      return;
    }

    const alreadyExists = subjects.some(
      (subject) => subject.subjectCode.toUpperCase() === trimmedCode
    );
    if (alreadyExists) {
      setFormMessage("Subject code already exists.");
      return;
    }

    const assignedTeacher = teachers.find((teacher) => teacher.id === teacherId);
    const nextSubject = {
      id: crypto.randomUUID(),
      subjectName: trimmedName,
      subjectCode: trimmedCode,
      teacherId,
      teacherName: assignedTeacher?.name || "Unknown",
      createdAt: new Date().toISOString()
    };

    const next = [nextSubject, ...subjects];
    setSubjects(next);
    localStorage.setItem(SUBJECTS_STORAGE_KEY, JSON.stringify(next));
    setSubjectName("");
    setSubjectCode("");
    setFormMessage("Subject added.");
    addNotification({
      message: `New subject added: ${trimmedName} (${trimmedCode}).`,
      targetRole: "teacher"
    });
  };

  return (
    <main className="grid">
      <section className="card full-width teacher-hero">
        <h2>Welcome, {currentUser?.name}</h2>
        <p>
          Track class operations from one place. Add subjects, map them to teachers, and
          continue with attendance workflows.
        </p>
      </section>

      <section className="card">
        <h2>Overview</h2>
        <p>Total students: {students.length}</p>
        <p>Marked present: {attendance.length}</p>
      </section>

      <section className="card">
        <h2>Add Subject</h2>
        <form className="stack" onSubmit={handleAddSubject}>
          <label className="field">
            <span>Subject Name</span>
            <input
              type="text"
              placeholder="e.g. Data Structures"
              value={subjectName}
              onChange={(event) => setSubjectName(event.target.value)}
            />
          </label>

          <label className="field">
            <span>Subject Code</span>
            <input
              type="text"
              placeholder="e.g. CS301"
              value={subjectCode}
              onChange={(event) => setSubjectCode(event.target.value)}
            />
          </label>

          <label className="field">
            <span>Assign Teacher</span>
            <select
              value={teacherId}
              onChange={(event) => setTeacherId(event.target.value)}
              disabled={loadingTeachers || teachers.length === 0}
            >
              {loadingTeachers && <option>Loading teachers...</option>}
              {!loadingTeachers && teachers.length === 0 && <option>No teachers found</option>}
              {!loadingTeachers &&
                teachers.map((teacher) => (
                  <option key={teacher.id} value={teacher.id}>
                    {teacher.name} {teacher.email ? `(${teacher.email})` : ""}
                  </option>
                ))}
            </select>
          </label>

          {formMessage && <p className="form-note">{formMessage}</p>}
          <button type="submit">Add Subject</button>
        </form>
      </section>

      <section className="card full-width">
        <h2>Subjects</h2>
        {!subjects.length ? (
          <p>No subjects added yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Subject Name</th>
                  <th>Code</th>
                  <th>Assigned Teacher</th>
                </tr>
              </thead>
              <tbody>
                {subjects.map((subject) => (
                  <tr key={subject.id}>
                    <td>{subject.subjectName}</td>
                    <td>{subject.subjectCode}</td>
                    <td>{subject.teacherName}</td>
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
