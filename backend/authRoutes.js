import express from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import fs from "fs";

const router = express.Router();

// Basit dosya tabanlı kullanıcı sistemi (gerçek veritabanı yerine)
// İstersen bunu MongoDB'ye geçiririz
const USERS_FILE = "./users.json";

// Kullanıcı dosyası yoksa oluştur
if (!fs.existsSync(USERS_FILE)) {
  fs.writeFileSync(USERS_FILE, JSON.stringify([]));
}

function readUsers() {
  return JSON.parse(fs.readFileSync(USERS_FILE));
}

function writeUsers(users) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

// 🔹 Kayıt ol
router.post("/register", async (req, res) => {
  const { email, password } = req.body;

  const users = readUsers();

  if (users.find((u) => u.email === email)) {
    return res.status(400).json({ error: "Bu email zaten kayıtlı." });
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  users.push({ email, password: hashedPassword });

  writeUsers(users);

  res.json({ ok: true, message: "Kayıt başarılı!" });
});

// 🔹 Giriş yap
router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  const users = readUsers();
  const user = users.find((u) => u.email === email);

  if (!user) return res.status(400).json({ error: "Kullanıcı bulunamadı." });

  const correct = await bcrypt.compare(password, user.password);
  if (!correct)
    return res.status(400).json({ error: "Şifre hatalı." });

  const token = jwt.sign({ email }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });

  res.json({ ok: true, token });
});

export default router;
