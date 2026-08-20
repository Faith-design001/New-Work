/**
 * TaskPulse Main Application Entry Point
 * Initializes state, binds global event handlers, and handles view routing.
 */

document.addEventListener('DOMContentLoaded', () => {
    // 1. Initialize Task Manager and UI Controller
    const taskManager = new TaskManager();
    const ui = new UIController(taskManager);

    // Initial render
    ui.renderHeaderDate();
    ui.renderAllViews();

    // 2. View Switcher Routing (Sidebar & Toolbar)
    const navItems = document.querySelectorAll('.nav-item');
    const viewButtons = {
        board: document.getElementById('btn-view-board'),
        list: document.getElementById('btn-view-list')
    };

    function switchView(targetView) {
        // Update sidebar nav state
        navItems.forEach(item => {
            if (item.dataset.view === targetView) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        });

        // Hide all views first
        ui.viewBoard.classList.add('hidden');
        ui.viewList.classList.add('hidden');
        ui.viewAnalytics.classList.add('hidden');

        // Update top title and show selected view
        switch (targetView) {
            case 'dashboard':
            case 'board':
                ui.pageTitle.textContent = targetView === 'dashboard' ? 'Dashboard Overview' : 'Kanban Board';
                ui.viewBoard.classList.remove('hidden');
                if (viewButtons.board) viewButtons.board.classList.add('active');
                if (viewButtons.list) viewButtons.list.classList.remove('active');
                break;
            case 'list':
                ui.pageTitle.textContent = 'Task List View';
                ui.viewList.classList.remove('hidden');
                if (viewButtons.list) viewButtons.list.classList.add('active');
                if (viewButtons.board) viewButtons.board.classList.remove('active');
                break;
            case 'analytics':
                ui.pageTitle.textContent = 'Productivity Analytics';
                ui.viewAnalytics.classList.remove('hidden');
                ui.renderAnalyticsCharts();
                break;
        }
    }

    // Sidebar navigation click
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            switchView(item.dataset.view);
        });
    });

    // Toolbar board/list quick toggle buttons
    if (viewButtons.board) {
        viewButtons.board.addEventListener('click', () => switchView('board'));
    }
    if (viewButtons.list) {
        viewButtons.list.addEventListener('click', () => switchView('list'));
    }

    // 3. Search & Filter Handlers
    const filterCatSelect = document.getElementById('filter-category');
    const filterPrioSelect = document.getElementById('filter-priority');
    const sortBySelect = document.getElementById('sort-by');

    filterCatSelect.addEventListener('change', (e) => {
        taskManager.activeFilterCategory = e.target.value;
        ui.renderAllViews();
    });

    filterPrioSelect.addEventListener('change', (e) => {
        taskManager.activeFilterPriority = e.target.value;
        ui.renderAllViews();
    });

    sortBySelect.addEventListener('change', (e) => {
        taskManager.activeSortBy = e.target.value;
        ui.renderAllViews();
    });

    // Global Search
    ui.globalSearchInput.addEventListener('input', (e) => {
        const query = e.target.value.trim();
        taskManager.searchQuery = query;

        if (query) {
            ui.searchClearBtn.classList.remove('hidden');
        } else {
            ui.searchClearBtn.classList.add('hidden');
        }

        ui.renderAllViews();
    });

    ui.searchClearBtn.addEventListener('click', () => {
        ui.globalSearchInput.value = '';
        taskManager.searchQuery = '';
        ui.searchClearBtn.classList.add('hidden');
        ui.renderAllViews();
    });

    // 4. Task Modal Trigger Buttons & Form Submission
    const btnOpenCreateModal = document.getElementById('btn-open-create-modal');
    const modalTaskClose = document.getElementById('modal-task-close');
    const modalTaskCancel = document.getElementById('modal-task-cancel');
    const btnAddSubtask = document.getElementById('btn-add-subtask');
    const newSubtaskInput = document.getElementById('new-subtask-text');

    btnOpenCreateModal.addEventListener('click', () => {
        ui.openCreateEditModal(null);
    });

    // Column add buttons (+)
    document.querySelectorAll('.col-add-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            ui.openCreateEditModal(null);
            const status = btn.dataset.status;
            if (status) {
                document.getElementById('task-status').value = status;
            }
        });
    });

    modalTaskClose.addEventListener('click', () => ui.closeTaskModal());
    modalTaskCancel.addEventListener('click', () => ui.closeTaskModal());

    // Add subtask step in modal builder
    btnAddSubtask.addEventListener('click', () => {
        const text = newSubtaskInput.value.trim();
        if (text) {
            ui.tempBuilderSubtasks.push({
                id: 'st-' + Date.now(),
                text: text,
                completed: false
            });
            newSubtaskInput.value = '';
            ui.renderBuilderSubtasks();
        }
    });

    // Subtask input Enter key
    newSubtaskInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            btnAddSubtask.click();
        }
    });

    // Submit Create/Edit Task Form
    ui.formTask.addEventListener('submit', (e) => {
        e.preventDefault();

        const taskId = document.getElementById('task-id').value;
        const title = document.getElementById('task-title').value;
        const description = document.getElementById('task-description').value;
        const category = document.getElementById('task-category').value;
        const priority = document.getElementById('task-priority').value;
        const status = document.getElementById('task-status').value;
        const dueDate = document.getElementById('task-duedate').value;
        const tagsRaw = document.getElementById('task-tags').value;
        const tags = tagsRaw ? tagsRaw.split(',') : [];

        if (taskId) {
            // Update existing
            taskManager.updateTask(taskId, {
                title,
                description,
                category,
                priority,
                status,
                dueDate,
                tags,
                subtasks: ui.tempBuilderSubtasks
            });
            ui.showToast('Task updated successfully!', 'success');
        } else {
            // Add new
            taskManager.addTask({
                title,
                description,
                category,
                priority,
                status,
                dueDate,
                tags,
                subtasks: ui.tempBuilderSubtasks
            });
            ui.showToast('New task created successfully!', 'success');
        }

        ui.closeTaskModal();
        ui.renderAllViews();
    });

    // 5. Detail View Modal Actions
    const modalDetailClose = document.getElementById('modal-detail-close');
    const btnDetailEdit = document.getElementById('btn-detail-edit');
    const btnDetailDelete = document.getElementById('btn-detail-delete');

    modalDetailClose.addEventListener('click', () => ui.closeDetailModal());

    btnDetailEdit.addEventListener('click', () => {
        const taskId = ui.activeDetailTaskId;
        ui.closeDetailModal();
        if (taskId) {
            ui.openCreateEditModal(taskId);
        }
    });

    btnDetailDelete.addEventListener('click', () => {
        const taskId = ui.activeDetailTaskId;
        if (taskId) {
            const task = taskManager.tasks.find(t => t.id === taskId);
            if (confirm(`Are you sure you want to delete "${task ? task.title : 'this task'}"?`)) {
                taskManager.deleteTask(taskId);
                ui.closeDetailModal();
                ui.renderAllViews();
                ui.showToast('Task deleted', 'warning');
            }
        }
    });

    // 6. Quick Action Sidebar Buttons (Demo Data, Export, Import)
    const btnSeedData = document.getElementById('btn-seed-data');
    const btnExportData = document.getElementById('btn-export-data');
    const btnImportData = document.getElementById('btn-import-data');
    const fileImportInput = document.getElementById('file-import-input');

    btnSeedData.addEventListener('click', () => {
        if (confirm('Load fresh demo sample tasks? This will overwrite your current list.')) {
            taskManager.tasks = StorageManager.seedInitialTasks();
            ui.renderAllViews();
            ui.showToast('Demo data reloaded!', 'info');
        }
    });

    btnExportData.addEventListener('click', () => {
        StorageManager.exportJSON(taskManager.tasks);
        ui.showToast('Backup JSON file downloaded!', 'success');
    });

    btnImportData.addEventListener('click', () => {
        fileImportInput.click();
    });

    fileImportInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const imported = JSON.parse(event.target.result);
                    if (Array.isArray(imported)) {
                        taskManager.tasks = imported;
                        taskManager.persist();
                        ui.renderAllViews();
                        ui.showToast('Tasks imported successfully!', 'success');
                    } else {
                        alert('Invalid JSON file structure');
                    }
                } catch (err) {
                    alert('Error parsing JSON backup file');
                }
            };
            reader.readAsText(file);
        }
    });

    // 7. Global Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
        // Ctrl/Cmd + N to open create modal
        if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
            e.preventDefault();
            ui.openCreateEditModal(null);
        }
        // Escape key to close open modals
        if (e.key === 'Escape') {
            ui.closeTaskModal();
            ui.closeDetailModal();
        }
    });
});
