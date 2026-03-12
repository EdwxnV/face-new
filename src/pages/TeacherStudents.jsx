import { useEffect, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { useAppState } from "../context/AppStateContext";
import { db } from "../firebase";

export default function TeacherStudents() {
  const { isFirebaseConfigured } = useAppState();
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadStudents = async () => {
      if (!isFirebaseConfigured || !db) {
        if (active) {
          setRows([]);
          setError("Firebase is not configured.");
          setLoading(false);
        }
        return;
      }

      try {
        setError("");
        const q = query(collection(db, "users"), where("role", "==", "student"));
        const snapshot = await getDocs(q);
        const nextRows = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            firstName: data.firstName ?? "",
            lastName: data.lastName ?? "",
            email: data.email ?? ""
          };
        });

        if (active) setRows(nextRows);
      } catch (err) {
        if (active) {
          setRows([]);
          if (err?.code === "permission-denied") {
            setError("Permission denied by Firestore rules. Allow teachers to read student profiles.");
          } else {
            setError("Failed to load students.");
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadStudents();
    return () => {
      active = false;
    };
  }, [isFirebaseConfigured]);

  return (
    <main className="grid">
      <section className="card full-width">
        <h2>Students List</h2>
        {loading ? (
          <p>Loading students...</p>
        ) : error ? (
          <p className="error-text">{error}</p>
        ) : rows.length === 0 ? (
          <p>No students found.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>First Name</th>
                  <th>Last Name</th>
                  <th>Email</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((student) => (
                  <tr key={student.id}>
                    <td>{student.firstName}</td>
                    <td>{student.lastName}</td>
                    <td>{student.email}</td>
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
