"use strict";

const elements = {
  form: document.getElementById("task-form"),
  title: document.getElementById("task-title"),
  description: document.getElementById("task-description"),
  submit: document.getElementById("task-submit"),
  list: document.getElementById("task-list"),
  status: document.getElementById("status-message"),
  count: document.getElementById("task-count"),
  editDialog: document.getElementById("edit-dialog"),
  editForm: document.getElementById("edit-form"),
  editTitle: document.getElementById("edit-title"),
  editDescription: document.getElementById("edit-description")
};

let configuration;
let taskBeingEdited = null;
let requestInProgress = false;
let configurationReady = false;

function setStatus(message, kind = "") {
  elements.status.textContent = message;
  elements.status.className = `status-message${kind ? ` status-${kind}` : ""}`;
}

function setLoading(isLoading, message = "Loading your tasks…") {
  elements.submit.disabled = isLoading;
  if (isLoading) {
    elements.list.replaceChildren();
    const loading = document.createElement("li");
    loading.className = "list-placeholder";
    loading.textContent = message;
    elements.list.append(loading);
    setStatus(message);
  }
}

function apiUrl(query = "") {
  const baseUrl = configuration.supabaseUrl.replace(/\/+$/, "");
  const table = encodeURIComponent(configuration.tableName);
  return `${baseUrl}/rest/v1/${table}${query}`;
}

async function request(path, options = {}) {
  if (!configurationReady) {
    throw new Error("Configure your Supabase project URL and publishable key in config.json first.");
  }

  const key = configuration.supabasePublishableKey;
  const response = await fetch(apiUrl(path), {
    ...options,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
      ...options.headers
    }
  });

  if (!response.ok) {
    const details = await response.text();
    let message = `Request failed (${response.status})`;
    if (details) {
      try {
        const error = JSON.parse(details);
        message = error.message || error.details || message;
      } catch {
        message = details;
      }
    }
    throw new Error(message);
  }

  if (response.status === 204) {
    return null;
  }

  const body = await response.text();
  return body ? JSON.parse(body) : null;
}

function createButton(label, className, accessibleLabel) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = label;
  button.setAttribute("aria-label", accessibleLabel);
  return button;
}

function createTaskCard(task) {
  const item = document.createElement("li");
  item.className = `task-item${task.completed ? " is-completed" : ""}`;
  item.dataset.id = String(task.id);

  const main = document.createElement("div");
  main.className = "task-main";

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.className = "toggle-task";
  checkbox.checked = Boolean(task.completed);
  checkbox.setAttribute("aria-label", `${task.completed ? "Mark incomplete" : "Mark complete"}: ${task.title}`);

  const content = document.createElement("div");
  content.className = "task-content";
  const title = document.createElement("h3");
  title.className = "task-title";
  title.textContent = task.title;

  const description = document.createElement("p");
  description.className = "task-description";
  description.textContent = task.description || "";
  if (!task.description) {
    description.hidden = true;
  }

  const status = document.createElement("span");
  status.className = "task-status";
  status.textContent = task.completed ? "Completed" : "In progress";

  content.append(title, description, status);
  main.append(checkbox, content);

  const actions = document.createElement("div");
  actions.className = "task-actions";
  const edit = createButton("Edit", "edit-task", `Edit ${task.title}`);
  const remove = createButton("Delete", "delete-task", `Delete ${task.title}`);
  actions.append(edit, remove);
  item.append(main, actions);

  checkbox.addEventListener("change", () => updateTask(task.id, { completed: checkbox.checked }));
  edit.addEventListener("click", () => openEditor(task));
  remove.addEventListener("click", () => deleteTask(task.id, task.title));
  return item;
}

function renderTasks(tasks) {
  elements.list.replaceChildren();
  elements.count.textContent = String(tasks.length);

  if (tasks.length === 0) {
    const empty = document.createElement("li");
    empty.className = "list-placeholder empty-state";
    const title = document.createElement("strong");
    title.textContent = "Nothing on your list yet";
    const hint = document.createElement("span");
    hint.textContent = "Add a task to get your day moving.";
    empty.append(title, hint);
    elements.list.append(empty);
    return;
  }

  tasks.forEach((task) => elements.list.append(createTaskCard(task)));
}

async function loadTasks(showLoading = true) {
  if (showLoading) {
    requestInProgress = true;
    setLoading(true);
  }
  try {
    const tasks = await request("?select=*");
    if (!Array.isArray(tasks)) {
      throw new Error("The tasks response was not in the expected format.");
    }
    renderTasks(tasks);
    setStatus(tasks.length === 0 ? "Your task list is ready." : `${tasks.length} task${tasks.length === 1 ? "" : "s"} loaded.`, "success");
    return true;
  } catch (error) {
    elements.list.replaceChildren();
    setStatus(`Could not load tasks: ${error.message}`, "error");
    return false;
  } finally {
    if (showLoading) {
      requestInProgress = false;
      elements.submit.disabled = false;
    }
  }
}

async function refreshAfterMutation(successMessage) {
  setStatus(successMessage, "success");
  await loadTasks(false);
  if (!elements.status.classList.contains("status-error")) {
    setStatus(successMessage, "success");
  }
}

