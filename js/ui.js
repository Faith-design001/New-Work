/**
 * TaskPulse UI Controller & Renderer
 * Handles rendering views, drag-and-drop, SVG analytics charts, modals, and toasts.
 */

class UIController {
    constructor(taskManager) {
        this.tm = taskManager;
        this.tempBuilderSubtasks = []; // Holds temporary subtasks when creating/editing in modal
        this.activeDetailTaskId = null;
        this.initDOMReferences();
    }

    initDOMReferences() {
        // Main view containers
        this.viewBoard = document.getElementById('view-container-board');
        this.viewList = document.getElementById('view-container-list');
        this.viewAnalytics = document.getElementById('view-container-analytics');

        // Page Header
        this.pageTitle = document.getElementById('page-title');
        this.dateDisplay = document.getElementById('current-date-display');
        this.globalSearchInput = document.getElementById('global-search-input');
        this.searchClearBtn = document.getElementById('search-clear-btn');

        // Kanban Column lists
        this.colTodo = document.getElementById('list-todo');
        this.colInprogress = document.getElementById('list-inprogress');
        this.colReview = document.getElementById('list-review');
        this.colCompleted = document.getElementById('list-completed');

        // Badges
        this.countTodo = document.getElementById('count-todo');
        this.countInprogress = document.getElementById('count-inprogress');
        this.countReview = document.getElementById('count-review');
        this.countCompleted = document.getElementById('count-completed');

        // Table Body
        this.tableBody = document.getElementById('list-table-body');

        // Stat Elements
        this.statTotal = document.getElementById('stat-total');
        this.statInprogress = document.getElementById('stat-inprogress');
        this.statCompleted = document.getElementById('stat-completed');
        this.statUrgent = document.getElementById('stat-urgent');

        // Modals
        this.modalTask = document.getElementById('modal-task');
        this.formTask = document.getElementById('form-task');
        this.modalTaskTitle = document.getElementById('modal-task-title');
        this.builderSubtaskList = document.getElementById('builder-subtask-list');

        this.modalDetail = document.getElementById('modal-detail');

        // Toasts
        this.toastContainer = document.getElementById('toast-container');
    }

