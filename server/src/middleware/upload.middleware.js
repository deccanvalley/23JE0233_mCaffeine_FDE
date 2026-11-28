
import multer from "multer";
import AppError from "../utils/AppError.js";

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
    fields: 1
  },

  fileFilter(req, file, callback) {
    if (file.mimetype !== "application/pdf") {
      return callback(
        new AppError("Only PDF files are allowed", 400)
      );
    }

    callback(null, true);
  }
});

export default upload;