async function createTask(event) {
  event.preventDefault();
  if (requestInProgress) return;

  const title = elements.title.value.trim();
  const description = elements.description.value.trim();
  if (!title) {
    elements.title.setCustomValidity("Please enter a task title.");
    elements.title.reportValidity();
    elements.title.setCustomValidity("");
    return;
  }

  requestInProgress = true;
  elements.submit.disabled = true;
  setStatus("Creating your task…");
  try {
    await request("", {
      method: "POST",
      body: JSON.stringify({ title, description, completed: false })
    });
    elements.form.reset();
    await refreshAfterMutation("Task created successfully.");
  } catch (error) {
    setStatus(`Could not create task: ${error.message}`, "error");
  } finally {
    requestInProgress = false;
    elements.submit.disabled = false;
  }
}

function openEditor(task) {
  taskBeingEdited = task;
  elements.editTitle.value = task.title;
  elements.editDescription.value = task.description || "";
  elements.editDialog.showModal();
  elements.editTitle.focus();
}

async function saveTask(event) {
  event.preventDefault();
  if (!taskBeingEdited || requestInProgress) return;

  const title = elements.editTitle.value.trim();
  const description = elements.editDescription.value.trim();
  if (!title) {
    elements.editTitle.setCustomValidity("Please enter a task title.");
    elements.editTitle.reportValidity();
    elements.editTitle.setCustomValidity("");
    return;
  }

  const id = taskBeingEdited.id;
  requestInProgress = true;
  elements.editDialog.close();
  setStatus("Saving your changes…");
  try {
    await request(`?id=eq.${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({ title, description })
    });
    await refreshAfterMutation("Task updated successfully.");
  } catch (error) {
    setStatus(`Could not update task: ${error.message}`, "error");
  } finally {
    taskBeingEdited = null;
    requestInProgress = false;
  }
}

async function updateTask(id, changes) {
  if (requestInProgress) {
    await loadTasks(false);
    return;
  }
  requestInProgress = true;
  setStatus(changes.completed ? "Marking task complete…" : "Updating task…");
  try {
    await request(`?id=eq.${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(changes)
    });
    await refreshAfterMutation(changes.completed ? "Task marked as completed." : "Task marked as incomplete.");
  } catch (error) {
    const updateError = `Could not update task: ${error.message}`;
    const refreshed = await loadTasks(false);
    const refreshError = refreshed ? "" : ` List refresh also failed: ${elements.status.textContent}`;
    setStatus(`${updateError}${refreshError}`, "error");
  } finally {
    requestInProgress = false;
  }
}

async function deleteTask(id, title) {
  if (requestInProgress || !window.confirm(`Delete "${title}"? This cannot be undone.`)) return;
  requestInProgress = true;
  setStatus("Deleting task…");
  try {
    await request(`?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" });
    await refreshAfterMutation("Task deleted successfully.");
  } catch (error) {
    setStatus(`Could not delete task: ${error.message}`, "error");
  } finally {
    requestInProgress = false;
  }
}

async function start() {
  try {
    const response = await fetch("./config.json", { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`Could not load config.json (${response.status}).`);
    }
    configuration = await response.json();
    if (!configuration || typeof configuration !== "object") {
      throw new Error("config.json must contain a JSON object.");
    }
    const supabaseUrl = typeof configuration.supabaseUrl === "string" ? configuration.supabaseUrl.trim() : "";
    const publishableKey = typeof configuration.supabasePublishableKey === "string"
      ? configuration.supabasePublishableKey.trim()
      : "";
    const tableName = typeof configuration.tableName === "string" ? configuration.tableName.trim() : "";
    if (!supabaseUrl || supabaseUrl.includes("YOUR_") || !publishableKey || publishableKey.includes("YOUR_")) {
      throw new Error("Replace the Supabase URL and publishable-key placeholders in config.json with your project values.");
    }
    let parsedUrl;
    try {
      parsedUrl = new URL(supabaseUrl);
    } catch {
      throw new Error("Enter a valid Supabase project URL in config.json.");
    }
    if (
      parsedUrl.protocol !== "https:" ||
      !parsedUrl.hostname ||
      parsedUrl.pathname !== "/" ||
      parsedUrl.search ||
      parsedUrl.hash ||
      tableName !== "tasks"
    ) {
      throw new Error("Set a real HTTPS Supabase project URL, publishable key, and tableName \"tasks\" in config.json.");
    }
    configuration.supabaseUrl = parsedUrl.origin;
    configuration.supabasePublishableKey = publishableKey;
    configuration.tableName = tableName;
    configurationReady = true;
    await loadTasks();
  } catch (error) {
    configurationReady = false;
    elements.submit.disabled = true;
    setStatus(error.message, "error");
    const placeholder = document.createElement("li");
    placeholder.className = "list-placeholder";
    placeholder.textContent = "Connect a Supabase project to load and save tasks.";
    elements.list.replaceChildren(placeholder);
  }
}

elements.form.addEventListener("submit", createTask);
elements.editForm.addEventListener("submit", saveTask);
document.querySelector(".dialog-close").addEventListener("click", () => elements.editDialog.close());
document.querySelector(".dialog-cancel").addEventListener("click", () => elements.editDialog.close());
elements.editDialog.addEventListener("close", () => {
  taskBeingEdited = null;
});

start();
