import { useEffect, useMemo, useState } from "react";
import { api, clearToken, getToken, setToken } from "./api";

export default function App() {
  const [token, setTokenState] = useState(getToken());
  const [user, setUser] = useState(null);

  const [mode, setMode] = useState("login");
  const [authEmail, setAuthEmail] = useState("test@test.lt");
  const [authPassword, setAuthPassword] = useState("test123");
  const [authName, setAuthName] = useState("Test");
  const [authError, setAuthError] = useState("");

  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [appError, setAppError] = useState("");

  const [newProjectName, setNewProjectName] = useState("");
  const [newProjectDesc, setNewProjectDesc] = useState("");

  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDesc, setNewTaskDesc] = useState("");

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) || null,
    [projects, selectedProjectId]
  );

  async function loadData() {
    setAppError("");
    setLoading(true);
    try {
      const [p, t] = await Promise.all([api.getProjects(), api.getTasks()]);
      setProjects(p);
      setTasks(t);
      if (!selectedProjectId && p.length) setSelectedProjectId(p[0].id);
    } catch (e) {
      setAppError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token) loadData();
  }, [token]);

  async function handleAuthSubmit(e) {
    e.preventDefault();
    setAuthError("");
    try {
      if (mode === "register") {
        await api.register({ name: authName, email: authEmail, password: authPassword });
      }
      const result = await api.login({ email: authEmail, password: authPassword });
      setToken(result.token);
      setTokenState(result.token);
      setUser(result.user);
    } catch (e2) {
      setAuthError(e2.message);
    }
  }

  function logout() {
    clearToken();
    setTokenState(null);
    setUser(null);
    setProjects([]);
    setTasks([]);
  }

  async function createProject(e) {
    e.preventDefault();
    setAppError("");
    try {
      const p = await api.createProject({ name: newProjectName, description: newProjectDesc });
      setNewProjectName("");
      setNewProjectDesc("");
      setProjects((prev) => [p, ...prev]);
      setSelectedProjectId(p.id);
    } catch (e2) {
      setAppError(e2.message);
    }
  }

  async function createTask(e) {
    e.preventDefault();
    setAppError("");
    if (!selectedProjectId) {
      setAppError("Pirma pasirink projektą");
      return;
    }
    try {
      const t = await api.createTask({
        projectId: selectedProjectId,
        title: newTaskTitle,
        description: newTaskDesc,
      });
      setNewTaskTitle("");
      setNewTaskDesc("");
      setTasks((prev) => [t, ...prev]);
    } catch (e2) {
      setAppError(e2.message);
    }
  }

  async function toggleDone(task) {
    setAppError("");
    try {
      const nextStatus = task.status === "DONE" ? "NEW" : "DONE";
      const updated = await api.updateTask(task.id, { status: nextStatus });

      setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
    } catch (e) {
      setAppError(e.message);
    }
  }

  if (!token) {
    return (
      <div style={styles.page}>
        <div style={styles.card}>
          <h2 style={{ marginTop: 0 }}>Darbai ir užduotys</h2>

          <div style={styles.switchRow}>
            <button
              style={mode === "login" ? styles.btnPrimary : styles.btnGhost}
              onClick={() => setMode("login")}
              type="button"
            >
              Login
            </button>
            <button
              style={mode === "register" ? styles.btnPrimary : styles.btnGhost}
              onClick={() => setMode("register")}
              type="button"
            >
              Register
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} style={{ display: "grid", gap: 10 }}>
            {mode === "register" && (
              <input
                style={styles.input}
                placeholder="Vardas"
                value={authName}
                onChange={(e) => setAuthName(e.target.value)}
              />
            )}
            <input
              style={styles.input}
              placeholder="El. paštas"
              value={authEmail}
              onChange={(e) => setAuthEmail(e.target.value)}
            />
            <input
              style={styles.input}
              type="password"
              placeholder="Slaptažodis"
              value={authPassword}
              onChange={(e) => setAuthPassword(e.target.value)}
            />

            {authError && <div style={styles.error}>{authError}</div>}

            <button style={styles.btnPrimary} type="submit">
              {mode === "login" ? "Prisijungti" : "Registruotis + prisijungti"}
            </button>

            <div style={{ fontSize: 12, opacity: 0.8 }}>
              Backend: <code>http://localhost:4000</code> (per Vite proxy kviečiam <code>/api</code>)
            </div>
          </form>
        </div>
      </div>
    );
  }

  const visibleTasks = tasks.filter(
    (t) => !selectedProjectId || t.projectId === selectedProjectId
  );

  const activeTasks = visibleTasks.filter((t) => t.status !== "DONE");
  const doneTasks = visibleTasks.filter((t) => t.status === "DONE");

  return (
    <div style={styles.page}>
      <div style={{ ...styles.header, gap: 10 }}>
        <h2 style={{ margin: 0 }}>Darbai ir užduotys</h2>
        <div style={{ marginLeft: "auto", display: "flex", gap: 10, alignItems: "center" }}>
          <span style={{ opacity: 0.8, fontSize: 13 }}>{user?.email || "Prisijungta"}</span>
          <button style={styles.btnGhost} onClick={logout}>
            Logout
          </button>
        </div>
      </div>

      {appError && <div style={{ ...styles.card, ...styles.error }}>{appError}</div>}

      <div style={styles.grid}>
        <div style={styles.card}>
          <div style={styles.cardTitleRow}>
            <h3 style={{ margin: 0 }}>Projektai</h3>
            <button style={styles.btnGhost} onClick={loadData} disabled={loading}>
              Refresh
            </button>
          </div>

          <form onSubmit={createProject} style={{ display: "grid", gap: 8, marginTop: 12 }}>
            <input
              style={styles.input}
              placeholder="Projekto pavadinimas"
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
            />
            <input
              style={styles.input}
              placeholder="Aprašymas (nebūtina)"
              value={newProjectDesc}
              onChange={(e) => setNewProjectDesc(e.target.value)}
            />
            <button style={styles.btnPrimary} type="submit">
              Sukurti projektą
            </button>
          </form>

          <div style={{ marginTop: 14, display: "grid", gap: 8 }}>
            {projects.map((p) => (
              <button
                key={p.id}
                style={p.id === selectedProjectId ? styles.itemActive : styles.item}
                onClick={() => setSelectedProjectId(p.id)}
              >
                <div style={{ fontWeight: 600 }}>{p.name}</div>
                <div style={{ fontSize: 12, opacity: 0.75 }}>{p.description || "-"}</div>
              </button>
            ))}
            {!projects.length && <div style={{ opacity: 0.7 }}>Nėra projektų</div>}
          </div>
        </div>

        <div style={styles.card}>
          <div style={styles.cardTitleRow}>
            <h3 style={{ margin: 0 }}>Užduotys</h3>
            <div style={{ fontSize: 12, opacity: 0.75 }}>
              Projektas: <b>{selectedProject?.name || "-"}</b>
            </div>
          </div>

          <form onSubmit={createTask} style={{ display: "grid", gap: 8, marginTop: 12 }}>
            <input
              style={styles.input}
              placeholder="Užduoties pavadinimas"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
            />
            <input
              style={styles.input}
              placeholder="Aprašymas (nebūtina)"
              value={newTaskDesc}
              onChange={(e) => setNewTaskDesc(e.target.value)}
            />
            <button style={styles.btnPrimary} type="submit">
              Sukurti užduotį
            </button>
          </form>

          <div style={{ marginTop: 14, display: "grid", gap: 10 }}>
            <div style={{ fontWeight: 700, opacity: 0.9 }}>Aktyvios</div>

            {activeTasks.map((t) => (
              <div key={t.id} style={styles.task}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <input
                      type="checkbox"
                      checked={false}
                      onChange={() => toggleDone(t)}
                      title="Pažymėti kaip atliktą"
                    />
                    <div style={{ fontWeight: 700 }}>{t.title}</div>
                  </div>
                </div>

                <div style={{ fontSize: 13, opacity: 0.85, marginTop: 4 }}>
                  {t.description || "-"}
                </div>
              </div>
            ))}

            {!activeTasks.length && <div style={{ opacity: 0.7 }}>Nėra aktyvių užduočių</div>}

            <div style={{ fontWeight: 700, opacity: 0.9, marginTop: 6 }}>Atliktos</div>

            {doneTasks.map((t) => (
              <div key={t.id} style={styles.task}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <input
                      type="checkbox"
                      checked={true}
                      onChange={() => toggleDone(t)}
                      title="Grąžinti į aktyvias"
                    />
                    <div style={{ fontWeight: 700, textDecoration: "line-through", opacity: 0.7 }}>
                      {t.title}
                    </div>
                  </div>
                </div>

                <div style={{ fontSize: 13, opacity: 0.7, marginTop: 4 }}>
                  {t.description || "-"}
                </div>
              </div>
            ))}

            {!doneTasks.length && <div style={{ opacity: 0.7 }}>Nėra atliktų užduočių</div>}
          </div>
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: {
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif",
    padding: 16,
    maxWidth: 1100,
    margin: "0 auto",
  },
  header: {
    display: "flex",
    alignItems: "center",
    padding: "12px 14px",
    border: "1px solid #ddd",
    borderRadius: 12,
    marginBottom: 14,
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "1fr 1.2fr",
    gap: 14,
  },
  card: {
    border: "1px solid #ddd",
    borderRadius: 12,
    padding: 14,
    background: "#fff",
  },
  cardTitleRow: { display: "flex", alignItems: "center", justifyContent: "space-between" },
  input: {
    padding: "10px 12px",
    borderRadius: 10,
    border: "1px solid #ccc",
    outline: "none",
  },
  btnPrimary: {
    padding: "10px 12px",
    borderRadius: 10,
    border: "1px solid #111",
    background: "#111",
    color: "#fff",
    cursor: "pointer",
  },
  btnGhost: {
    padding: "8px 10px",
    borderRadius: 10,
    border: "1px solid #ccc",
    background: "#fff",
    cursor: "pointer",
  },
  item: {
    textAlign: "left",
    padding: 10,
    borderRadius: 12,
    border: "1px solid #ddd",
    background: "#fff",
    cursor: "pointer",
  },
  itemActive: {
    textAlign: "left",
    padding: 10,
    borderRadius: 12,
    border: "1px solid #111",
    background: "#f6f6f6",
    cursor: "pointer",
  },
  task: {
    border: "1px solid #ddd",
    borderRadius: 12,
    padding: 12,
    background: "#fafafa",
  },
  switchRow: { display: "flex", gap: 8, marginBottom: 12 },
  error: {
    background: "#ffe9e9",
    border: "1px solid #ffb3b3",
    padding: 10,
    borderRadius: 10,
    color: "#7a0000",
  },
};
