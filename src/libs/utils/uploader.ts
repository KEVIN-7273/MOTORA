import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";
import multer from "multer";

function getTargetImageStorage(address: string) {
  return multer.diskStorage({
    destination: function (req, file, cb) {
      const dir = `./uploads/${address}`;
      fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: function (req, file, cb) {
      const extension = path.parse(file.originalname).ext;
      const random_name = randomUUID() + extension;
      cb(null, random_name);
    },
  });
}

const ALLOWED_IMAGES = [".jpg", ".jpeg", ".png", ".webp"];

const imageFilter: multer.Options["fileFilter"] = (req, file, cb) => {
  const extension = path.extname(file.originalname).toLowerCase();
  const isImage =
    file.mimetype.startsWith("image/") && ALLOWED_IMAGES.includes(extension);
  cb(null, isImage);
};

const makeUploader = (address: string) => {
  const storage = getTargetImageStorage(address);
  return multer({ storage: storage, fileFilter: imageFilter });
};

export const toUrlPath = (filePath: string) => filePath.replace(/\\/g, "/");

export default makeUploader;
