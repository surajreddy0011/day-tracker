import { useState, useEffect } from "react";
import "./App.css";

const API = "http://localhost:3000";

function App() {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");

  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState("must");
  const [summary, setSummary] = useState(null);

  // whenever we have a token, load tasks + summary
  useEffect(() => {
    if (token) {
      loadTasks();
      loadSummary();
    }
  }, [token]);

  function loadTasks() {
    fetch(`${API}/tasks`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.json())
      .then((data) => setTasks(data));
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

  function addTask() {
    fetch(`${API}/tasks`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ title, priority }),
    })
      .then((res) => res.json())
      .then((newTask) => {
        setTasks([...tasks, newTask]);
        setTitle("");
        loadSummary();
      });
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

  // ---- LOGIN SCREEN ----
  if (!token) {
    return (
      <div className="app">
        <h1>My Day 🌱</h1>
        <div className="add-row" style={{ flexDirection: "column" }}>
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
          {authError && <p style={{ color: "var(--red)" }}>{authError}</p>}
          <button onClick={login}>Log in</button>
          <button onClick={signup}>Sign up</button>
        </div>
      </div>
    );
  }

  // ---- MAIN APP (logged in) ----
  return (
    <div className="app">
      <h1>My Day 🌱</h1>
      <button onClick={logout} style={{ float: "right" }}>Log out</button>

      {summary && (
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
    </div>
  );
}

export default App;