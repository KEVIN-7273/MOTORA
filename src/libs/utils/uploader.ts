import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";
import multer from "multer";

function getTargetImageStorage(address: string) {
  return multer.diskStorage({
    destination: function (req, file, cb) {
      const dir = `./uploads/${address}`;
      fs.mkdirSync(dir, { recursive: true }); // papka bo'lmasa yaratadi
      cb(null, dir);
    },
    filename: function (req, file, cb) {
      const extension = path.parse(file.originalname).ext;
      const random_name = randomUUID() + extension;
      cb(null, random_name);
    },
  });
}

const makeUploader = (address: string) => {
  const storage = getTargetImageStorage(address);
  return multer({ storage: storage });
};

export default makeUploader;
