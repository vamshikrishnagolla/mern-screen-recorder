// 1️⃣ Import required modules
const express = require("express"); // web server
const multer = require("multer");   // handle file uploads
const cors = require("cors");       // allow frontend requests
const sqlite3 = require("sqlite3").verbose(); // SQLite database
const path = require("path");       // handle file paths
const fs = require("fs");           // work with files


const app = express();
app.use(cors());
app.use(express.json());

const UPLOADS_DIR = path.join(__dirname, "uploads");
if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR);
}

app.use("/uploads", express.static("uploads"));


const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, UPLOADS_DIR); // store in uploads folder
  },
  filename: function (req, file, cb) {
    const uniqueName = Date.now() + "-" + file.originalname; // unique filename
    cb(null, uniqueName);
  },
});

const upload = multer({ storage });


const db = new sqlite3.Database("./database.db"); // database file

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS recordings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT,
      filepath TEXT,
      filesize INTEGER,
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
});


app.post("/api/recordings", upload.single("video"), (req, res) => {
  if (!req.file) return res.status(400).json({ message: "No file uploaded" });

  const { filename, path: filepath, size: filesize } = req.file;

  db.run(
    `INSERT INTO recordings (filename, filepath, filesize) VALUES (?, ?, ?)`,
    [filename, filepath, filesize],
    function (err) {
      if (err) return res.status(500).json({ message: "DB error" });
      res.status(201).json({ message: "Recording uploaded successfully", id: this.lastID });
    }
  );
});


app.get("/api/recordings", (req, res) => {
  db.all("SELECT * FROM recordings ORDER BY createdAt DESC", (err, rows) => {
    if (err) return res.status(500).json({ message: "DB error" });
    res.json(rows); // send all recordings
  });
});


app.get("/api/recordings/:id", (req, res) => {
  const { id } = req.params;
  db.get("SELECT * FROM recordings WHERE id = ?", [id], (err, row) => {
    if (err || !row) return res.status(404).json({ message: "Not found" });
    res.sendFile(path.resolve(row.filepath));
  });
});


const PORT = 5000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));


fetchRecordings = async () => {
  try {
    const res = await fetch("http://localhost:5000/api/recordings");
    const data = await res.json();
    this.setState({ recordings: data });
  } catch (err) {
    console.error("Error fetching recordings:", err);
  }
};

componentDidMount() {
  this.fetchRecordings();
}
