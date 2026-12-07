import express from "express";
import { randomUUID } from "crypto";
import { getDB } from "../db.js";

const router = express.Router();

function isValidBody(body) {
  return body !== null &&
    typeof body === "object" &&
    !Array.isArray(body);
}

// Создание задачи
router.post("/", async (req, res) => {
  try {
    if (!isValidBody(req.body)) {
      return res.status(400).json({
        error: "Тело запроса должно быть JSON-объектом"
      });
    }

    const allowedFields = ["title", "runId"];
    const receivedFields = Object.keys(req.body);

    // Проверяем лишние поля
    if (receivedFields.some(field => !allowedFields.includes(field))) {
      return res.status(400).json({
        error: "Обнаружены лишние поля"
      });
    }

    const { title, runId } = req.body;

    // Проверяем название
    if (
      typeof title !== "string" ||
      title.trim().length < 1 ||
      title.trim().length > 200
    ) {
      return res.status(400).json({
        error: "Название должно содержать от 1 до 200 символов"
      });
    }

    // Проверяем runId
    if (
      typeof runId !== "string" ||
      !/^[A-Za-z0-9_-]{1,64}$/.test(runId)
    ) {
      return res.status(400).json({
        error: "Некорректный runId"
      });
    }

    const task = {
      id: randomUUID(),
      ownerLogin: process.env.MOODLE_LOGIN,
      title: title.trim(),
      done: false,
      runId,
      createdAt: new Date().toISOString()
    };

    await getDB().collection("tasks").insertOne({ ...task });

    return res.status(201).json(task);

  } catch (error) {
    console.error("Ошибка создания задачи:", error);
    return res.status(503).json({
      error: "Ошибка базы данных"
    });
  }
});

// Получение списка задач
router.get("/", async (req, res) => {
  try {
    const { runId } = req.query;

    if (
      typeof runId !== "string" ||
      !/^[A-Za-z0-9_-]{1,64}$/.test(runId)
    ) {
      return res.status(400).json({
        error: "Необходимо указать корректный runId"
      });
    }

    const tasks = await getDB()
      .collection("tasks")
      .find(
        {
          ownerLogin: process.env.MOODLE_LOGIN,
          runId
        },
        {
          projection: { _id: 0 }
        }
      )
      .toArray();

    return res.json(tasks);

  } catch (error) {
    console.error("Ошибка получения задач:", error);
    return res.status(503).json({
      error: "Ошибка базы данных"
    });
  }
});

// Получение одной задачи
router.get("/:id/", async (req, res) => {
  try {
    const { id } = req.params;

    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
      return res.status(400).json({
        error: "Некорректный UUID"
      });
    }

    const task = await getDB()
      .collection("tasks")
      .findOne(
        {
          id,
          ownerLogin: process.env.MOODLE_LOGIN
        },
        {
          projection: { _id: 0 }
        }
      );

    if (!task) {
      return res.status(404).json({
        error: "Задача не найдена"
      });
    }

    return res.json(task);

  } catch (error) {
    console.error("Ошибка получения задачи:", error);
    return res.status(503).json({
      error: "Ошибка базы данных"
    });
  }
});

// Изменение задачи
router.patch("/:id/", async (req, res) => {
  try {
    console.log("PATCH body:", req.body);
    console.log("PATCH content-type:", req.headers["content-type"]);
    const { id } = req.params;
    if (!isValidBody(req.body)) {
      return res.status(400).json({
        error: "Тело запроса должно быть JSON-объектом"
      });
    }

    const allowedFields = ["title", "done"];
    const receivedFields = Object.keys(req.body);

    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
      return res.status(400).json({
        error: "Некорректный UUID"
      });
    }

    console.log("receivedFields:", receivedFields);
    console.log("allowedFields:", allowedFields);
    console.log("req.body:", req.body);

    if (
      receivedFields.length === 0 ||
      receivedFields.some(field => !allowedFields.includes(field))
    ) {
      return res.status(400).json({
        error: "Укажите title и/или done без лишних полей"
      });
    }

    const updates = {};

    if ("title" in req.body) {
      if (
        typeof req.body.title !== "string" ||
        req.body.title.trim().length < 1 ||
        req.body.title.trim().length > 200
      ) {
        return res.status(400).json({
          error: "Название должно содержать от 1 до 200 символов"
        });
      }

      updates.title = req.body.title.trim();
    }

    if ("done" in req.body) {
      if (typeof req.body.done !== "boolean") {
        return res.status(400).json({
          error: "done должен иметь логическое значение"
        });
      }

      updates.done = req.body.done;
    }

    const result = await getDB()
      .collection("tasks")
      .updateOne(
        {
          id,
          ownerLogin: process.env.MOODLE_LOGIN
        },
        {
          $set: updates
        }
      );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        error: "Задача не найдена"
      });
    }

    const updatedTask = await getDB()
      .collection("tasks")
      .findOne(
        {
          id,
          ownerLogin: process.env.MOODLE_LOGIN
        },
        {
          projection: { _id: 0 }
        }
      );

    return res.json(updatedTask);

  } catch (error) {
    console.error("Ошибка изменения задачи:", error);
    return res.status(503).json({
      error: "Ошибка базы данных"
    });
  }
});

// Удаление задачи
router.delete("/:id/", async (req, res) => {
  try {
    const { id } = req.params;

    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
      return res.status(400).json({
        error: "Некорректный UUID"
      });
    }

    const result = await getDB()
      .collection("tasks")
      .deleteOne({
        id,
        ownerLogin: process.env.MOODLE_LOGIN
      });

    if (result.deletedCount === 0) {
      return res.status(404).json({
        error: "Задача не найдена"
      });
    }

    return res.status(204).end();

  } catch (error) {
    console.error("Ошибка удаления задачи:", error);
    return res.status(503).json({
      error: "Ошибка базы данных"
    });
  }
});

export default router;