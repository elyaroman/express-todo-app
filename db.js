
import { MongoClient } from "mongodb";

let client;
let database;

export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  const dbName = process.env.DB_NAME || "todo_app";

  if (!uri) {
    throw new Error("MONGODB_URI не указан в .env");
  }

  client = new MongoClient(uri);

  await client.connect();

  database = client.db(dbName);

  // Создаём коллекцию и необходимые индексы
  const tasks = database.collection("tasks");

  await tasks.createIndex(
    { id: 1 },
    { unique: true }
  );

  await tasks.createIndex({
    ownerLogin: 1,
    runId: 1
  });

  console.log("MongoDB успешно подключена!");
  console.log(`База данных: ${dbName}`);
  console.log("Коллекция tasks готова.");

  return database;
}

export function getDB() {
  if (!database) {
    throw new Error("База данных не подключена");
  }

  return database;
}
