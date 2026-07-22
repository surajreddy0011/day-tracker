import { useState, useEffect } from "react";
import "./App.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:3000";
function App() {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [viewDate, setViewDate] = useState("today"); // "today" or "tomorrow"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [history, setHistory] = useState(null);

  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState("must");
  const [summary, setSummary] = useState(null);
  const [timeEntries, setTimeEntries] = useState([]);
const [activity, setActivity] = useState("");
const [minutes, setMinutes] = useState("");

  // whenever we have a token, load tasks + summary
  useEffect(() => {
    if (token) {
      loadTasks();
      loadSummary();
      loadTimeEntries();
      loadHistory(); 
    }
  }, [token, viewDate]);   // ← add viewDate here

  function getDateString(offsetDays) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().split("T")[0];
  }
  
  const selectedDate = viewDate === "today" ? getDateString(0) : getDateString(1);

  function loadTasks() {
    fetch(`${API}/tasks?date=${selectedDate}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => setTasks(data));
  }
  
  function addTask() {
    fetch(`${API}/tasks`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ title, priority, date: selectedDate }),
    })
      .then((res) => res.json())
      .then((newTask) => {
        if (selectedDate === getDateString(0)) loadSummary(); // only affects today's points
        loadTasks(); // refresh the current view
        setTitle("");
      });
  }

  function loadSummary() {
    fetch(`${API}/today`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.json())
      .then((data) => setSummary(data));
  }


  function signup() {
    fetch(`${API}/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.error) setAuthError(data.error);
        else login(); // auto-login after signup
      });
  }

  function login() {
    fetch(`${API}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.error) {
          setAuthError(data.error);
        } else {
          localStorage.setItem("token", data.token);
          setToken(data.token);
          setAuthError("");
        }
      });
  }

  function logout() {
    localStorage.removeItem("token");
    setToken(null);
    setTasks([]);
    setSummary(null);
  }

 

  function toggleDone(task) {
    fetch(`${API}/tasks/${task.id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ done: !task.done }),
    })
      .then((res) => res.json())
      .then((updated) => {
        setTasks(tasks.map((t) => (t.id === updated.id ? updated : t)));
        loadSummary();
      });
  }

  function deleteTask(id) {
    fetch(`${API}/tasks/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    }).then(() => {
      setTasks(tasks.filter((t) => t.id !== id));
      loadSummary();
    });
  }


  function loadTimeEntries() {
    fetch(`${API}/time`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.json())
      .then((data) => setTimeEntries(data));
  }
  
  function addTimeEntry() {
    fetch(`${API}/time`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ activity, minutes }),
    })
      .then((res) => res.json())
      .then((entry) => {
        setTimeEntries([...timeEntries, entry]);
        setActivity("");
        setMinutes("");
      });
  }

  function loadHistory() {
    fetch(`${API}/history?days=14`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => setHistory(data));
  }
  
  function deleteTimeEntry(id) {
    fetch(`${API}/time/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    }).then(() => {
      setTimeEntries(timeEntries.filter((t) => t.id !== id));
    });
  }

  if (!token) {
    return (
      <div className="auth-screen">
        <div className="auth-card">
          <h1>My Day 🌱</h1>
          <input
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            placeholder="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {authError && <p style={{ color: "var(--red)", fontSize: 13 }}>{authError}</p>}
          <button className="btn-primary" onClick={login}>Log in</button>
          <button className="btn-secondary" onClick={signup}>
            No account? Sign up
          </button>
        </div>
      </div>
    );
  }

  // ---- MAIN APP (logged in) ----
  return (
    <div className="app">
    <div className="app-header">
  <h1>My Day 🌱</h1>
  <button className="logout-btn" onClick={logout}>Log out</button>
</div>
<div className="add-row" style={{ marginBottom: 16 }}>
  <button
    className={viewDate === "today" ? "btn-primary" : "logout-btn"}
    onClick={() => setViewDate("today")}
  >
    Today
  </button>
  <button
    className={viewDate === "tomorrow" ? "btn-primary" : "logout-btn"}
    onClick={() => setViewDate("tomorrow")}
  >
    Tomorrow
  </button>
</div>

      {viewDate === "today" && summary && (
        <div className="summary">
          <span className={`dot ${summary.dayComplete ? "green" : "red"}`} />
          <span className="summary-text">
            {summary.dayComplete
              ? "Day complete! 🔥"
              : `${summary.mustDone}/${summary.totalMust} must-dos done`}
          </span>
          <span className="summary-points">{summary.points} pts</span>
        </div>
      )}

      <div className="add-row">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What needs doing?"
        />
        <select value={priority} onChange={(e) => setPriority(e.target.value)}>
          <option value="must">Must</option>
          <option value="bonus">Bonus</option>
        </select>
        <button onClick={addTask}>Add</button>
      </div>

      <ul className="task-list">
        {tasks.map((task) => (
          <li className="task" key={task.id}>
            <input
              type="checkbox"
              checked={task.done}
              onChange={() => toggleDone(task)}
            />
            <span className={`task-title ${task.done ? "done" : ""}`}>
              {task.title}
            </span>
            <span className={`badge ${task.priority}`}>{task.priority}</span>
            <button className="delete-btn" onClick={() => deleteTask(task.id)}>
              🗑️
            </button>
          </li>
        ))}
      </ul>
      {viewDate === "today" && (
  <>
    <h2 style={{ marginTop: 32, marginBottom: 12 }}>Time Log ⏱️</h2>

    <div className="add-row">
      <input
        value={activity}
        onChange={(e) => setActivity(e.target.value)}
        placeholder="Activity (e.g. Coding)"
      />
      <input
        value={minutes}
        onChange={(e) => setMinutes(e.target.value)}
        placeholder="Minutes"
        type="number"
        style={{ width: 90 }}
      />
      <button onClick={addTimeEntry}>Log</button>
    </div>

    <ul className="task-list">
      {timeEntries.map((entry) => (
        <li className="task" key={entry.id}>
          <span className="task-title">{entry.activity}</span>
          <span className="badge bonus">{entry.minutes} min</span>
          <button className="delete-btn" onClick={() => deleteTimeEntry(entry.id)}>
            🗑️
          </button>
        </li>
      ))}
    </ul>
  </>
)}
{viewDate === "today" && history && (
  <div className="history-card">
    <div className="history-title">Last 14 days</div>
    <div className="history-dots">
      {history.history.map((day) => (
        <div key={day.date} className={`history-dot ${day.status}`} title={day.date} />
      ))}
    </div>
    <div className="streak-line">🔥 Current streak: {history.currentStreak} days</div>
  </div>
)}
    </div>
  );
}

export default App;