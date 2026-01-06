import express from "express";
import axios from "axios";
import cors from "cors";
import { Vibrant } from "node-vibrant/node"; // Node-specific build

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static("public")); // Serve static files from 'public'

// EJS setup
app.set("view engine", "ejs");
app.set("views", "views");

// Home route
app.get("/", (req, res) => {
  res.render("index", { song: null, error: null, colors: [] });
});

// Search route (Deezer API + Vibrant color extraction)
app.post("/search", async (req, res) => {
  const query = req.body.song;

  if (!query) {
    return res.json({
      song: null,
      error: "Please enter a song name",
      colors: [],
    });
  }

  try {
    const response = await axios.get("https://api.deezer.com/search", {
      params: { q: query, limit: 1 },
    });

    const song = response.data.data[0] || null;
    let colors = [];

    if (song && song.album.cover_medium) {
      const palette = await Vibrant.from(song.album.cover_medium).getPalette();
      colors = Object.values(palette)
        .filter((swatch) => swatch)
        .map((swatch) => swatch.hex);
    }

    res.json({
      song,
      error: song ? null : "No results found",
      colors,
    });
  } catch (err) {
    console.error(err);
    res.json({
      song: null,
      error: "Something went wrong. Please try again.",
      colors: [],
    });
  }
});

// Picsum Photos route
app.post("/picsum", (req, res) => {
  const query = req.body.query || "music";
  const width = 1200; // bigger for background
  const height = 800;
  const imageUrl = `https://picsum.photos/seed/${encodeURIComponent(
    query
  )}/${width}/${height}`;

  res.json({ image: { urls: { full: imageUrl }, alt_description: query } });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
