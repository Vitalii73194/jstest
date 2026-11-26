let apiUrl = '';
let apiKey = '';
let editingTaskId = null;

const taskForm = document.getElementById('task-form');
const titleInput = document.getElementById('task-title');
const descriptionInput = document.getElementById('task-description');
const submitBtn = document.getElementById('task-submit');
const cancelEditBtn = document.getElementById('cancel-edit');
const taskList = document.getElementById('task-list');
const statusMessage = document.getElementById('status-message');

function showMessage(text, isError = false) {
  statusMessage.textContent = text;
  statusMessage.className = isError ? 'error' : 'success';
}

function getHeaders() {
  const headers = {
    apikey: apiKey,
    'Content-Type': 'application/json',
  };
  if (apiKey.startsWith('eyJ')) {
    headers['Authorization'] = 'Bearer ' + apiKey;
  }
  return headers;
}

async function startApp() {
  try {
    const res = await fetch('config.json');
    if (!res.ok) {
      throw new Error('Could not load config.json');
    }
    const config = await res.json();

    apiUrl = config.supabaseUrl + '/rest/v1/' + config.tableName;
    apiKey = config.supabasePublishableKey;

    await loadTasks();
  } catch (error) {
    showMessage('Error: ' + error.message, true);
  }
}

async function loadTasks() {
  try {
    const res = await fetch(apiUrl + '?select=*&order=id.asc', {
      method: 'GET',
      headers: getHeaders(),
    });

    if (!res.ok) {
      throw new Error('Failed to load tasks');
    }

    const tasks = await res.json();
    displayTasks(tasks);
  } catch (error) {
    showMessage('Error: ' + error.message, true);
  }
}

function displayTasks(tasks) {
  taskList.innerHTML = '';

  if (tasks.length === 0) {
    taskList.textContent = 'No tasks yet.';
    return;
  }

  tasks.forEach((task) => {
    const item = document.createElement('div');
    item.className = task.completed ? 'task-item completed' : 'task-item';
    item.dataset.id = task.id;

    const title = document.createElement('h3');
    title.className = 'task-title';
    title.textContent = task.title;

    const description = document.createElement('p');
    description.className = 'task-description';
    description.textContent = task.description || '';

    const status = document.createElement('span');
    status.className = 'task-status';
    status.textContent = task.completed ? 'Completed' : 'Incomplete';

    const actions = document.createElement('div');
    actions.className = 'task-actions';

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'toggle-task';
    toggleBtn.textContent = task.completed ? 'Mark Incomplete' : 'Mark Completed';
    toggleBtn.onclick = () => toggleTask(task.id, !task.completed);

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'edit-task';
    editBtn.textContent = 'Edit';
    editBtn.onclick = () => startEdit(task);

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'delete-task';
    deleteBtn.textContent = 'Delete';
    deleteBtn.onclick = () => deleteTask(task.id);

    actions.append(toggleBtn, editBtn, deleteBtn);
    item.append(title, description, status, actions);
    taskList.appendChild(item);
  });
}

function startEdit(task) {
  editingTaskId = task.id;
  titleInput.value = task.title;
  descriptionInput.value = task.description || '';
  submitBtn.textContent = 'Save Changes';
  cancelEditBtn.hidden = false;
}

function cancelEdit() {
  editingTaskId = null;
  taskForm.reset();
  submitBtn.textContent = 'Add Task';
  cancelEditBtn.hidden = true;
}

cancelEditBtn.onclick = cancelEdit;

taskForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const title = titleInput.value.trim();
  const description = descriptionInput.value.trim();

  if (!title) {
    showMessage('Title is required!', true);
    return;
  }

  try {
    if (editingTaskId === null) {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ title, description, completed: false }),
      });
      if (!res.ok) throw new Error('Failed to add task');
      showMessage('Task added!');
    } else {
      const res = await fetch(apiUrl + '?id=eq.' + editingTaskId, {
        method: 'PATCH',
        headers: getHeaders(),
        body: JSON.stringify({ title, description }),
      });
      if (!res.ok) throw new Error('Failed to update task');
      showMessage('Task updated!');
    }

    cancelEdit();
    await loadTasks();
  } catch (error) {
    showMessage('Error: ' + error.message, true);
  }
});

async function toggleTask(id, newStatus) {
  try {
    const res = await fetch(apiUrl + '?id=eq.' + id, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify({ completed: newStatus }),
    });
    if (!res.ok) throw new Error('Failed to change status');

    showMessage('Status updated!');
    await loadTasks();
  } catch (error) {
    showMessage('Error: ' + error.message, true);
  }
}

async function deleteTask(id) {
  try {
    const res = await fetch(apiUrl + '?id=eq.' + id, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error('Failed to delete task');

    if (editingTaskId === id) {
      cancelEdit();
    }
    showMessage('Task deleted!');
    await loadTasks();
  } catch (error) {
    showMessage('Error: ' + error.message, true);
  }
}

startApp();