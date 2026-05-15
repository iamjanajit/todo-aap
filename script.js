// --- DOM Elements ---
const taskForm = document.getElementById('task-form');
const titleInput = document.getElementById('task-title');
const descInput = document.getElementById('task-desc');
const prioritySelect = document.getElementById('task-priority');
const submitBtn = document.getElementById('submit-btn');
const taskList = document.getElementById('task-list');
const emptyState = document.getElementById('empty-state');
const searchInput = document.getElementById('search-input');
const filterTabs = document.querySelectorAll('.tab');
const clearCompletedBtn = document.getElementById('clear-completed');
const progressBar = document.getElementById('progress-bar');
const progressText = document.getElementById('progress-text');
const themeToggle = document.getElementById('theme-toggle');
const moonIcon = document.getElementById('moon-icon');
const sunIcon = document.getElementById('sun-icon');
const dateDisplay = document.getElementById('date-display');
const toastContainer = document.getElementById('toast-container');

// --- State ---
let tasks = JSON.parse(localStorage.getItem('minimalTasks')) || [];
let currentFilter = 'all';
let editingId = null;

// --- Initialize ---
function init() {
    setDateDisplay();
    initTheme();
    renderTasks();
}

// --- Display Current Date ---
function setDateDisplay() {
    const options = { weekday: 'long', month: 'short', day: 'numeric' };
    dateDisplay.textContent = new Date().toLocaleDateString('en-US', options);
}

// --- Theme Management ---
function initTheme() {
    const savedTheme = localStorage.getItem('minimalTheme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcons(savedTheme);

    themeToggle.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('minimalTheme', newTheme);
        updateThemeIcons(newTheme);
    });
}

function updateThemeIcons(theme) {
    if (theme === 'dark') {
        moonIcon.style.display = 'none';
        sunIcon.style.display = 'block';
    } else {
        moonIcon.style.display = 'block';
        sunIcon.style.display = 'none';
    }
}

// --- Core CRUD Logic ---
taskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = titleInput.value.trim();
    const desc = descInput.value.trim();
    const priority = prioritySelect.value;

    if (!title) return;

    if (editingId) {
        // Update existing task
        tasks = tasks.map(task => 
            task.id === editingId 
                ? { ...task, title, desc, priority: priority === 'none' ? 'optional' : priority }
                : task
        );
        showToast('Task updated successfully');
        editingId = null;
        submitBtn.textContent = 'Add Task';
    } else {
        // Create new task
        const newTask = {
            id: Date.now(),
            title,
            desc,
            priority: priority === 'none' ? 'optional' : priority,
            completed: false,
            createdAt: Date.now()
        };
        tasks.unshift(newTask);
        showToast('Task added successfully');
    }

    saveAndRender();
    taskForm.reset();
    prioritySelect.value = 'none';
});

function toggleTask(id) {
    tasks = tasks.map(task => {
        if (task.id === id) {
            const isCompleted = !task.completed;
            if (isCompleted) showToast('Task completed');
            return { ...task, completed: isCompleted };
        }
        return task;
    });
    saveAndRender();
}

function deleteTask(id) {
    const taskElement = document.querySelector(`[data-id='${id}']`);
    if (taskElement) {
        // Smooth removal animation
        taskElement.classList.add('fade-out');
        setTimeout(() => {
            tasks = tasks.filter(task => task.id !== id);
            saveAndRender();
            showToast('Task deleted');
        }, 300);
    }
}

function editTask(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    
    titleInput.value = task.title;
    descInput.value = task.desc;
    prioritySelect.value = task.priority;
    
    editingId = id;
    submitBtn.textContent = 'Update Task';
    titleInput.focus();
}

function clearCompleted() {
    const completedCount = tasks.filter(t => t.completed).length;
    if (completedCount === 0) return;

    tasks = tasks.filter(task => !task.completed);
    saveAndRender();
    showToast(`${completedCount} completed task(s) cleared`);
}
clearCompletedBtn.addEventListener('click', clearCompleted);

// --- Filtering & Searching ---
filterTabs.forEach(tab => {
    tab.addEventListener('click', (e) => {
        filterTabs.forEach(t => t.classList.remove('active'));
        e.target.classList.add('active');
        currentFilter = e.target.dataset.filter;
        renderTasks();
    });
});

searchInput.addEventListener('input', renderTasks);

// --- Rendering Logic ---
function renderTasks() {
    const query = searchInput.value.toLowerCase();
    
    // Filter
    let filteredTasks = tasks.filter(task => {
        if (currentFilter === 'active') return !task.completed;
        if (currentFilter === 'completed') return task.completed;
        return true;
    });

    // Search
    if (query) {
        filteredTasks = filteredTasks.filter(task => 
            task.title.toLowerCase().includes(query) || 
            task.desc.toLowerCase().includes(query)
        );
    }

    taskList.innerHTML = '';
    
    if (filteredTasks.length === 0) {
        emptyState.style.display = 'block';
        emptyState.querySelector('p').textContent = query ? 'No matching tasks found.' : 'Your list is clear.';
    } else {
        emptyState.style.display = 'none';
        filteredTasks.forEach(task => {
            const li = document.createElement('li');
            li.className = `task-item ${task.completed ? 'completed' : ''}`;
            li.dataset.id = task.id;

            li.innerHTML = `
                <div class="task-checkbox-container" onclick="toggleTask(${task.id})">
                    <div class="custom-checkbox"></div>
                </div>
                <div class="task-content">
                    <div class="task-title">
                        <span class="priority-indicator prio-${task.priority}"></span>
                        ${escapeHTML(task.title)}
                    </div>
                    ${task.desc ? `<div class="task-desc">${escapeHTML(task.desc)}</div>` : ''}
                </div>
                <div class="task-actions">
                    <button class="action-btn edit" onclick="editTask(${task.id})" aria-label="Edit">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                    </button>
                    <button class="action-btn delete" onclick="deleteTask(${task.id})" aria-label="Delete">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                    </button>
                </div>
            `;
            taskList.appendChild(li);
        });
    }

    updateProgress();
}

function updateProgress() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    
    progressText.textContent = `${completed}/${total}`;
    
    const percentage = total === 0 ? 0 : (completed / total) * 100;
    progressBar.style.width = `${percentage}%`;
}

// --- Utilities ---
function saveAndRender() {
    localStorage.setItem('minimalTasks', JSON.stringify(tasks));
    renderTasks();
}

function escapeHTML(str) {
    const div = document.createElement('div');
    div.innerText = str;
    return div.innerHTML;
}

function showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    
    toastContainer.appendChild(toast);
    
    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Boot up
init();