const cors = require("cors");
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const { PrismaClient } = require("@prisma/client");

const app = express();
app.use(cors());
const prisma = new PrismaClient(); // our connection to the database
app.use(express.json());

// Middleware: checks the token before letting a request through
function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization; // "Bearer eyJhbG..."
  if (!authHeader) {
    return res.status(401).json({ error: "No token provided" });
  }

  const token = authHeader.split(" ")[1]; // strip "Bearer "

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = payload.userId; // attach the user id for routes to use
    next(); // let the request continue
  } catch (e) {
    return res.status(401).json({ error: "Invalid token" });
  }
}

// Test route
app.get("/", (req, res) => {
  res.json({ message: "Server is alive!" });
});

// CREATE a task (protected)
app.post("/tasks", requireAuth, async (req, res) => {
  const { title, priority } = req.body;
  const today = new Date().toISOString().split("T")[0];

  const task = await prisma.task.create({
    data: {
      title: title,
      priority: priority || "must",
      date: today,
      ownerId: req.userId,   // stamp the logged-in user's id
    },
  });
  res.json(task);
});

// READ today's tasks (protected, only YOUR tasks)
app.get("/tasks", requireAuth, async (req, res) => {
  const today = new Date().toISOString().split("T")[0];
  const tasks = await prisma.task.findMany({
    where: { date: today, ownerId: req.userId },
  });
  res.json(tasks);
});

// UPDATE a task (protected)
app.put("/tasks/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const { done } = req.body;

  const task = await prisma.task.update({
    where: { id: id, ownerId: req.userId }, // only update if it's YOURS
    data: { done: done },
  });
  res.json(task);
});

// DELETE a task (protected)
app.delete("/tasks/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  await prisma.task.delete({
    where: { id: id, ownerId: req.userId },
  });
  res.json({ message: "Deleted" });
});

// GET today's summary (protected, YOUR tasks only)
app.get("/today", requireAuth, async (req, res) => {
  const today = new Date().toISOString().split("T")[0];

  const tasks = await prisma.task.findMany({
    where: { date: today, ownerId: req.userId },
  });

  const mustTasks = tasks.filter((t) => t.priority === "must");
  const bonusTasks = tasks.filter((t) => t.priority === "bonus");
  const mustDone = mustTasks.filter((t) => t.done).length;
  const bonusDone = bonusTasks.filter((t) => t.done).length;
  const dayComplete = mustTasks.length > 0 && mustDone === mustTasks.length;

  let points = mustDone * 10 + bonusDone * 5;
  if (dayComplete) points += 20;

  res.json({
    date: today,
    totalMust: mustTasks.length,
    mustDone: mustDone,
    dayComplete: dayComplete,
    points: points,
  });
});

// SIGNUP: create a new user
app.post("/signup", async (req, res) => {
  const { email, password } = req.body; 

  // scramble the password before storing (never store raw)
  const hashed = await bcrypt.hash(password, 10);

  try {
    const user = await prisma.user.create({
      data: { email: email, password: hashed },
    });
    res.json({ message: "Account created", userId: user.id });
  } catch (e) {
    res.status(400).json({ error: "Email already in use" });
  }
});

// LOGIN: check credentials, hand back a token
app.post("/login", async (req, res) => {
  const { email, password } = req.body;

  const user = await prisma.user.findUnique({ where: { email: email } });
  if (!user) {
    return res.status(401).json({ error: "Wrong email or password" });
  }

  // compare typed password against the stored hash
  const valid = await bcrypt.compare(password, user.password);
  if (!valid) {
    return res.status(401).json({ error: "Wrong email or password" });
  }

  // create a token that says "this is user X"
  const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });

  res.json({ token: token });
});


const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});