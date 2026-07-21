const cors = require("cors");
const express = require("express");

const { PrismaClient } = require("@prisma/client");

const app = express();
app.use(cors());
const prisma = new PrismaClient(); // our connection to the database
app.use(express.json());

// Test route
app.get("/", (req, res) => {
  res.json({ message: "Server is alive!" });
});

// CREATE a task
// CREATE a task
app.post("/tasks", async (req, res) => {
  const { title, priority } = req.body;

  // today's date as "YYYY-MM-DD" (e.g. "2026-07-20")
  const today = new Date().toISOString().split("T")[0];

  const task = await prisma.task.create({
    data: {
      title: title,
      priority: priority || "must", // default to must if not sent
      date: today,                  // auto-stamp today
    },
  });
  res.json(task);
});

// READ all tasks
// READ today's tasks
app.get("/tasks", async (req, res) => {
  const today = new Date().toISOString().split("T")[0];
  const tasks = await prisma.task.findMany({
    where: { date: today },   // only today's tasks
  });
  res.json(tasks);
});

// GET today's summary: points + whether the day is "complete"
app.get("/today", async (req, res) => {
  const today = new Date().toISOString().split("T")[0];

  const tasks = await prisma.task.findMany({ where: { date: today } });

  // split into must-dos and bonus tasks
  const mustTasks = tasks.filter((t) => t.priority === "must");
  const bonusTasks = tasks.filter((t) => t.priority === "bonus");

  const mustDone = mustTasks.filter((t) => t.done).length;
  const bonusDone = bonusTasks.filter((t) => t.done).length;

  // a day is "complete" only if there's at least 1 must-do AND all are done
  const dayComplete = mustTasks.length > 0 && mustDone === mustTasks.length;

  // points
  let points = mustDone * 10 + bonusDone * 5;
  if (dayComplete) points += 20; // streak bonus

  res.json({
    date: today,
    totalMust: mustTasks.length,
    mustDone: mustDone,
    dayComplete: dayComplete,
    points: points,
  });
});

// UPDATE a task (toggle done)
app.put("/tasks/:id", async (req, res) => {
    const id = parseInt(req.params.id);       // which task? from the URL
    const { done } = req.body;                // new done value
    const task = await prisma.task.update({
      where: { id: id },                      // find this task
      data: { done: done },                   // change its done field
    });
    res.json(task);
  });
  
  // DELETE a task
  app.delete("/tasks/:id", async (req, res) => {
    const id = parseInt(req.params.id);
    await prisma.task.delete({ where: { id: id } });
    res.json({ message: "Deleted" });
  });

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});