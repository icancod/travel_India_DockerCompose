import express from "express";
import { MongoClient } from "mongodb";

const app = express();
app.use(express.json());

const PORT = Number(process.env.PORT) || 3001;
const MONGO_URL = process.env.MONGO_URL || "mongodb://localhost:27017";
const client = new MongoClient(MONGO_URL);

let db;

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "travel-india-backend",
    database: db ? "connected" : "connecting"
  });
});

app.get("/api", (_req, res) => {
  res.json({
    name: "Explore India API",
    endpoints: ["/api/health", "/api/visits"]
  });
});

app.post("/api/visits", async (_req, res) => {
  try {
    const result = await db.collection("visits").insertOne({
      visitedAt: new Date()
    });
    res.status(201).json({
      message: "Visit recorded",
      id: result.insertedId
    });
  } catch (error) {
    res.status(500).json({ error: "Could not record visit" });
  }
});

app.get("/api/visits", async (_req, res) => {
  try {
    const count = await db.collection("visits").countDocuments();
    res.json({ totalVisits: count });
  } catch (error) {
    res.status(500).json({ error: "Could not retrieve visits" });
  }
});

async function start() {
  await client.connect();
  db = client.db("travel_india");

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Travel India API listening on port ${PORT}`);
  });
}

start().catch((error) => {
  console.error("Failed to connect to MongoDB:", error);
  process.exit(1);
});
