import express from "express";
import cors from "cors";
import { exec } from "child_process";
import http from "http";
import { createBareServer } from "@tomphttp/bare-server-node";

const app = express();
app.use(cors());
app.use(express.json());
const PORT = process.env.PORT || 7860;
app.get("/", (req, res) => {
  return res.status(200).json({
    status: 200,
    text: "Welcome to YukiBackend, maintained by Etheriaa - Aurora Music Vietnam!",
  });
});
app.get("/api/playlist", (req, res) => {
  const playlistId = req.query.id;
  if (!playlistId) {
    return res.status(400).json({ error: "Missing playlist ID" });
  }

  if (!/^[a-zA-Z0-9_-]+$/.test(playlistId)) {
    return res.status(400).json({ error: "Invalid playlist ID format" });
  }

  const playlistUrl = `https://www.youtube.com/playlist?list=${playlistId}`;
  const command = `yt-dlp --dump-single-json --flat-playlist --no-warnings "${playlistUrl}"`;

  console.log(`Fetching: ${playlistId}`);

  exec(command, { maxBuffer: 1024 * 1024 * 10 }, (error, stdout, stderr) => {
    if (error) {
      console.error(`exec error: ${error.message}`);
      return res.status(500).json({ error: "Failed to fetch playlist" });
    }
    try {
      const data = JSON.parse(stdout);
      const tracks = data.entries
        ? data.entries.map((entry) => ({
            id: entry.id,
            title: entry.title,
            artist: entry.uploader || "YouTube",
            duration: entry.duration || 0,
            thumbnail: `https://i.ytimg.com/vi/${entry.id}/default.jpg`,
          }))
        : [];

      res.json({
        title: data.title,
        id: data.id,
        trackCount: tracks.length,
        tracks: tracks,
      });
    } catch (e) {
      console.error("JSON parse error", e);
      res.status(500).json({ error: "Failed to parse playlist data" });
    }
  });
});
app.get("/health", (req, res) => {
  res.send("OK");
});

const bareServer = createBareServer("/bare/");
const server = http.createServer();
server.on("request", (req, res) => {
  spoofIP(req);
  if (bareServer.shouldRoute(req)) {
    bareServer.routeRequest(req, res);
  } else {
    app(req, res);
  }
});
server.on("upgrade", (req, socket, head) => {
  spoofIP(req);
  if (bareServer.shouldRoute(req)) {
    bareServer.routeUpgrade(req, socket, head);
  } else {
    socket.end();
  }
});
server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`- API endpoints ready`);
  console.log(`- Bare Server proxy ready at /bare/`);
});
