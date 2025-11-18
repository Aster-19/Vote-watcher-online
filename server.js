// server.js
import express from "express";
import fetch from "node-fetch";

const app = express();
const PORT = process.env.PORT || 3001;

let voteHistory = [];
let clients = [];

app.use(express.static("."));

app.get("/events", (req, res) => {
  res.set({
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    "Connection": "keep-alive",
  });
  res.flushHeaders();

  res.write(`data: ${JSON.stringify({ type: "init", payload: voteHistory })}\n\n`);

  clients.push(res);

  req.on("close", () => {
    clients = clients.filter(c => c !== res);
  });
});

async function updateVotes() {
  try {
    const response = await fetch("https://data.collectiveaudience.co/questions/6915f36b9469010001e79e1d?request_method=get&nuid=be65a282-9394-42c1-bc8a-615529df635b&sdk_version=12.8.15"); // Remplace par l'URL de ton API
    const data = await response.json();

    const snapshot = {
      timestamp: new Date().toISOString(),
      votes: {}
    };

    data.choices.forEach(choice => {
      const name = choice.value.split("\n")[0].trim();
      snapshot.votes[name] = choice.statistics.opinions || 0;
    });

    voteHistory.push(snapshot);

    clients.forEach(client => {
      client.write(`data: ${JSON.stringify({ type: "update", payload: snapshot })}\n\n`);
    });
  } catch (err) {
    console.error("Erreur récupération votes :", err);
  }
}

setInterval(updateVotes, 30000);
app.listen(PORT, () => {
  console.log(`Serveur lancé sur le port ${PORT}`);
  updateVotes();
});
