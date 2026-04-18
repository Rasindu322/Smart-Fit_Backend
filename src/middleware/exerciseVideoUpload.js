const multer = require("multer");
const path = require("path");
const fs = require("fs");

const publicExercisesDir = path.join(__dirname, "../../../public/videos/exercises");

const slugify = (text) => {
  const str = String(text || "")
    .toLowerCase()
    .trim()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return str || "exercise";
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    try {
      fs.mkdirSync(publicExercisesDir, { recursive: true });
      cb(null, publicExercisesDir);
    } catch (e) {
      cb(e);
    }
  },
  filename: (req, file, cb) => {
    const name = req.body?.name || "exercise";
    const slug = slugify(name);
    cb(null, `${slug}.mp4`);
  },
});

const fileFilter = (req, file, cb) => {
  // Keep it strict: only accept mp4 for consistent naming.
  if (file.mimetype !== "video/mp4") {
    return cb(new Error("Only mp4 videos are allowed"), false);
  }
  return cb(null, true);
};

const uploadExerciseVideo = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 200 * 1024 * 1024, // 200MB
  },
});

module.exports = { uploadExerciseVideo, slugify };

