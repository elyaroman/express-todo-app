const tokenInput = document.getElementById("token");
const runIdInput = document.getElementById("runId");
const taskForm = document.getElementById("taskForm");
const taskTitleInput = document.getElementById("taskTitle");
const taskList = document.getElementById("taskList");
const taskCount = document.getElementById("taskCount");
const message = document.getElementById("message");
const loadTasksButton = document.getElementById("loadTasksButton");

const taskFilter = document.getElementById("taskFilter");

let currentTasks = [];

// Получаем токен и runId
function getHeaders() {
  const token = tokenInput.value.trim();

  return {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${token}`
  };
}

// Показываем сообщение пользователю
function showMessage(text) {
  message.textContent = text;
}

// Выполняем запрос к API
async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      ...getHeaders(),
      ...options.headers
    }
  });

  if (response.status === 204) {
    return null;
  }

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Ошибка запроса");
  }

  return data;
}

// Создаём HTML-элемент задачи
function createTaskElement(task) {
  const item = document.createElement("li");
  item.className = task.done ? "task-item done" : "task-item";

  const title = document.createElement("span");
  title.className = "task-title";
  title.textContent = task.title;

  const actions = document.createElement("div");
  actions.className = "task-actions";

  const completeButton = document.createElement("button");
  completeButton.className = "complete-button";
  completeButton.textContent = task.done ? "Вернуть" : "Готово";

  completeButton.addEventListener("click", async () => {
    try {
      await apiRequest(`/api/tasks/${task.id}/`, {
        method: "PATCH",
        body: JSON.stringify({
          done: !task.done
        })
      });

      await loadTasks();
    } catch (error) {
      showMessage(error.message);
    }
  });

  const editButton = document.createElement("button");
  editButton.className = "edit-button";
  editButton.textContent = "Изменить";

  editButton.addEventListener("click", async () => {
    const newTitle = prompt("Введите новое название задачи:", task.title);

    if (newTitle === null) return;

    try {
      await apiRequest(`/api/tasks/${task.id}/`, {
        method: "PATCH",
        body: JSON.stringify({
          title: newTitle
        })
      });

      await loadTasks();
    } catch (error) {
      showMessage(error.message);
    }
  });

  const deleteButton = document.createElement("button");
  deleteButton.className = "delete-button";
  deleteButton.textContent = "Удалить";

  deleteButton.addEventListener("click", async () => {
    if (!confirm("Удалить эту задачу?")) return;

    try {
      await apiRequest(`/api/tasks/${task.id}/`, {
        method: "DELETE"
      });

      await loadTasks();
    } catch (error) {
      showMessage(error.message);
    }
  });

  actions.append(
    completeButton,
    editButton,
    deleteButton
  );

  item.append(title, actions);

  return item;
}

// Загружаем задачи из MongoDB через API

// Отображаем задачи с учётом выбранного фильтра
function renderTasks() {
  taskList.replaceChildren();

  const activeCount = currentTasks.filter(task => !task.done).length;
  const doneCount = currentTasks.filter(task => task.done).length;

  taskCount.textContent =
    `Всего: ${currentTasks.length} · Активных: ${activeCount} · Выполнено: ${doneCount}`;

  const filter = taskFilter.value;

  const filteredTasks = currentTasks.filter(task => {
    if (filter === "active") return !task.done;
    if (filter === "done") return task.done;
    return true;
  });

  filteredTasks.forEach(task => {
    taskList.append(createTaskElement(task));
  });

  if (filteredTasks.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty-message";
    empty.textContent = currentTasks.length === 0
      ? "Пока нет задач. Добавьте первую!"
      : "В этой категории пока нет задач.";

    taskList.append(empty);
  }
}

// Загружаем задачи из MongoDB через API
async function loadTasks() {
  const runId = runIdInput.value.trim();

  if (!runId) {
    showMessage("Укажите runId");
    return;
  }

  try {
    showMessage("Загружаем задачи...");

    currentTasks = await apiRequest(
      `/api/tasks/?runId=${encodeURIComponent(runId)}`
    );

    renderTasks();
    showMessage("");

  } catch (error) {
    showMessage(error.message);
  }
}

// Создаём новую задачу
taskForm.addEventListener("submit", async event => {
  event.preventDefault();

  const title = taskTitleInput.value.trim();
  const runId = runIdInput.value.trim();

  if (!title || !runId) {
    showMessage("Заполните название задачи и runId");
    return;
  }

  try {
    await apiRequest("/api/tasks/", {
      method: "POST",
      body: JSON.stringify({
        title,
        runId
      })
    });

    taskTitleInput.value = "";
    await loadTasks();

  } catch (error) {
    showMessage(error.message);
  }
});

// Кнопка загрузки списка
loadTasksButton.addEventListener("click", loadTasks);
taskFilter.addEventListener("change", renderTasks);