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
app.post("/tasks", async (req, res) => {
  const { title } = req.body;              // 1. read the title from the request
  const task = await prisma.task.create({  // 2. tell the database to store it
    data: { title: title },
  });
  res.json(task);                          // 3. send the created task back
});

// READ all tasks
app.get("/tasks", async (req, res) => {
  const tasks = await prisma.task.findMany(); // ask DB for all tasks
  res.json(tasks);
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