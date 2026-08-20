/**
 * TaskPulse TaskManager Class
 * Handles application state, filtering, searching, sorting, and metrics calculations
 */

class TaskManager {
    constructor() {
        this.tasks = StorageManager.loadTasks();
        this.activeFilterCategory = 'all';
        this.activeFilterPriority = 'all';
        this.activeSortBy = 'dueDate-asc';
        this.searchQuery = '';
    }

    /**
     * Persist current in-memory tasks state to web storage
     */
    persist() {
        StorageManager.saveTasks(this.tasks);
    }

    /**
     * Create a new task
     * @param {Object} taskData 
     * @returns {Object} Created task
     */
    addTask(taskData) {
        const newTask = {
            id: 'task-' + Date.now(),
            title: taskData.title.trim(),
            description: taskData.description ? taskData.description.trim() : '',
            category: taskData.category || 'Work',
            priority: taskData.priority || 'Medium',
            status: taskData.status || 'todo',
            dueDate: taskData.dueDate || new Date().toISOString().split('T')[0],
            createdAt: new Date().toISOString().split('T')[0],
            tags: taskData.tags ? taskData.tags.map(t => t.trim()).filter(Boolean) : [],
            subtasks: taskData.subtasks || []
        };
        this.tasks.unshift(newTask);
        this.persist();
        return newTask;
    }

    /**
     * Update existing task by ID
     * @param {string} id 
     * @param {Object} updatedFields 
     * @returns {Object|null} Updated task
     */
    updateTask(id, updatedFields) {
        const index = this.tasks.findIndex(t => t.id === id);
        if (index === -1) return null;

        this.tasks[index] = {
            ...this.tasks[index],
            ...updatedFields,
            title: updatedFields.title ? updatedFields.title.trim() : this.tasks[index].title,
            description: updatedFields.description !== undefined ? updatedFields.description.trim() : this.tasks[index].description,
            tags: updatedFields.tags ? updatedFields.tags.map(t => t.trim()).filter(Boolean) : this.tasks[index].tags
        };

        this.persist();
        return this.tasks[index];
    }

    /**
     * Delete task by ID
     * @param {string} id 
     * @returns {boolean} Success
     */
    deleteTask(id) {
        const initialCount = this.tasks.length;
        this.tasks = this.tasks.filter(t => t.id !== id);
        if (this.tasks.length !== initialCount) {
            this.persist();
            return true;
        }
        return false;
    }

    /**
     * Fast toggle of task status (e.g. from Kanban drag-and-drop or checkbox click)
     * @param {string} id 
     * @param {string} newStatus 'todo' | 'in-progress' | 'review' | 'completed'
     */
    updateStatus(id, newStatus) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            task.status = newStatus;
            this.persist();
        }
    }

    /**
     * Toggle a specific subtask completion status
     * @param {string} taskId 
     * @param {string} subtaskId 
     */
    toggleSubtask(taskId, subtaskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task && task.subtasks) {
            const subtask = task.subtasks.find(st => st.id === subtaskId);
            if (subtask) {
                subtask.completed = !subtask.completed;
                this.persist();
            }
        }
    }

    /**
     * Return filtered & sorted tasks
     * @returns {Array} Filtered task list
     */
    getFilteredTasks() {
        return this.tasks.filter(task => {
            // Category filter
            if (this.activeFilterCategory !== 'all' && task.category !== this.activeFilterCategory) {
                return false;
            }
            // Priority filter
            if (this.activeFilterPriority !== 'all' && task.priority !== this.activeFilterPriority) {
                return false;
            }
            // Search query filter
            if (this.searchQuery) {
                const query = this.searchQuery.toLowerCase();
                const titleMatch = task.title.toLowerCase().includes(query);
                const descMatch = task.description.toLowerCase().includes(query);
                const tagMatch = task.tags.some(tag => tag.toLowerCase().includes(query));
                const catMatch = task.category.toLowerCase().includes(query);

                if (!titleMatch && !descMatch && !tagMatch && !catMatch) {
                    return false;
                }
            }
            return true;
        }).sort((a, b) => {
            switch (this.activeSortBy) {
                case 'dueDate-asc':
                    return new Date(a.dueDate) - new Date(b.dueDate);
                case 'dueDate-desc':
                    return new Date(b.dueDate) - new Date(a.dueDate);
                case 'priority-desc': {
                    const weight = { 'Urgent': 4, 'High': 3, 'Medium': 2, 'Low': 1 };
                    return (weight[b.priority] || 0) - (weight[a.priority] || 0);
                }
                case 'created-desc':
                    return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
                case 'title-asc':
                    return a.title.localeCompare(b.title);
                default:
                    return 0;
            }
        });
    }

    /**
     * Compute summary dashboard statistics
     */
    getMetrics() {
        const todayStr = new Date().toISOString().split('T')[0];
        const total = this.tasks.length;
        const inProgress = this.tasks.filter(t => t.status === 'in-progress').length;
        const completed = this.tasks.filter(t => t.status === 'completed').length;
        
        // Urgent or Overdue count
        const urgent = this.tasks.filter(t => {
            if (t.status === 'completed') return false;
            return t.priority === 'Urgent' || (t.dueDate && t.dueDate < todayStr);
        }).length;

        // Subtasks total calculation
        let totalSubtasks = 0;
        let completedSubtasks = 0;
        this.tasks.forEach(t => {
            if (t.subtasks && t.subtasks.length > 0) {
                totalSubtasks += t.subtasks.length;
                completedSubtasks += t.subtasks.filter(s => s.completed).length;
            }
        });

        const completionPercentage = total > 0 ? Math.round((completed / total) * 100) : 0;

        return {
            total,
            inProgress,
            completed,
            urgent,
            completionPercentage,
            totalSubtasks,
            completedSubtasks
        };
    }

    /**
     * Category distribution for analytics chart
     */
    getCategoryCounts() {
        const counts = { Work: 0, Development: 0, Design: 0, Marketing: 0, Personal: 0 };
        this.tasks.forEach(t => {
            if (counts[t.category] !== undefined) {
                counts[t.category]++;
            } else {
                counts[t.category] = 1;
            }
        });
        return counts;
    }

    /**
     * Priority distribution for analytics chart
     */
    getPriorityCounts() {
        const counts = { Urgent: 0, High: 0, Medium: 0, Low: 0 };
        this.tasks.forEach(t => {
            if (counts[t.priority] !== undefined) {
                counts[t.priority]++;
            }
        });
        return counts;
    }
}
