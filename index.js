import "dotenv/config";

import app from "./app.js";
import { connectDB } from "./db.js";

const PORT = process.env.PORT || 3000;

async function startServer() {
  try {
    await connectDB();

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Сервер запущен на порту ${PORT}`);
    });
  } catch (error) {
    console.error("Ошибка запуска приложения:", error.message);
    process.exit(1);
  }
}

startServer();