    /**
     * Render the active date in header
     */
    renderHeaderDate() {
        const now = new Date();
        const options = { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' };
        this.dateDisplay.textContent = now.toLocaleDateString('en-US', options);
    }

    /**
     * Update top metric stat cards
     */
    renderMetrics() {
        const m = this.tm.getMetrics();
        this.statTotal.textContent = m.total;
        this.statInprogress.textContent = m.inProgress;
        this.statCompleted.textContent = m.completed;
        this.statUrgent.textContent = m.urgent;
    }

    /**
     * Render entire view according to active filters & search
     */
    renderAllViews() {
        this.renderMetrics();
        const filteredTasks = this.tm.getFilteredTasks();

        // 1. Render Kanban Board
        this.renderBoardView(filteredTasks);

        // 2. Render List View
        this.renderListView(filteredTasks);

        // 3. Render SVG Charts if Analytics view active
        this.renderAnalyticsCharts();
    }

    /**
     * Render Kanban Board Columns
     * @param {Array} tasks 
     */
    renderBoardView(tasks) {
        // Clear all columns
        this.colTodo.innerHTML = '';
        this.colInprogress.innerHTML = '';
        this.colReview.innerHTML = '';
        this.colCompleted.innerHTML = '';

        const counts = { todo: 0, 'in-progress': 0, review: 0, completed: 0 };

        tasks.forEach(task => {
            const cardEl = this.createTaskCardElement(task);
            counts[task.status] = (counts[task.status] || 0) + 1;

            switch (task.status) {
                case 'todo':
                    this.colTodo.appendChild(cardEl);
                    break;
                case 'in-progress':
                    this.colInprogress.appendChild(cardEl);
                    break;
                case 'review':
                    this.colReview.appendChild(cardEl);
                    break;
                case 'completed':
                    this.colCompleted.appendChild(cardEl);
                    break;
            }
        });

        // Update column header counts
        this.countTodo.textContent = counts['todo'];
        this.countInprogress.textContent = counts['in-progress'];
        this.countReview.textContent = counts['review'];
        this.countCompleted.textContent = counts['completed'];

        // Render empty state illustrations if column is empty
        ['todo', 'in-progress', 'review', 'completed'].forEach(status => {
            const listEl = document.getElementById(`list-${status.replace('-', '')}`);
            if (listEl && listEl.children.length === 0) {
                listEl.innerHTML = `<div style="padding: 24px 12px; text-align: center; color: #64748b; font-size: 13px; font-style: italic;">No tasks in this column</div>`;
            }
        });

        this.setupDragAndDrop();
    }

    /**
     * Create DOM element for a single Kanban task card
     * @param {Object} task 
     * @returns {HTMLElement}
     */
    createTaskCardElement(task) {
        const card = document.createElement('div');
        card.className = 'task-card';
        card.draggable = true;
        card.dataset.id = task.id;

        // Calculate subtasks ratio
        let subtaskHTML = '';
        if (task.subtasks && task.subtasks.length > 0) {
            const doneCount = task.subtasks.filter(s => s.completed).length;
            const pct = Math.round((doneCount / task.subtasks.length) * 100);
            subtaskHTML = `
                <div class="card-subtask-progress">
                    <div class="subtask-text-info">
                        <span>Subtasks</span>
                        <span>${doneCount}/${task.subtasks.length} (${pct}%)</span>
                    </div>
                    <div class="progress-track">
                        <div class="progress-fill" style="width: ${pct}%;"></div>
                    </div>
                </div>
            `;
        }

        // Overdue check
        const todayStr = new Date().toISOString().split('T')[0];
        const isOverdue = task.status !== 'completed' && task.dueDate && task.dueDate < todayStr;
        const dueClass = isOverdue ? 'due-date-tag overdue' : 'due-date-tag';
        const dueIcon = isOverdue ? '⚠️ Overdue:' : '📅 Due:';

        card.innerHTML = `
            <div class="card-header-row">
                <span class="category-tag">${this.escapeHTML(task.category)}</span>
                <span class="priority-badge ${task.priority}">${task.priority}</span>
            </div>
            <h4 class="card-title">${this.escapeHTML(task.title)}</h4>
            ${task.description ? `<p class="card-desc">${this.escapeHTML(task.description)}</p>` : ''}
            ${subtaskHTML}
            <div class="card-footer-row">
                <div class="${dueClass}">
                    <span>${dueIcon} ${task.dueDate || 'No date'}</span>
                </div>
                <div class="card-actions-quick">
                    <button class="action-btn-sm btn-quick-view" title="View details" data-id="${task.id}">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                    </button>
                    <button class="action-btn-sm btn-quick-edit" title="Edit task" data-id="${task.id}">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                    </button>
                </div>
            </div>
        `;

        // Click event on card (open details modal)
        card.addEventListener('click', (e) => {
            if (e.target.closest('.action-btn-sm')) return; // Avoid double triggers on button clicks
            this.openDetailModal(task.id);
        });

        // Quick edit & quick view buttons
        card.querySelector('.btn-quick-view').addEventListener('click', (e) => {
            e.stopPropagation();
            this.openDetailModal(task.id);
        });

        card.querySelector('.btn-quick-edit').addEventListener('click', (e) => {
            e.stopPropagation();
            this.openCreateEditModal(task.id);
        });

        return card;
    }

    /**
     * Render List Table View
     * @param {Array} tasks 
     */
    renderListView(tasks) {
        this.tableBody.innerHTML = '';
        if (tasks.length === 0) {
            this.tableBody.innerHTML = `<tr><td colspan="8" style="text-align: center; padding: 32px; color: #64748b;">No matching tasks found</td></tr>`;
            return;
        }

        tasks.forEach(task => {
            const tr = document.createElement('tr');
            
            const isDone = task.status === 'completed';
            const subtaskCountStr = task.subtasks && task.subtasks.length > 0 
                ? `${task.subtasks.filter(s => s.completed).length}/${task.subtasks.length}` 
                : '-';

            tr.innerHTML = `
                <td>
                    <input type="checkbox" class="checkbox-custom btn-toggle-check" data-id="${task.id}" ${isDone ? 'checked' : ''}>
                </td>
                <td>
                    <span class="table-title ${isDone ? 'done-text' : ''}" style="${isDone ? 'text-decoration: line-through; color: #64748b;' : ''}">${this.escapeHTML(task.title)}</span>
                </td>
                <td><span class="category-tag">${this.escapeHTML(task.category)}</span></td>
                <td><span class="priority-badge ${task.priority}">${task.priority}</span></td>
                <td><span class="badge" style="background-color: #334155; text-transform: uppercase;">${task.status}</span></td>
                <td style="font-size: 13px; font-weight: 600;">${subtaskCountStr}</td>
                <td>${task.dueDate || '-'}</td>
                <td style="text-align: right;">
                    <button class="action-btn-sm btn-list-edit" data-id="${task.id}" title="Edit">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                    </button>
                    <button class="action-btn-sm btn-list-delete" data-id="${task.id}" title="Delete" style="color: #ef4444;">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                    </button>
                </td>
            `;

            // Row event listeners
            tr.querySelector('.btn-toggle-check').addEventListener('change', (e) => {
                const nextStatus = e.target.checked ? 'completed' : 'todo';
                this.tm.updateStatus(task.id, nextStatus);
                this.renderAllViews();
                this.showToast(e.target.checked ? 'Task marked complete!' : 'Task moved to To Do', 'success');
            });

            tr.querySelector('.btn-list-edit').addEventListener('click', () => {
                this.openCreateEditModal(task.id);
            });

            tr.querySelector('.btn-list-delete').addEventListener('click', () => {
                if (confirm(`Are you sure you want to delete "${task.title}"?`)) {
                    this.tm.deleteTask(task.id);
                    this.renderAllViews();
                    this.showToast('Task deleted successfully', 'warning');
                }
            });

            this.tableBody.appendChild(tr);
        });
    }

    /**
     * Drag and Drop functionality for Kanban board
     */
    setupDragAndDrop() {
        const cards = document.querySelectorAll('.task-card');
        const columns = document.querySelectorAll('.task-list');

        cards.forEach(card => {
            card.addEventListener('dragstart', (e) => {
                card.classList.add('dragging');
                e.dataTransfer.setData('text/plain', card.dataset.id);
            });

            card.addEventListener('dragend', () => {
                card.classList.remove('dragging');
                columns.forEach(col => col.classList.remove('drag-over'));
            });
        });

        columns.forEach(col => {
            col.addEventListener('dragover', (e) => {
                e.preventDefault();
                col.classList.add('drag-over');
            });

            col.addEventListener('dragleave', () => {
                col.classList.remove('drag-over');
            });

            col.addEventListener('drop', (e) => {
                e.preventDefault();
                col.classList.remove('drag-over');
                const taskId = e.dataTransfer.getData('text/plain');
                const targetStatus = col.dataset.status;
                
                if (taskId && targetStatus) {
                    this.tm.updateStatus(taskId, targetStatus);
                    this.renderAllViews();
                    this.showToast(`Task status updated to "${targetStatus.toUpperCase()}"`, 'info');
                }
            });
        });
    }

    /**
     * Generate dynamic SVG Donut & Bar Charts for Analytics View
     */
    renderAnalyticsCharts() {
        // 1. Donut Chart (Categories)
        const catContainer = document.getElementById('category-chart-container');
        const catLegend = document.getElementById('category-chart-legend');
        const catCounts = this.tm.getCategoryCounts();
        const colors = { Work: '#6366f1', Development: '#3b82f6', Design: '#ec4899', Marketing: '#f59e0b', Personal: '#10b981' };

        const totalCat = Object.values(catCounts).reduce((a, b) => a + b, 0);

        if (totalCat === 0) {
            catContainer.innerHTML = '<span style="color: #64748b;">No analytics data available</span>';
            catLegend.innerHTML = '';
        } else {
            let svgPaths = '';
            let cumulativePercent = 0;
            catLegend.innerHTML = '';

            Object.keys(catCounts).forEach(cat => {
                const count = catCounts[cat];
                if (count === 0) return;

                const percent = count / totalCat;
                const strokeDasharray = `${percent * 314.15} 314.15`;
                const strokeDashoffset = -cumulativePercent * 314.15;
                cumulativePercent += percent;

                svgPaths += `
                    <circle cx="60" cy="60" r="50" fill="transparent" 
                            stroke="${colors[cat] || '#818cf8'}" stroke-width="16" 
                            stroke-dasharray="${strokeDasharray}" stroke-dashoffset="${strokeDashoffset}"></circle>
                `;

                // Add legend item
                catLegend.innerHTML += `
                    <div class="legend-item">
                        <span class="legend-color" style="background-color: ${colors[cat]};"></span>
                        <span>${cat}: <strong>${count}</strong></span>
                    </div>
                `;
            });

            catContainer.innerHTML = `
                <svg width="120" height="120" viewBox="0 0 120 120" style="transform: rotate(-90deg);">
                    ${svgPaths}
                </svg>
            `;
        }

        // 2. Bar Chart (Priorities)
        const prioContainer = document.getElementById('priority-chart-container');
        const prioCounts = this.tm.getPriorityCounts();
        const prioColors = { Urgent: '#ef4444', High: '#f59e0b', Medium: '#3b82f6', Low: '#94a3b8' };
        const maxPrio = Math.max(...Object.values(prioCounts), 1);

        let barHTML = `<div style="display: flex; align-items: flex-end; justify-content: space-around; width: 100%; height: 180px; padding-top: 20px;">`;
        
        Object.keys(prioCounts).forEach(prio => {
            const count = prioCounts[prio];
            const heightPct = Math.round((count / maxPrio) * 100);
            barHTML += `
                <div style="display: flex; flex-direction: column; align-items: center; gap: 8px; flex: 1;">
                    <span style="font-size: 12px; font-weight: 700; color: #ffffff;">${count}</span>
                    <div style="width: 32px; height: 120px; background-color: #0f172a; border-radius: 8px; display: flex; align-items: flex-end; overflow: hidden;">
                        <div style="width: 100%; height: ${heightPct}%; background-color: ${prioColors[prio]}; border-radius: 8px; transition: height 0.4s ease;"></div>
                    </div>
                    <span style="font-size: 12px; color: #94a3b8; font-weight: 600;">${prio}</span>
                </div>
            `;
        });
        barHTML += `</div>`;
        prioContainer.innerHTML = barHTML;

        // 3. Health progress circle
        const m = this.tm.getMetrics();
        const healthRing = document.getElementById('health-progress-ring');
        const healthNum = document.getElementById('health-percentage-num');
        const statOntime = document.getElementById('stat-ontime-rate');
        const statSubtasks = document.getElementById('stat-subtasks-ratio');

        if (healthRing && healthNum) {
            const circumference = 2 * Math.PI * 58; // 364.42
            const strokeDash = circumference - (m.completionPercentage / 100) * circumference;
            healthRing.style.strokeDasharray = `${circumference} ${circumference}`;
            healthRing.style.strokeDashoffset = strokeDash;
            healthNum.textContent = `${m.completionPercentage}%`;

            statOntime.textContent = `${m.completionPercentage}%`;
            statSubtasks.textContent = `${m.completedSubtasks} / ${m.totalSubtasks}`;
        }
    }

    /**
     * Open Modal to Create or Edit task
     * @param {string|null} taskId 
     */
    openCreateEditModal(taskId = null) {
        this.formTask.reset();
        this.tempBuilderSubtasks = [];

        if (taskId) {
            const task = this.tm.tasks.find(t => t.id === taskId);
            if (task) {
                this.modalTaskTitle.textContent = 'Edit Task';
                document.getElementById('task-id').value = task.id;
                document.getElementById('task-title').value = task.title;
                document.getElementById('task-description').value = task.description || '';
                document.getElementById('task-category').value = task.category;
                document.getElementById('task-priority').value = task.priority;
                document.getElementById('task-status').value = task.status;
                document.getElementById('task-duedate').value = task.dueDate || '';
                document.getElementById('task-tags').value = task.tags ? task.tags.join(', ') : '';

                if (task.subtasks) {
                    this.tempBuilderSubtasks = [...task.subtasks];
                }
            }
        } else {
            this.modalTaskTitle.textContent = 'Create New Task';
            document.getElementById('task-id').value = '';
            // Set default due date to 3 days from today
            const defaultDate = new Date();
            defaultDate.setDate(defaultDate.getDate() + 3);
            document.getElementById('task-duedate').value = defaultDate.toISOString().split('T')[0];
        }

        this.renderBuilderSubtasks();
        this.modalTask.classList.add('active');
    }

    /**
     * Render subtasks inside modal builder
     */
    renderBuilderSubtasks() {
        this.builderSubtaskList.innerHTML = '';
        this.tempBuilderSubtasks.forEach((st, idx) => {
            const item = document.createElement('div');
            item.className = 'subtask-builder-item';
            item.innerHTML = `
                <span>${this.escapeHTML(st.text)}</span>
                <button type="button" style="background:transparent; border:none; color:#ef4444; cursor:pointer; font-size:16px;" data-idx="${idx}">&times;</button>
            `;
            item.querySelector('button').addEventListener('click', () => {
                this.tempBuilderSubtasks.splice(idx, 1);
                this.renderBuilderSubtasks();
            });
            this.builderSubtaskList.appendChild(item);
        });
    }

    closeTaskModal() {
        this.modalTask.classList.remove('active');
    }

    /**
     * Open Task Detail View Modal
     * @param {string} taskId 
     */
    openDetailModal(taskId) {
        const task = this.tm.tasks.find(t => t.id === taskId);
        if (!task) return;

        this.activeDetailTaskId = taskId;

        document.getElementById('detail-title').textContent = task.title;
        document.getElementById('detail-category').textContent = task.category;
        
        const prioEl = document.getElementById('detail-priority');
        prioEl.textContent = task.priority;
        prioEl.className = `badge priority-badge ${task.priority}`;

        document.getElementById('detail-status').textContent = task.status.toUpperCase();
        document.getElementById('detail-duedate').textContent = task.dueDate || 'None';
        document.getElementById('detail-created').textContent = task.createdAt || 'N/A';
        document.getElementById('detail-description').textContent = task.description || 'No detailed description provided.';

        // Render Tags
        const tagsContainer = document.getElementById('detail-tags-list');
        tagsContainer.innerHTML = '';
        if (task.tags && task.tags.length > 0) {
            task.tags.forEach(tag => {
                tagsContainer.innerHTML += `<span class="tag-pill">#${this.escapeHTML(tag)}</span>`;
            });
        }

        // Render Subtasks
        this.renderDetailSubtasks(task);

        this.modalDetail.classList.add('active');
    }

    renderDetailSubtasks(task) {
        const container = document.getElementById('detail-subtasks-container');
        const countSpan = document.getElementById('detail-subtask-count');
        const barFill = document.getElementById('detail-subtask-bar');

        container.innerHTML = '';

        if (!task.subtasks || task.subtasks.length === 0) {
            countSpan.textContent = '0/0';
            barFill.style.width = '0%';
            container.innerHTML = '<span style="color: #64748b; font-size: 13px;">No subtasks created for this task.</span>';
            return;
        }

        const doneCount = task.subtasks.filter(s => s.completed).length;
        const pct = Math.round((doneCount / task.subtasks.length) * 100);
        countSpan.textContent = `${doneCount}/${task.subtasks.length}`;
        barFill.style.width = `${pct}%`;

        task.subtasks.forEach(st => {
            const item = document.createElement('div');
            item.className = `interactive-subtask-item ${st.completed ? 'done' : ''}`;
            item.innerHTML = `
                <input type="checkbox" class="checkbox-custom" ${st.completed ? 'checked' : ''}>
                <span>${this.escapeHTML(st.text)}</span>
            `;

            item.addEventListener('click', () => {
                this.tm.toggleSubtask(task.id, st.id);
                const updatedTask = this.tm.tasks.find(t => t.id === task.id);
                this.renderDetailSubtasks(updatedTask);
                this.renderAllViews();
            });

            container.appendChild(item);
        });
    }

    closeDetailModal() {
        this.modalDetail.classList.remove('active');
        this.activeDetailTaskId = null;
    }

    /**
     * Show Toast Notification Popup
     * @param {string} message 
     * @param {string} type 'success' | 'info' | 'warning'
     */
    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <span>${this.escapeHTML(message)}</span>
        `;
        this.toastContainer.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateX(50px)';
            toast.style.transition = 'all 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    /**
     * Helper to escape HTML characters
     */
    escapeHTML(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }
}
