import { useState, useEffect } from "react";

const API = "http://localhost:3000";

function App() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState("must");
  const [summary, setSummary] = useState(null);

  function loadSummary() {
    fetch(`${API}/today`)
      .then((res) => res.json())
      .then((data) => setSummary(data));
  }

  useEffect(() => {
    fetch(`${API}/tasks`)
      .then((res) => res.json())
      .then((data) => setTasks(data));
      loadSummary(); 
  }, []);

  function addTask() {
    fetch(`${API}/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, priority }),
    })
      .then((res) => res.json())
      .then((newTask) => {
        setTasks([...tasks, newTask]);
        setTitle("");
        loadSummary(); 
      });
  }
  // toggle done: send PUT with the opposite of current done value
  function toggleDone(task) {
    fetch(`${API}/tasks/${task.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ done: !task.done }),
    })
      .then((res) => res.json())
      .then((updated) => {
        setTasks(tasks.map((t) => (t.id === updated.id ? updated : t)));
        loadSummary(); 
      });
  }

  // delete a task
  function deleteTask(id) {
    fetch(`${API}/tasks/${id}`, { method: "DELETE" }).then(() => {
      setTasks(tasks.filter((t) => t.id !== id));
      loadSummary(); 
    });
  }

  return (
    <div style={{ maxWidth: 400, margin: "40px auto", fontFamily: "sans-serif" }}>
      <h1>My Tasks</h1>
      {summary && (
  <div style={{ marginBottom: 20, padding: 12, borderRadius: 8, background: "#f4f4f4" }}>
    <span style={{
      display: "inline-block", width: 16, height: 16, borderRadius: "50%",
      background: summary.dayComplete ? "#27ae60" : "#c0392b", marginRight: 8,
    }} />
    {summary.dayComplete ? "Day complete! 🔥" : `${summary.mustDone}/${summary.totalMust} must-dos done`}
    <strong style={{ float: "right" }}>{summary.points} pts</strong>
  </div>
)}
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="What needs doing?"
      />
      <select value={priority} onChange={(e) => setPriority(e.target.value)}>
  <option value="must">Must-do</option>
  <option value="bonus">Bonus</option>
</select>
      <button onClick={addTask}>Add</button>

      <ul>
        {tasks.map((task) => (
          <li key={task.id}>
            <input
              type="checkbox"
              checked={task.done}
              onChange={() => toggleDone(task)}
            />
            <span style={{ textDecoration: task.done ? "line-through" : "none" }}>
  {task.title}{" "}
  <small style={{ color: task.priority === "must" ? "#c0392b" : "#7f8c8d" }}>
    ({task.priority})
  </small>
</span>
            <button onClick={() => deleteTask(task.id)}>❌</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default App;