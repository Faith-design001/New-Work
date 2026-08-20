/**
 * TaskPulse Storage Manager
 * Handles local Web Storage (localStorage) data operations & seed demo data
 */

const STORAGE_KEY = 'taskpulse_tasks_v1';

class StorageManager {
    /**
     * Fetch tasks array from localStorage. If empty, load default initial seed tasks.
     * @returns {Array} Array of task objects
     */
    static loadTasks() {
        try {
            const rawData = localStorage.getItem(STORAGE_KEY);
            if (!rawData) {
                return this.seedInitialTasks();
            }
            const parsed = JSON.parse(rawData);
            return Array.isArray(parsed) ? parsed : this.seedInitialTasks();
        } catch (error) {
            console.error('Error loading tasks from localStorage:', error);
            return this.seedInitialTasks();
        }
    }

    /**
     * Save tasks array to localStorage
     * @param {Array} tasks 
     */
    static saveTasks(tasks) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
        } catch (error) {
            console.error('Error saving tasks to localStorage:', error);
        }
    }

    /**
     * Seed realistic sample demo tasks into storage
     * @returns {Array} Default task list
     */
    static seedInitialTasks() {
        const today = new Date();

        const formatDate = (offsetDays) => {
            const d = new Date(today);
            d.setDate(d.getDate() + offsetDays);
            return d.toISOString().split('T')[0];
        };

        const initialTasks = [
            {
                id: 'task-101',
                title: 'Design Dark Theme UI Dashboard Wireframes',
                description: 'Create high-fidelity dark glassmorphic layout mocks for the primary user dashboard analytics view.',
                category: 'Design',
                priority: 'High',
                status: 'in-progress',
                dueDate: formatDate(2),
                createdAt: formatDate(-3),
                tags: ['UI/UX', 'Figma', 'Dashboard'],
                subtasks: [
                    { id: 'st-1', text: 'Color palette specs without CSS variables', completed: true },
                    { id: 'st-2', text: 'Sidebar navigation design', completed: true },
                    { id: 'st-3', text: 'Analytics donut & bar charts mockups', completed: false }
                ]
            },
            {
                id: 'task-102',
                title: 'Implement LocalStorage Data Manager',
                description: 'Set up resilient JSON serialization with auto-seed fallback for initial user onboarding.',
                category: 'Development',
                priority: 'Urgent',
                status: 'completed',
                dueDate: formatDate(-1),
                createdAt: formatDate(-5),
                tags: ['JS', 'WebStorage', 'Persistence'],
                subtasks: [
                    { id: 'st-4', text: 'Create StorageManager static methods', completed: true },
                    { id: 'st-5', text: 'Add import/export JSON backup function', completed: true }
                ]
            },
            {
                id: 'task-103',
                title: 'Q3 Marketing Strategy Campaign Pitch',
                description: 'Prepare executive slides for upcoming Q3 user growth campaign launch.',
                category: 'Marketing',
                priority: 'Medium',
                status: 'todo',
                dueDate: formatDate(5),
                createdAt: formatDate(-1),
                tags: ['Pitch', 'Growth', 'Strategy'],
                subtasks: [
                    { id: 'st-6', text: 'Competitor analysis graph', completed: false },
                    { id: 'st-7', text: 'Budget allocation breakdown', completed: false }
                ]
            },
            {
                id: 'task-104',
                title: 'Security Audit & Dependency Upgrades',
                description: 'Perform standard vulnerability scans and audit local dependencies.',
                category: 'Development',
                priority: 'Urgent',
                status: 'review',
                dueDate: formatDate(1),
                createdAt: formatDate(-2),
                tags: ['Security', 'Audit'],
                subtasks: [
                    { id: 'st-8', text: 'Scan npm packages for CVEs', completed: true },
                    { id: 'st-9', text: 'Review CORS policies', completed: false }
                ]
            },
            {
                id: 'task-105',
                title: 'Weekly Team 1-on-1 Prep & Goals',
                description: 'Review sprint deliverables and set key performance indicators for team members.',
                category: 'Work',
                priority: 'Low',
                status: 'todo',
                dueDate: formatDate(3),
                createdAt: formatDate(0),
                tags: ['Management', 'Agile'],
                subtasks: [
                    { id: 'st-10', text: 'Draft agenda notes', completed: false }
                ]
            },
            {
                id: 'task-106',
                title: 'Organize Workspace & Backup Archival',
                description: 'Clean up old project repositories and archive finished documentation.',
                category: 'Personal',
                priority: 'Low',
                status: 'completed',
                dueDate: formatDate(-4),
                createdAt: formatDate(-7),
                tags: ['CleanUp'],
                subtasks: [
                    { id: 'st-11', text: 'Backup local projects to cloud', completed: true }
                ]
            }
        ];

        this.saveTasks(initialTasks);
        return initialTasks;
    }

    /**
     * Download current task data as a JSON file
     * @param {Array} tasks 
     */
    static exportJSON(tasks) {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(tasks, null, 2));
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute("href", dataStr);
        downloadAnchor.setAttribute("download", `taskpulse_backup_${new Date().toISOString().slice(0, 10)}.json`);
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
    }
}
