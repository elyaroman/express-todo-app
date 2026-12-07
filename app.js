import express from "express";
import { authenticateToken } from "./middleware/auth.js";
import tasksRouter from "./routes/tasks.js";

const app = express();

app.use(express.static("public"));

// Публичный маршрут
app.get("/login/", (req, res) => {
  res.type("text/plain").send(process.env.MOODLE_LOGIN);
});

// Сначала проверяем авторизацию
app.use("/api/", authenticateToken);

// Затем разбираем JSON
app.use(express.json());

// Информация об авторе
app.get("/api/author/", (req, res) => {
  res.json({
    login: process.env.MOODLE_LOGIN,
    fullName: process.env.MOODLE_FULL_NAME
  });
});

// Маршруты задач
app.use("/api/tasks/", tasksRouter);

// Неизвестный API-маршрут
app.use("/api/", (req, res) => {
  res.status(404).json({
    error: "Маршрут не найден"
  });
});

// Обработка ошибок JSON и других ошибок
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      error: "Некорректный JSON"
    });
  }

  if (req.path.startsWith("/api/")) {
    console.error("Ошибка API:", err);
    return res.status(500).json({
      error: "Внутренняя ошибка сервера"
    });
  }

  next(err);
});

export default app;