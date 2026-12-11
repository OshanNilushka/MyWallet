// =============================================
// MyWallet v2.0 — Frontend Application Controller
// =============================================

// Global State
let currentUserProfile = null;
let allTransactions = [];
let filteredTransactions = [];
let budgetSummaries = [];
let savingsGoals = [];
let dashboardAnalytics = null;
let cashflowChart = null;
let categoryChart = null;
let searchDebounceTimer = null;
let toastTimer = null;
let pendingConfirmResolve = null;

const API = {
    AUTH: '/api/auth',
    TRANSACTIONS: '/api/transactions',
    BUDGETS: '/api/budgets',
    GOALS: '/api/goals',
    ANALYTICS: '/api/analytics'
};

// DOM Elements — Overview KPIs & Tables
const totalBalanceEl = document.getElementById('total-balance');
const totalIncomeEl = document.getElementById('total-income');
const totalExpenseEl = document.getElementById('total-expense');
const incomeCountEl = document.getElementById('income-count');
const expenseCountEl = document.getElementById('expense-count');
const savingsRateEl = document.getElementById('savings-rate-val');
const monthlyNetLabelEl = document.getElementById('monthly-net-label');
const monthlyNetTrendEl = document.getElementById('monthly-net-trend');
const insightsContainer = document.getElementById('insights-container');
const transactionsBody = document.getElementById('transactions-body');
const overviewTransactionsBody = document.getElementById('overview-transactions-body');

// DOM Elements — Transaction Modal & Form
const transactionForm = document.getElementById('transaction-form');
const transactionModal = document.getElementById('transaction-modal');
const modalTitle = document.getElementById('modal-title');
const modalCloseBtn = document.getElementById('modal-close-btn');
const formCancelBtn = document.getElementById('form-cancel-btn');
const addTransactionBtn = document.getElementById('add-transaction-btn');
const formSubmitText = document.getElementById('form-submit-text');

const formId = document.getElementById('form-id');
const formDescription = document.getElementById('form-description');
const formAmount = document.getElementById('form-amount');
const formDate = document.getElementById('form-date');
const formCategory = document.getElementById('form-category');
const formNotes = document.getElementById('form-notes');
const typeIncomeRadio = document.getElementById('type-income');
const typeExpenseRadio = document.getElementById('type-expense');

// DOM Elements — Filters & Export
const searchInput = document.getElementById('search-input');
const typeFilter = document.getElementById('type-filter');
const categoryFilter = document.getElementById('category-filter');
const filterStartDate = document.getElementById('filter-start-date');
const filterEndDate = document.getElementById('filter-end-date');
const clearDateFiltersBtn = document.getElementById('clear-date-filters-btn');
const exportCsvBtn = document.getElementById('export-csv-btn');

// DOM Elements — Subviews & Nav
const subviews = {
    overview: document.getElementById('subview-overview'),
    transactions: document.getElementById('subview-transactions'),
    budgets: document.getElementById('subview-budgets'),
    goals: document.getElementById('subview-goals'),
    profile: document.getElementById('subview-profile')
};

const navButtons = {
    home: document.getElementById('nav-home-btn'),
    dashboard: document.getElementById('nav-dashboard-btn'),
    transactions: document.getElementById('nav-transactions-btn'),
    budgets: document.getElementById('nav-budgets-btn'),
    goals: document.getElementById('nav-goals-btn'),
    profile: document.getElementById('nav-profile-btn')
};

// DOM Elements — Budgets
const budgetForm = document.getElementById('budget-form');
const budgetCategory = document.getElementById('budget-category');
const budgetLimit = document.getElementById('budget-limit');
const budgetMonthPicker = document.getElementById('budget-month-picker');
const budgetCardsContainer = document.getElementById('budget-cards-container');

// DOM Elements — Savings Goals
const goalForm = document.getElementById('goal-form');
const goalIdInput = document.getElementById('goal-id');
const goalNameInput = document.getElementById('goal-name');
const goalTargetInput = document.getElementById('goal-target');
const goalCurrentInput = document.getElementById('goal-current');
const goalDateInput = document.getElementById('goal-date');
const goalColorInput = document.getElementById('goal-color');
const goalNotesInput = document.getElementById('goal-notes');
const goalFormTitle = document.getElementById('goal-form-title');
const goalSubmitText = document.getElementById('goal-submit-text');
const goalCancelEditBtn = document.getElementById('goal-cancel-edit-btn');
const goalsCardsContainer = document.getElementById('goals-cards-container');

// DOM Elements — Contribute Modal
const contributeModal = document.getElementById('contribute-modal');
const contributeForm = document.getElementById('contribute-form');
const contributeGoalId = document.getElementById('contribute-goal-id');
const contributeAction = document.getElementById('contribute-action');
const contributeAmount = document.getElementById('contribute-amount');
const contributeRecordTx = document.getElementById('contribute-record-tx');
const contributeModalTitle = document.getElementById('contribute-modal-title');
const contributeGoalSubtitle = document.getElementById('contribute-goal-subtitle');

// DOM Elements — Confirm Modal
const confirmModal = document.getElementById('confirm-modal');
const confirmModalTitle = document.getElementById('confirm-modal-title');
const confirmModalMessage = document.getElementById('confirm-modal-message');
const confirmOkBtn = document.getElementById('confirm-ok-btn');

// DOM Elements — Profile & Security
const profileForm = document.getElementById('profile-form');
const passwordForm = document.getElementById('password-form');

// =============================================
// INITIALIZATION
// =============================================
document.addEventListener('DOMContentLoaded', () => {
    lucide.createIcons();

    const today = getTodayIso();
    formDate.value = today;
    if (budgetMonthPicker) {
        budgetMonthPicker.value = today.slice(0, 7);
    }

    // Show landing page initially; clicking Launch checks session automatically
    showLandingPage();

    // Transaction Modal listeners
    addTransactionBtn.addEventListener('click', () => openModal(false));
    modalCloseBtn.addEventListener('click', closeModal);
    formCancelBtn.addEventListener('click', closeModal);
    transactionModal.addEventListener('click', e => {
        if (e.target === transactionModal) closeModal();
    });
    transactionForm.addEventListener('submit', handleFormSubmit);
    typeIncomeRadio.addEventListener('change', updateFormCategoryOptions);
    typeExpenseRadio.addEventListener('change', updateFormCategoryOptions);

    // Search & Filters (server-side queries with debounce on text search)
    searchInput.addEventListener('input', () => {
        clearTimeout(searchDebounceTimer);
        searchDebounceTimer = setTimeout(fetchFilteredTransactions, 260);
    });
    typeFilter.addEventListener('change', fetchFilteredTransactions);
    categoryFilter.addEventListener('change', fetchFilteredTransactions);
    filterStartDate.addEventListener('change', fetchFilteredTransactions);
    filterEndDate.addEventListener('change', fetchFilteredTransactions);
    clearDateFiltersBtn.addEventListener('click', clearDateFilters);
    exportCsvBtn.addEventListener('click', exportToCSV);

    // Navigation listeners
    document.querySelectorAll('.launch-dashboard-btn').forEach(btn => {
        btn.addEventListener('click', showDashboardView);
    });
    navButtons.home.addEventListener('click', showLandingPage);
    navButtons.dashboard.addEventListener('click', showDashboardView);
    navButtons.transactions.addEventListener('click', showTransactionsView);
    navButtons.budgets.addEventListener('click', showBudgetsView);
    navButtons.goals.addEventListener('click', showGoalsView);
    navButtons.profile.addEventListener('click', showProfileView);
    document.getElementById('sidebar-brand-btn').addEventListener('click', showLandingPage);
    document.getElementById('mobile-brand-btn').addEventListener('click', showLandingPage);
    document.getElementById('overview-view-all-btn').addEventListener('click', showTransactionsView);

    // Budget listeners
    budgetForm.addEventListener('submit', handleBudgetSubmit);
    if (budgetMonthPicker) {
        budgetMonthPicker.addEventListener('change', fetchBudgetSummaries);
    }

    // Savings Goals listeners
    goalForm.addEventListener('submit', handleGoalSubmit);
    goalCancelEditBtn.addEventListener('click', resetGoalForm);

    // Contribute modal listeners
    document.getElementById('contribute-close-btn').addEventListener('click', closeContributeModal);
    document.getElementById('contribute-cancel-btn').addEventListener('click', closeContributeModal);
    contributeModal.addEventListener('click', e => {
        if (e.target === contributeModal) closeContributeModal();
    });
    contributeForm.addEventListener('submit', handleContributeSubmit);

    // Confirm modal listeners
    document.getElementById('confirm-close-btn').addEventListener('click', () => resolveConfirm(false));
    document.getElementById('confirm-cancel-btn').addEventListener('click', () => resolveConfirm(false));
    confirmModal.addEventListener('click', e => {
        if (e.target === confirmModal) resolveConfirm(false);
    });
    confirmOkBtn.addEventListener('click', () => resolveConfirm(true));

    // Profile & Password listeners
    profileForm.addEventListener('submit', handleProfileUpdate);
    passwordForm.addEventListener('submit', handlePasswordChange);
    document.getElementById('new-password')?.addEventListener('input', () => {
        updatePasswordStrength(
            document.getElementById('new-password').value,
            'new-password-strength-bar',
            'new-password-strength-label'
        );
    });

    // Auth listeners
    document.getElementById('login-form').addEventListener('submit', handleLogin);
    document.getElementById('register-form').addEventListener('submit', handleRegister);
    document.getElementById('go-to-register-btn').addEventListener('click', showRegisterView);
    document.getElementById('go-to-login-btn').addEventListener('click', showLoginView);
    document.getElementById('nav-logout-btn').addEventListener('click', handleLogout);

    // Landing page direct Sign In / Register buttons
    document.getElementById('landing-login-btn')?.addEventListener('click', showLoginView);
    document.getElementById('landing-register-btn')?.addEventListener('click', showRegisterView);

    // Split-screen Auth tab switchers & Back to Home buttons
    document.querySelectorAll('[data-switch-register]').forEach(btn => btn.addEventListener('click', showRegisterView));
    document.querySelectorAll('[data-switch-login]').forEach(btn => btn.addEventListener('click', showLoginView));
    document.querySelectorAll('[data-go-home]').forEach(btn => btn.addEventListener('click', showLandingPage));

    // Show / Hide Password toggles
    document.querySelectorAll('[data-toggle-password]').forEach(btn => {
        btn.addEventListener('click', () => {
            const targetId = btn.getAttribute('data-toggle-password');
            const input = document.getElementById(targetId);
            if (!input) return;
            const showing = input.type === 'text';
            input.type = showing ? 'password' : 'text';
            btn.innerHTML = `<i data-lucide="${showing ? 'eye' : 'eye-off'}"></i>`;
            lucide.createIcons();
        });
    });

    // Keyboard Escape closes open modals
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
            if (confirmModal.classList.contains('open')) resolveConfirm(false);
            if (contributeModal.classList.contains('open')) closeContributeModal();
            if (transactionModal.classList.contains('open')) closeModal();
        }
    });

    attachValidationListeners();
});

// =============================================
// API HELPERS & MODALS
// =============================================
async function parseApiError(response, fallback = 'Request failed. Please try again.') {
    try {
        const contentType = response.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
            const data = await response.json();
            return data.message || data.error || fallback;
        }
        const text = await response.text();
        return text || fallback;
    } catch {
        return fallback;
    }
}

async function apiFetch(url, options = {}) {
    const response = await fetch(url, {
        credentials: 'same-origin',
        ...options
    });
    if (response.status === 401 && !url.includes('/api/auth/login')) {
        handleSessionExpired();
        throw new Error('SESSION_EXPIRED');
    }
    return response;
}

function handleSessionExpired() {
    currentUserProfile = null;
    localStorage.removeItem('mywallet_user');
    localStorage.removeItem('mywallet_email');
    showToast('Your session expired. Please log in again.', 'error');
    showLoginView();
}

function confirmAction(title, message, okLabel = 'Delete') {
    confirmModalTitle.textContent = title;
    confirmModalMessage.textContent = message;
    confirmOkBtn.textContent = okLabel;
    confirmModal.classList.add('open');
    lucide.createIcons();
    return new Promise(resolve => {
        pendingConfirmResolve = resolve;
    });
}

function resolveConfirm(result) {
    confirmModal.classList.remove('open');
    if (pendingConfirmResolve) {
        const fn = pendingConfirmResolve;
        pendingConfirmResolve = null;
        fn(result);
    }
}

function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toast-message');
    const toastIcon = document.getElementById('toast-icon');

    toastMessage.textContent = message;
    toast.className = 'toast';
    if (type === 'error') {
        toast.classList.add('badge-expense');
        toastIcon.setAttribute('data-lucide', 'alert-circle');
    } else {
        toast.classList.add('badge-income');
        toastIcon.setAttribute('data-lucide', 'check-circle');
    }
    lucide.createIcons();
    toast.classList.remove('hidden');

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toast.classList.add('hidden');
    }, 3200);
}

// =============================================
// FORM VALIDATION
// =============================================
function setFieldError(inputId, errorId, message) {
    const input = document.getElementById(inputId);
    const errEl = document.getElementById(errorId);
    if (!input || !errEl) return;
    errEl.textContent = message;
    errEl.classList.add('visible');
    input.classList.add('input-error');
    input.classList.remove('input-valid');
}

function clearFieldError(inputId, errorId) {
    const input = document.getElementById(inputId);
    const errEl = document.getElementById(errorId);
    if (!input || !errEl) return;
    errEl.textContent = '';
    errEl.classList.remove('visible');
    input.classList.remove('input-error');
}

function setFieldValid(inputId) {
    const input = document.getElementById(inputId);
    if (!input) return;
    input.classList.remove('input-error');
    input.classList.add('input-valid');
}

function getPasswordStrength(password) {
    let score = 0;
    if (password.length >= 6) score++;
    if (password.length >= 10) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    return score;
}

function updatePasswordStrength(password, barId = 'password-strength-bar', labelId = 'password-strength-label') {
    const bar = document.getElementById(barId);
    const label = document.getElementById(labelId);
    if (!bar || !label) return;

    const score = getPasswordStrength(password);
    bar.className = 'password-strength-bar';

    if (password.length === 0) {
        bar.style.width = '0';
        label.textContent = '';
    } else if (score <= 1) {
        bar.classList.add('strength-weak');
        label.textContent = 'Weak';
        label.style.color = '#ef4444';
    } else if (score === 2) {
        bar.classList.add('strength-fair');
        label.textContent = 'Fair';
        label.style.color = '#f59e0b';
    } else if (score === 3) {
        bar.classList.add('strength-good');
        label.textContent = 'Good';
        label.style.color = '#3b82f6';
    } else {
        bar.classList.add('strength-strong');
        label.textContent = 'Strong';
        label.style.color = '#22c55e';
    }
}

function validateLogin() {
    let valid = true;
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;

    if (!username) {
        setFieldError('login-username', 'err-login-username', 'Username or email is required.');
        valid = false;
    } else {
        clearFieldError('login-username', 'err-login-username');
        setFieldValid('login-username');
    }

    if (!password) {
        setFieldError('login-password', 'err-login-password', 'Password is required.');
        valid = false;
    } else {
        clearFieldError('login-password', 'err-login-password');
        setFieldValid('login-password');
    }
    return valid;
}

function validateRegister() {
    let valid = true;
    const fullName = document.getElementById('register-fullname')?.value.trim() || '';
    const username = document.getElementById('register-username').value.trim();
    const email = document.getElementById('register-email').value.trim();
    const password = document.getElementById('register-password').value;
    const confirm = document.getElementById('register-confirm').value;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (document.getElementById('register-fullname')) {
        if (!fullName || fullName.length < 2) {
            setFieldError('register-fullname', 'err-register-fullname', 'Please enter your full name.');
            valid = false;
        } else {
            clearFieldError('register-fullname', 'err-register-fullname');
            setFieldValid('register-fullname');
        }
    }

    if (!username || username.length < 3) {
        setFieldError('register-username', 'err-register-username', 'Username must be at least 3 characters.');
        valid = false;
    } else if (!/^[A-Za-z0-9_.-]+$/.test(username)) {
        setFieldError('register-username', 'err-register-username', 'Use letters, numbers, ., _, or - only.');
        valid = false;
    } else {
        clearFieldError('register-username', 'err-register-username');
        setFieldValid('register-username');
    }

    if (!email || !emailRegex.test(email)) {
        setFieldError('register-email', 'err-register-email', 'Please enter a valid email address.');
        valid = false;
    } else {
        clearFieldError('register-email', 'err-register-email');
        setFieldValid('register-email');
    }

    if (!password || password.length < 6) {
        setFieldError('register-password', 'err-register-password', 'Password must be at least 6 characters.');
        valid = false;
    } else {
        clearFieldError('register-password', 'err-register-password');
        setFieldValid('register-password');
    }

    if (!confirm || confirm !== password) {
        setFieldError('register-confirm', 'err-register-confirm', confirm ? 'Passwords do not match.' : 'Please confirm your password.');
        valid = false;
    } else {
        clearFieldError('register-confirm', 'err-register-confirm');
        setFieldValid('register-confirm');
    }
    return valid;
}

function validateTransactionForm() {
    let valid = true;
    const description = formDescription.value.trim();
    const amount = parseFloat(formAmount.value);
    const date = formDate.value;
    const category = formCategory.value;

    if (!description) {
        setFieldError('form-description', 'err-form-description', 'Description is required.');
        valid = false;
    } else if (description.length > 120) {
        setFieldError('form-description', 'err-form-description', 'Max 120 characters allowed.');
        valid = false;
    } else {
        clearFieldError('form-description', 'err-form-description');
        setFieldValid('form-description');
    }

    if (!formAmount.value || isNaN(amount) || amount <= 0) {
        setFieldError('form-amount', 'err-form-amount', 'Enter a valid amount greater than 0.');
        valid = false;
    } else {
        clearFieldError('form-amount', 'err-form-amount');
        setFieldValid('form-amount');
    }

    if (!date) {
        setFieldError('form-date', 'err-form-date', 'Date is required.');
        valid = false;
    } else {
        clearFieldError('form-date', 'err-form-date');
        setFieldValid('form-date');
    }

    if (!category) {
        setFieldError('form-category', 'err-form-category', 'Please select a category.');
        valid = false;
    } else {
        clearFieldError('form-category', 'err-form-category');
        setFieldValid('form-category');
    }
    return valid;
}

function validateBudgetForm() {
    let valid = true;
    const category = budgetCategory.value;
    const limit = parseFloat(budgetLimit.value);

    if (!category) {
        setFieldError('budget-category', 'err-budget-category', 'Please select a category.');
        valid = false;
    } else {
        clearFieldError('budget-category', 'err-budget-category');
        setFieldValid('budget-category');
    }

    if (!budgetLimit.value || isNaN(limit) || limit <= 0) {
        setFieldError('budget-limit', 'err-budget-limit', 'Enter a valid limit greater than 0.');
        valid = false;
    } else {
        clearFieldError('budget-limit', 'err-budget-limit');
        setFieldValid('budget-limit');
    }
    return valid;
}

function validateGoalForm() {
    let valid = true;
    const name = goalNameInput.value.trim();
    const target = parseFloat(goalTargetInput.value);
    const current = goalCurrentInput.value === '' ? 0 : parseFloat(goalCurrentInput.value);

    if (!name) {
        setFieldError('goal-name', 'err-goal-name', 'Goal name is required.');
        valid = false;
    } else {
        clearFieldError('goal-name', 'err-goal-name');
        setFieldValid('goal-name');
    }

    if (!goalTargetInput.value || isNaN(target) || target <= 0) {
        setFieldError('goal-target', 'err-goal-target', 'Enter a target greater than 0.');
        valid = false;
    } else {
        clearFieldError('goal-target', 'err-goal-target');
        setFieldValid('goal-target');
    }

    if (isNaN(current) || current < 0) {
        setFieldError('goal-current', 'err-goal-current', 'Cannot be negative.');
        valid = false;
    } else {
        clearFieldError('goal-current', 'err-goal-current');
        setFieldValid('goal-current');
    }
    return valid;
}

function updatePasswordChecklist(password) {
    const toggle = (id, met) => {
        const el = document.getElementById(id);
        if (el) el.classList.toggle('met', met);
    };
    toggle('pw-req-len', password.length >= 6);
    toggle('pw-req-upper', /[A-Z]/.test(password));
    toggle('pw-req-num', /[0-9]/.test(password));
    toggle('pw-req-sym', /[^A-Za-z0-9]/.test(password));
}

function attachValidationListeners() {
    document.getElementById('register-password')?.addEventListener('input', () => {
        const val = document.getElementById('register-password').value;
        updatePasswordStrength(val);
        updatePasswordChecklist(val);
    });
}

// =============================================
// DASHBOARD OVERVIEW & ANALYTICS
// =============================================
async function loadOverviewData() {
    try {
        const [analyticsRes, txRes] = await Promise.all([
            apiFetch(`${API.ANALYTICS}/summary`),
            apiFetch(API.TRANSACTIONS)
        ]);

        if (!analyticsRes.ok) throw new Error(await parseApiError(analyticsRes));
        if (!txRes.ok) throw new Error(await parseApiError(txRes));

        dashboardAnalytics = await analyticsRes.json();
        allTransactions = await txRes.json();

        renderAnalyticsKpis(dashboardAnalytics);
        renderInsights(dashboardAnalytics.insights || []);
        renderChartsFromAnalytics(dashboardAnalytics);
        renderOverviewTransactions(allTransactions);
    } catch (error) {
        if (error.message === 'SESSION_EXPIRED') return;
        console.error('Error loading dashboard overview:', error);
        showToast(error.message || 'Could not load dashboard analytics.', 'error');
    }
}

function renderAnalyticsKpis(data) {
    if (!data) return;

    const balance = Number(data.totalBalance || 0);
    const income = Number(data.totalIncome || 0);
    const expense = Number(data.totalExpense || 0);
    const savingsRate = Number(data.savingsRate || 0);
    const monthNet = Number(data.currentMonthNet || 0);

    totalBalanceEl.textContent = formatCurrency(balance);
    totalIncomeEl.textContent = formatCurrency(income);
    totalExpenseEl.textContent = formatCurrency(expense);
    incomeCountEl.textContent = `${data.incomeCount} source${data.incomeCount !== 1 ? 's' : ''}`;

    let expenseSub = `${data.expenseCount} item${data.expenseCount !== 1 ? 's' : ''}`;
    if (data.expenseChangePercent !== null && data.expenseChangePercent !== undefined) {
        const sign = data.expenseChangePercent > 0 ? '+' : '';
        expenseSub += ` (${sign}${data.expenseChangePercent}% MoM)`;
    }
    expenseCountEl.textContent = expenseSub;

    // Balance state
    const balanceTrend = document.getElementById('balance-trend');
    if (balance >= 0) {
        totalBalanceEl.style.color = 'var(--text-primary)';
        balanceTrend.className = 'card-trend text-neutral';
        balanceTrend.innerHTML = '<i data-lucide="scale"></i> Active Cashflow';
    } else {
        totalBalanceEl.style.color = 'var(--danger)';
        balanceTrend.className = 'card-trend text-danger';
        balanceTrend.innerHTML = '<i data-lucide="alert-triangle"></i> Overdrawn!';
    }

    // Savings Rate KPI
    if (savingsRateEl) {
        savingsRateEl.textContent = `${savingsRate.toFixed(1)}%`;
        savingsRateEl.style.color = savingsRate >= 20 ? 'var(--success)' : savingsRate < 0 ? 'var(--danger)' : 'var(--text-primary)';
    }
    if (monthlyNetLabelEl && monthlyNetTrendEl) {
        const netPrefix = monthNet >= 0 ? '+' : '';
        monthlyNetLabelEl.textContent = `Month Net: ${netPrefix}${formatCurrency(monthNet)}`;
        monthlyNetTrendEl.className = `card-trend ${monthNet >= 0 ? 'text-success' : 'text-danger'}`;
    }

    lucide.createIcons();
}

function renderInsights(insights) {
    if (!insightsContainer) return;
    insightsContainer.innerHTML = '';

    if (!insights || insights.length === 0) return;

    const iconMap = {
        success: 'trending-up',
        warning: 'alert-triangle',
        danger: 'shield-alert',
        info: 'sparkles'
    };

    insights.forEach(item => {
        const severity = item.severity || 'info';
        const card = document.createElement('div');
        card.className = `insight-card insight-${severity}`;
        card.innerHTML = `
            <div class="insight-icon">
                <i data-lucide="${iconMap[severity] || 'info'}"></i>
            </div>
            <div class="insight-body">
                <h4>${escapeHTML(item.title)}</h4>
                <p>${escapeHTML(item.message)}</p>
            </div>
        `;
        insightsContainer.appendChild(card);
    });

    lucide.createIcons();
}

function renderChartsFromAnalytics(data) {
    if (!data) return;
    const currency = getCurrencySymbol();

    // 1. Expense Categories Doughnut
    const breakdown = data.expenseByCategory || [];
    const categoryLabels = breakdown.map(c => c.category);
    const categoryValues = breakdown.map(c => Number(c.amount));
    const catColors = {
        'Food': '#f59e0b',
        'Transport': '#3b82f6',
        'Rent': '#ec4899',
        'Utilities': '#14b8a6',
        'Entertainment': '#a855f7',
        'Shopping': '#fb923c',
        'Other': '#94a3b8'
    };
    const categoryColors = categoryLabels.map(lbl => catColors[lbl] || '#6366f1');

    if (categoryChart) {
        categoryChart.destroy();
        categoryChart = null;
    }

    const categoryCanvas = document.getElementById('categoryChart');
    const categoryCtx = categoryCanvas.getContext('2d');
    if (categoryValues.length === 0) {
        categoryCtx.clearRect(0, 0, categoryCanvas.width, categoryCanvas.height);
        categoryCtx.font = '14px Inter';
        categoryCtx.fillStyle = '#94a3b8';
        categoryCtx.textAlign = 'center';
        categoryCtx.fillText('No expenses to analyze', categoryCanvas.width / 2, categoryCanvas.height / 2);
    } else {
        categoryChart = new Chart(categoryCtx, {
            type: 'doughnut',
            data: {
                labels: categoryLabels,
                datasets: [{
                    data: categoryValues,
                    backgroundColor: categoryColors,
                    borderWidth: 2,
                    borderColor: '#151521'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'right',
                        labels: { color: '#94a3b8', font: { family: 'Inter', size: 11 }, padding: 14 }
                    },
                    tooltip: {
                        callbacks: {
                            label: ctx => {
                                const item = breakdown[ctx.dataIndex];
                                return ` ${currency} ${Number(ctx.raw).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (${item.percentage}%)`;
                            }
                        }
                    }
                },
                cutout: '68%'
            }
        });
    }

    // 2. 6-Month Cashflow Trend
    const trend = data.monthlyTrend || [];
    const labels = trend.map(p => p.label);
    const incomeSeries = trend.map(p => Number(p.income));
    const expenseSeries = trend.map(p => Number(p.expense));

    if (cashflowChart) {
        cashflowChart.destroy();
        cashflowChart = null;
    }

    const cashflowCtx = document.getElementById('cashflowChart').getContext('2d');
    cashflowChart = new Chart(cashflowCtx, {
        type: 'line',
        data: {
            labels: labels.length > 0 ? labels : ['No Data'],
            datasets: [
                {
                    label: 'Income',
                    data: incomeSeries.length > 0 ? incomeSeries : [0],
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.08)',
                    fill: true,
                    tension: 0.35,
                    borderWidth: 3,
                    pointRadius: 4,
                    pointHoverRadius: 6
                },
                {
                    label: 'Expense',
                    data: expenseSeries.length > 0 ? expenseSeries : [0],
                    borderColor: '#f43f5e',
                    backgroundColor: 'rgba(244, 63, 94, 0.08)',
                    fill: true,
                    tension: 0.35,
                    borderWidth: 3,
                    pointRadius: 4,
                    pointHoverRadius: 6
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top',
                    labels: { color: '#94a3b8', font: { family: 'Inter', size: 12 } }
                },
                tooltip: {
                    callbacks: {
                        label: ctx => ` ${ctx.dataset.label}: ${currency} ${Number(ctx.raw).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                    }
                }
            },
            scales: {
                x: {
                    grid: { color: 'rgba(255, 255, 255, 0.03)' },
                    ticks: { color: '#94a3b8', font: { family: 'Inter' } }
                },
                y: {
                    grid: { color: 'rgba(255, 255, 255, 0.03)' },
                    ticks: {
                        color: '#94a3b8',
                        font: { family: 'Inter' },
                        callback: value => `${currency} ${value.toLocaleString()}`
                    }
                }
            }
        }
    });
}

// =============================================
// TRANSACTIONS (SERVER-SIDE FILTERING & CSV)
// =============================================
function buildTransactionFilterParams() {
    const params = new URLSearchParams();
    const searchVal = searchInput.value.trim();
    const typeVal = typeFilter.value;
    const catVal = categoryFilter.value;
    const startVal = filterStartDate.value;
    const endVal = filterEndDate.value;

    if (searchVal) params.set('search', searchVal);
    if (typeVal && typeVal !== 'ALL') params.set('type', typeVal);
    if (catVal && catVal !== 'ALL') params.set('category', catVal);
    if (startVal) params.set('startDate', startVal);
    if (endVal) params.set('endDate', endVal);
    return params;
}

async function fetchFilteredTransactions() {
    try {
        const params = buildTransactionFilterParams();
        const query = params.toString() ? `?${params.toString()}` : '';
        const response = await apiFetch(`${API.TRANSACTIONS}${query}`);
        if (!response.ok) throw new Error(await parseApiError(response, 'Failed to load transactions.'));

        filteredTransactions = await response.json();
        if (!params.toString()) {
            allTransactions = filteredTransactions;
        }
        renderTransactions(filteredTransactions);
    } catch (error) {
        if (error.message === 'SESSION_EXPIRED') return;
        console.error('Error fetching transactions:', error);
        showToast(error.message || 'Error loading transactions.', 'error');
    }
}

function clearDateFilters() {
    filterStartDate.value = '';
    filterEndDate.value = '';
    fetchFilteredTransactions();
}

async function exportToCSV() {
    try {
        const params = buildTransactionFilterParams();
        const query = params.toString() ? `?${params.toString()}` : '';
        const response = await apiFetch(`${API.TRANSACTIONS}/export${query}`);
        if (!response.ok) throw new Error(await parseApiError(response, 'Failed to export CSV.'));

        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        const user = currentUserProfile?.username || 'user';
        link.href = url;
        link.download = `MyWallet_${user}_Transactions_${getTodayIso()}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        showToast('Transactions exported to CSV!');
    } catch (error) {
        if (error.message === 'SESSION_EXPIRED') return;
        showToast(error.message || 'Could not export CSV.', 'error');
    }
}

function createTransactionRow(t) {
    const row = document.createElement('tr');
    const dateFormatted = formatDate(t.date);
    const typeBadge = t.type === 'INCOME'
        ? `<span class="badge badge-income"><i data-lucide="arrow-up-right"></i>Income</span>`
        : `<span class="badge badge-expense"><i data-lucide="arrow-down-left"></i>Expense</span>`;
    const amountClass = t.type === 'INCOME' ? 'text-success' : 'text-danger';
    const amountPrefix = t.type === 'INCOME' ? '+' : '-';
    const catClass = (t.category || 'other').toLowerCase().replace(/\s+/g, '-');
    const notesHtml = t.notes ? `<span class="tx-notes-sub" title="${escapeHTML(t.notes)}">${escapeHTML(t.notes)}</span>` : '';

    row.innerHTML = `
        <td>${dateFormatted}</td>
        <td>
            <div style="font-weight: 500;">${escapeHTML(t.description)}</div>
            ${notesHtml}
        </td>
        <td>
            <div class="category-icon-tag">
                <span class="category-dot ${catClass}"></span>
                <span>${escapeHTML(t.category)}</span>
            </div>
        </td>
        <td>${typeBadge}</td>
        <td class="${amountClass} font-semibold" style="font-family: var(--font-heading);">${amountPrefix} ${formatCurrency(t.amount)}</td>
        <td class="text-right">
            <div class="actions-cell">
                <button class="btn-icon text-primary-edit" onclick="editTransaction(${t.id})" title="Edit">
                    <i data-lucide="pencil"></i>
                </button>
                <button class="btn-icon text-danger" onclick="deleteTransaction(${t.id})" title="Delete">
                    <i data-lucide="trash-2"></i>
                </button>
            </div>
        </td>
    `;
    return row;
}

function renderTransactions(list) {
    transactionsBody.innerHTML = '';
    if (!list || list.length === 0) {
        transactionsBody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-muted" style="padding: 40px 0;">
                    <i data-lucide="inbox" style="width: 48px; height: 48px; margin-bottom: 10px; opacity: 0.5;"></i>
                    <p>No transactions match your current filters.</p>
                </td>
            </tr>
        `;
        lucide.createIcons();
        return;
    }
    list.forEach(t => transactionsBody.appendChild(createTransactionRow(t)));
    lucide.createIcons();
}

function renderOverviewTransactions(list) {
    if (!overviewTransactionsBody) return;
    overviewTransactionsBody.innerHTML = '';
    const latest5 = (list || []).slice(0, 5);
    if (latest5.length === 0) {
        overviewTransactionsBody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-muted" style="padding: 30px 0;">
                    <i data-lucide="inbox" style="width: 40px; height: 40px; margin-bottom: 8px; opacity: 0.5;"></i>
                    <p>No recent activity yet. Click "Add Transaction" to begin.</p>
                </td>
            </tr>
        `;
        lucide.createIcons();
        return;
    }
    latest5.forEach(t => overviewTransactionsBody.appendChild(createTransactionRow(t)));
    lucide.createIcons();
}

// Transaction Modal
function openModal(isEdit = false, transactionData = null) {
    transactionForm.reset();
    formId.value = '';
    formDate.value = getTodayIso();
    if (formNotes) formNotes.value = '';

    if (isEdit && transactionData) {
        modalTitle.textContent = 'Edit Transaction';
        formSubmitText.textContent = 'Update Transaction';
        formId.value = transactionData.id;
        formDescription.value = transactionData.description;
        formAmount.value = transactionData.amount;
        formDate.value = transactionData.date;
        if (formNotes) formNotes.value = transactionData.notes || '';

        if (transactionData.type === 'INCOME') {
            typeIncomeRadio.checked = true;
        } else {
            typeExpenseRadio.checked = true;
        }
        updateFormCategoryOptions();
        formCategory.value = transactionData.category;
    } else {
        modalTitle.textContent = 'Add Transaction';
        formSubmitText.textContent = 'Save Transaction';
        typeExpenseRadio.checked = true;
        updateFormCategoryOptions();
    }

    transactionModal.classList.add('open');
}

function closeModal() {
    transactionModal.classList.remove('open');
}

function updateFormCategoryOptions() {
    const isIncome = typeIncomeRadio.checked;
    const incomeGroup = document.getElementById('income-opts');
    const expenseGroup = document.getElementById('expense-opts');

    if (isIncome) {
        incomeGroup.disabled = false;
        expenseGroup.disabled = true;
        formCategory.value = 'Salary';
    } else {
        incomeGroup.disabled = true;
        expenseGroup.disabled = false;
        formCategory.value = 'Food';
    }
}

async function handleFormSubmit(e) {
    e.preventDefault();
    if (!validateTransactionForm()) return;

    const id = formId.value;
    const payload = {
        description: formDescription.value.trim(),
        amount: parseFloat(formAmount.value),
        type: typeIncomeRadio.checked ? 'INCOME' : 'EXPENSE',
        category: formCategory.value,
        date: formDate.value,
        notes: formNotes ? formNotes.value.trim() : null
    };

    const isEdit = id !== '';
    const url = isEdit ? `${API.TRANSACTIONS}/${id}` : API.TRANSACTIONS;
    const method = isEdit ? 'PUT' : 'POST';

    try {
        const response = await apiFetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        if (!response.ok) throw new Error(await parseApiError(response, 'Failed to save transaction.'));

        showToast(isEdit ? 'Transaction updated!' : 'Transaction added!');
        closeModal();
        refreshCurrentSubview();
    } catch (error) {
        if (error.message === 'SESSION_EXPIRED') return;
        showToast(error.message || 'Error saving transaction.', 'error');
    }
}

window.editTransaction = function (id) {
    const t = filteredTransactions.find(item => item.id === id)
        || allTransactions.find(item => item.id === id);
    if (t) openModal(true, t);
};

window.deleteTransaction = async function (id) {
    const ok = await confirmAction(
        'Delete Transaction',
        'Are you sure you want to permanently remove this transaction from your ledger?',
        'Delete'
    );
    if (!ok) return;

    try {
        const response = await apiFetch(`${API.TRANSACTIONS}/${id}`, { method: 'DELETE' });
        if (!response.ok) throw new Error(await parseApiError(response, 'Failed to delete transaction.'));

        showToast('Transaction deleted.');
        refreshCurrentSubview();
    } catch (error) {
        if (error.message === 'SESSION_EXPIRED') return;
        showToast(error.message || 'Could not delete transaction.', 'error');
    }
};

// =============================================
// BUDGETS (SERVER BIGDECIMAL SUMMARY + MONTH PICKER)
// =============================================
async function fetchBudgetSummaries() {
    try {
        let query = '';
        if (budgetMonthPicker && budgetMonthPicker.value) {
            const [y, m] = budgetMonthPicker.value.split('-');
            if (y && m) query = `?year=${parseInt(y, 10)}&month=${parseInt(m, 10)}`;
        }
        const response = await apiFetch(`${API.BUDGETS}/summary${query}`);
        if (!response.ok) throw new Error(await parseApiError(response, 'Failed to load budgets.'));

        budgetSummaries = await response.json();
        renderBudgets();
    } catch (error) {
        if (error.message === 'SESSION_EXPIRED') return;
        showToast(error.message || 'Could not load budgets.', 'error');
    }
}

function renderBudgets() {
    if (!budgetCardsContainer) return;
    budgetCardsContainer.innerHTML = '';

    if (!budgetSummaries || budgetSummaries.length === 0) {
        budgetCardsContainer.innerHTML = `
            <div class="no-budgets-placeholder">
                <i data-lucide="wallet" style="width: 48px; height: 48px; opacity: 0.4; margin-bottom: 12px;"></i>
                <p>No budget limits set. Create one using the form on the left.</p>
            </div>
        `;
        lucide.createIcons();
        return;
    }

    budgetSummaries.forEach(b => {
        const spent = Number(b.spentAmount || 0);
        const limit = Number(b.limitAmount || 0);
        const remaining = Number(b.remainingAmount || 0);
        const pct = Number(b.percentageUsed || 0);
        const progressPercent = Math.min(pct, 100);

        let progressFillClass = 'bg-budget-green';
        let badgeClass = 'text-budget-green';
        let statusText = 'On Track';

        if (b.status === 'OVERSPENT') {
            progressFillClass = 'bg-budget-overspent';
            badgeClass = 'text-budget-overspent';
            statusText = 'Overspent!';
        } else if (b.status === 'CRITICAL') {
            progressFillClass = 'bg-budget-red';
            badgeClass = 'text-budget-red';
            statusText = 'Critical';
        } else if (b.status === 'WARNING') {
            progressFillClass = 'bg-budget-yellow';
            badgeClass = 'text-budget-yellow';
            statusText = 'Warning';
        }

        const catClass = b.category.toLowerCase().replace(/\s+/g, '-');
        const remainingText = remaining >= 0
            ? `${formatCurrency(remaining)} remaining`
            : `Over by ${formatCurrency(Math.abs(remaining))}`;

        const card = document.createElement('div');
        card.className = 'budget-card';
        card.innerHTML = `
            <div class="budget-card-header">
                <div class="budget-category-title">
                    <span class="category-dot ${catClass}"></span>
                    <span>${escapeHTML(b.category)}</span>
                </div>
                <div class="budget-actions">
                    <span class="budget-percentage-badge ${badgeClass}">${pct.toFixed(0)}% — ${statusText}</span>
                    <button class="btn-icon text-primary-edit" onclick="prefillBudgetEdit('${escapeAttr(b.category)}', ${limit})" title="Edit Limit" style="width: 28px; height: 28px; border-radius: 6px;">
                        <i data-lucide="pencil" style="width: 14px; height: 14px;"></i>
                    </button>
                    <button class="btn-icon text-danger" onclick="deleteBudget(${b.id})" title="Remove Limit" style="width: 28px; height: 28px; border-radius: 6px;">
                        <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i>
                    </button>
                </div>
            </div>
            <div class="budget-card-spending">
                <div>
                    <span class="budget-spend-amount">${formatCurrency(spent)}</span>
                    <span> spent</span>
                </div>
                <div class="budget-limit-amount">Limit: ${formatCurrency(limit)}</div>
            </div>
            <div class="budget-progress-container">
                <div class="budget-progress-bar ${progressFillClass}" style="width: ${progressPercent}%;"></div>
            </div>
            <div class="budget-remaining-row">
                <span class="${remaining < 0 ? 'text-danger' : ''}">${remainingText}</span>
                <span>${pct.toFixed(1)}% used</span>
            </div>
        `;
        budgetCardsContainer.appendChild(card);
    });

    lucide.createIcons();
}

window.prefillBudgetEdit = function (category, limit) {
    budgetCategory.value = category;
    budgetLimit.value = limit;
    budgetLimit.focus();
};

async function handleBudgetSubmit(e) {
    e.preventDefault();
    if (!validateBudgetForm()) return;

    const payload = {
        category: budgetCategory.value,
        limitAmount: parseFloat(budgetLimit.value)
    };

    try {
        const response = await apiFetch(API.BUDGETS, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        if (!response.ok) throw new Error(await parseApiError(response, 'Failed to save budget.'));

        showToast(`Budget for ${payload.category} saved!`);
        budgetForm.reset();
        fetchBudgetSummaries();
    } catch (error) {
        if (error.message === 'SESSION_EXPIRED') return;
        showToast(error.message || 'Could not save budget.', 'error');
    }
}

window.deleteBudget = async function (id) {
    const ok = await confirmAction(
        'Remove Budget Limit',
        'Remove this monthly spending cap? Your transactions will not be affected.',
        'Remove'
    );
    if (!ok) return;

    try {
        const response = await apiFetch(`${API.BUDGETS}/${id}`, { method: 'DELETE' });
        if (!response.ok) throw new Error(await parseApiError(response, 'Failed to remove budget.'));

        showToast('Budget limit removed.');
        fetchBudgetSummaries();
    } catch (error) {
        if (error.message === 'SESSION_EXPIRED') return;
        showToast(error.message || 'Could not delete budget.', 'error');
    }
};

// =============================================
// SAVINGS GOALS
// =============================================
async function fetchSavingsGoals() {
    try {
        const response = await apiFetch(API.GOALS);
        if (!response.ok) throw new Error(await parseApiError(response, 'Failed to load savings goals.'));

        savingsGoals = await response.json();
        renderSavingsGoals();
    } catch (error) {
        if (error.message === 'SESSION_EXPIRED') return;
        showToast(error.message || 'Could not load savings goals.', 'error');
    }
}

function renderSavingsGoals() {
    if (!goalsCardsContainer) return;

    // Summary banner totals
    const totalSaved = savingsGoals.reduce((acc, g) => acc + Number(g.currentAmount || 0), 0);
    const totalTarget = savingsGoals.reduce((acc, g) => acc + Number(g.targetAmount || 0), 0);
    const overallPct = totalTarget > 0 ? Math.min((totalSaved / totalTarget) * 100, 100) : 0;

    document.getElementById('goals-total-saved').textContent = formatCurrency(totalSaved);
    document.getElementById('goals-total-target').textContent = formatCurrency(totalTarget);
    document.getElementById('goals-overall-pct').textContent = `${overallPct.toFixed(1)}%`;

    goalsCardsContainer.innerHTML = '';
    if (savingsGoals.length === 0) {
        goalsCardsContainer.innerHTML = `
            <div class="no-budgets-placeholder">
                <i data-lucide="target" style="width: 48px; height: 48px; opacity: 0.4; margin-bottom: 12px;"></i>
                <p>No savings goals yet. Create your first milestone on the left.</p>
            </div>
        `;
        lucide.createIcons();
        return;
    }

    savingsGoals.forEach(g => {
        const pct = Number(g.progressPercent || 0);
        const color = g.color || '#6366f1';
        let dateBadge = 'No deadline';
        if (g.completed) {
            dateBadge = `<span class="goal-complete-pill"><i data-lucide="check-circle" style="width:13px;height:13px;"></i> Goal Reached!</span>`;
        } else if (g.targetDate) {
            const days = g.daysRemaining;
            if (days < 0) {
                dateBadge = `<span class="text-danger">${Math.abs(days)}d overdue (${formatDate(g.targetDate)})</span>`;
            } else if (days === 0) {
                dateBadge = `<span class="text-warning">Due today</span>`;
            } else {
                dateBadge = `${days} day${days !== 1 ? 's' : ''} left (${formatDate(g.targetDate)})`;
            }
        }

        const card = document.createElement('div');
        card.className = 'goal-card';
        card.innerHTML = `
            <div class="goal-card-top">
                <div class="goal-title-group">
                    <div class="goal-icon-badge" style="background: ${escapeAttr(color)};">
                        <i data-lucide="${g.completed ? 'trophy' : 'piggy-bank'}"></i>
                    </div>
                    <div>
                        <h4>${escapeHTML(g.name)}</h4>
                        <div class="goal-meta-sub">${dateBadge}</div>
                    </div>
                </div>
                <div class="goal-card-actions">
                    <button class="btn-chip chip-deposit" onclick="openContributeModal(${g.id}, 'DEPOSIT')">
                        <i data-lucide="plus" style="width:14px;height:14px;"></i> Deposit
                    </button>
                    <button class="btn-chip chip-withdraw" onclick="openContributeModal(${g.id}, 'WITHDRAW')">
                        <i data-lucide="minus" style="width:14px;height:14px;"></i> Withdraw
                    </button>
                    <button class="btn-icon text-primary-edit" onclick="editGoal(${g.id})" title="Edit Goal" style="width: 30px; height: 30px;">
                        <i data-lucide="pencil" style="width:14px;height:14px;"></i>
                    </button>
                    <button class="btn-icon text-danger" onclick="deleteGoal(${g.id})" title="Delete Goal" style="width: 30px; height: 30px;">
                        <i data-lucide="trash-2" style="width:14px;height:14px;"></i>
                    </button>
                </div>
            </div>
            ${g.notes ? `<div class="goal-meta-sub">${escapeHTML(g.notes)}</div>` : ''}
            <div class="budget-card-spending">
                <div>
                    <span class="budget-spend-amount">${formatCurrency(g.currentAmount)}</span>
                    <span> saved</span>
                </div>
                <div class="budget-limit-amount">Target: ${formatCurrency(g.targetAmount)}</div>
            </div>
            <div class="budget-progress-container">
                <div class="budget-progress-bar" style="width: ${Math.min(pct, 100)}%; background: ${escapeAttr(color)}; box-shadow: 0 0 12px ${escapeAttr(color)}66;"></div>
            </div>
            <div class="budget-remaining-row">
                <span>${g.completed ? 'Target achieved!' : `${formatCurrency(g.remainingAmount)} to go`}</span>
                <span><strong>${pct.toFixed(1)}%</strong></span>
            </div>
        `;
        goalsCardsContainer.appendChild(card);
    });

    lucide.createIcons();
}

async function handleGoalSubmit(e) {
    e.preventDefault();
    if (!validateGoalForm()) return;

    const id = goalIdInput.value;
    const isEdit = id !== '';
    const payload = {
        name: goalNameInput.value.trim(),
        targetAmount: parseFloat(goalTargetInput.value),
        currentAmount: goalCurrentInput.value === '' ? 0 : parseFloat(goalCurrentInput.value),
        targetDate: goalDateInput.value || null,
        color: goalColorInput.value || '#6366f1',
        notes: goalNotesInput.value.trim() || null
    };

    try {
        const response = await apiFetch(isEdit ? `${API.GOALS}/${id}` : API.GOALS, {
            method: isEdit ? 'PUT' : 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        if (!response.ok) throw new Error(await parseApiError(response, 'Failed to save goal.'));

        showToast(isEdit ? 'Savings goal updated!' : 'Savings goal created!');
        resetGoalForm();
        fetchSavingsGoals();
    } catch (error) {
        if (error.message === 'SESSION_EXPIRED') return;
        showToast(error.message || 'Could not save goal.', 'error');
    }
}

window.editGoal = function (id) {
    const g = savingsGoals.find(item => item.id === id);
    if (!g) return;
    goalIdInput.value = g.id;
    goalNameInput.value = g.name;
    goalTargetInput.value = g.targetAmount;
    goalCurrentInput.value = g.currentAmount;
    goalDateInput.value = g.targetDate || '';
    goalColorInput.value = g.color || '#6366f1';
    goalNotesInput.value = g.notes || '';
    goalFormTitle.textContent = 'Edit Savings Goal';
    goalSubmitText.textContent = 'Update Goal';
    goalCancelEditBtn.classList.remove('view-hidden');
    goalNameInput.focus();
};

function resetGoalForm() {
    goalForm.reset();
    goalIdInput.value = '';
    goalCurrentInput.value = '0';
    goalFormTitle.textContent = 'New Savings Goal';
    goalSubmitText.textContent = 'Create Savings Goal';
    goalCancelEditBtn.classList.add('view-hidden');
}

window.openContributeModal = function (id, action) {
    const g = savingsGoals.find(item => item.id === id);
    if (!g) return;
    contributeGoalId.value = id;
    contributeAction.value = action;
    contributeAmount.value = '';
    contributeRecordTx.checked = true;

    const isDeposit = action === 'DEPOSIT';
    contributeModalTitle.textContent = isDeposit ? `Deposit to "${g.name}"` : `Withdraw from "${g.name}"`;
    contributeGoalSubtitle.textContent = `Current saved: ${formatCurrency(g.currentAmount)} / ${formatCurrency(g.targetAmount)}`;
    contributeModal.classList.add('open');
    contributeAmount.focus();
};

function closeContributeModal() {
    contributeModal.classList.remove('open');
}

async function handleContributeSubmit(e) {
    e.preventDefault();
    const id = contributeGoalId.value;
    const amount = parseFloat(contributeAmount.value);
    if (isNaN(amount) || amount <= 0) {
        showToast('Enter an amount greater than 0.', 'error');
        return;
    }

    const payload = {
        amount,
        action: contributeAction.value,
        recordTransaction: contributeRecordTx.checked
    };

    try {
        const response = await apiFetch(`${API.GOALS}/${id}/contribute`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        if (!response.ok) throw new Error(await parseApiError(response, 'Contribution failed.'));

        showToast(payload.action === 'DEPOSIT' ? 'Deposit added to goal!' : 'Withdrawal recorded!');
        closeContributeModal();
        fetchSavingsGoals();
    } catch (error) {
        if (error.message === 'SESSION_EXPIRED') return;
        showToast(error.message || 'Could not update goal balance.', 'error');
    }
}

window.deleteGoal = async function (id) {
    const ok = await confirmAction(
        'Delete Savings Goal',
        'Delete this savings goal? Previously recorded transactions will remain in your ledger.',
        'Delete'
    );
    if (!ok) return;

    try {
        const response = await apiFetch(`${API.GOALS}/${id}`, { method: 'DELETE' });
        if (!response.ok) throw new Error(await parseApiError(response, 'Failed to delete goal.'));

        showToast('Savings goal deleted.');
        fetchSavingsGoals();
    } catch (error) {
        if (error.message === 'SESSION_EXPIRED') return;
        showToast(error.message || 'Could not delete goal.', 'error');
    }
};

// =============================================
// PROFILE & SECURITY
// =============================================
async function loadProfileData() {
    try {
        const response = await apiFetch(`${API.AUTH}/me`);
        if (!response.ok) throw new Error(await parseApiError(response));
        const profile = await response.json();
        setCurrentProfile(profile);

        const displayName = profile.fullName || profile.username;
        const initials = displayName.split(/\s+/).map(p => p[0]).join('').slice(0, 2).toUpperCase() || 'MW';
        const memberSince = profile.createdAt ? ` · Joined ${formatDate(profile.createdAt.slice(0, 10))}` : '';

        document.getElementById('profile-avatar-initials').textContent = initials;
        document.getElementById('profile-display-name').textContent = displayName;
        document.getElementById('profile-username-meta').textContent = `@${profile.username} · ${profile.email}${memberSince}`;
        document.getElementById('profile-stat-tx').textContent = profile.transactionCount ?? 0;
        document.getElementById('profile-stat-budgets').textContent = profile.budgetCount ?? 0;
        document.getElementById('profile-stat-goals').textContent = profile.savingsGoalCount ?? 0;

        document.getElementById('profile-fullname').value = displayName;
        document.getElementById('profile-email').value = profile.email || '';
        document.getElementById('profile-currency').value = profile.currency || 'Rs.';
    } catch (error) {
        if (error.message === 'SESSION_EXPIRED') return;
        showToast(error.message || 'Could not load profile.', 'error');
    }
}

async function handleProfileUpdate(e) {
    e.preventDefault();
    const fullName = document.getElementById('profile-fullname').value.trim();
    const email = document.getElementById('profile-email').value.trim();
    const currency = document.getElementById('profile-currency').value;

    if (!fullName) {
        setFieldError('profile-fullname', 'err-profile-fullname', 'Display name is required.');
        return;
    }
    clearFieldError('profile-fullname', 'err-profile-fullname');

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setFieldError('profile-email', 'err-profile-email', 'Enter a valid email address.');
        return;
    }
    clearFieldError('profile-email', 'err-profile-email');

    try {
        const response = await apiFetch(`${API.AUTH}/profile`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fullName, email, currency })
        });
        if (!response.ok) throw new Error(await parseApiError(response, 'Failed to update profile.'));

        const updated = await response.json();
        setCurrentProfile(updated);
        showToast('Profile & currency preferences updated!');
        loadProfileData();
    } catch (error) {
        if (error.message === 'SESSION_EXPIRED') return;
        showToast(error.message || 'Could not update profile.', 'error');
    }
}

async function handlePasswordChange(e) {
    e.preventDefault();
    const currentPassword = document.getElementById('current-password').value;
    const newPassword = document.getElementById('new-password').value;
    const confirmNew = document.getElementById('confirm-new-password').value;

    let ok = true;
    if (!currentPassword) {
        setFieldError('current-password', 'err-current-password', 'Current password is required.');
        ok = false;
    } else {
        clearFieldError('current-password', 'err-current-password');
    }
    if (!newPassword || newPassword.length < 6) {
        setFieldError('new-password', 'err-new-password', 'New password must be at least 6 characters.');
        ok = false;
    } else {
        clearFieldError('new-password', 'err-new-password');
    }
    if (!confirmNew || confirmNew !== newPassword) {
        setFieldError('confirm-new-password', 'err-confirm-new-password', 'Passwords do not match.');
        ok = false;
    } else {
        clearFieldError('confirm-new-password', 'err-confirm-new-password');
    }
    if (!ok) return;

    try {
        const response = await apiFetch(`${API.AUTH}/change-password`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ currentPassword, newPassword })
        });
        if (!response.ok) throw new Error(await parseApiError(response, 'Could not change password.'));

        showToast('Password updated securely!');
        passwordForm.reset();
        updatePasswordStrength('', 'new-password-strength-bar', 'new-password-strength-label');
    } catch (error) {
        if (error.message === 'SESSION_EXPIRED') return;
        showToast(error.message || 'Could not change password.', 'error');
    }
}

// =============================================
// VIEW ROUTING & AUTH
// =============================================
function setCurrentProfile(profile) {
    currentUserProfile = profile;
    if (profile) {
        localStorage.setItem('mywallet_user', profile.username);
        localStorage.setItem('mywallet_email', profile.email);
    }
}

function getCurrencySymbol() {
    return currentUserProfile?.currency || 'Rs.';
}

function setActiveNav(key) {
    Object.values(navButtons).forEach(btn => btn?.classList.remove('active'));
    navButtons[key]?.classList.add('active');
}

function showSubview(key) {
    Object.entries(subviews).forEach(([name, el]) => {
        if (!el) return;
        el.classList.toggle('view-hidden', name !== key);
    });
}

function getActiveSubviewKey() {
    for (const [name, el] of Object.entries(subviews)) {
        if (el && !el.classList.contains('view-hidden')) return name;
    }
    return 'overview';
}

function refreshCurrentSubview() {
    const active = getActiveSubviewKey();
    if (active === 'overview') loadOverviewData();
    else if (active === 'transactions') fetchFilteredTransactions();
    else if (active === 'budgets') fetchBudgetSummaries();
    else if (active === 'goals') fetchSavingsGoals();
    else if (active === 'profile') loadProfileData();
}

async function ensureAuthenticated() {
    if (currentUserProfile) return true;
    try {
        const response = await fetch(`${API.AUTH}/me`, { credentials: 'same-origin' });
        if (response.ok) {
            setCurrentProfile(await response.json());
            return true;
        }
    } catch (err) {
        console.error('Session check failed:', err);
    }
    showLoginView();
    return false;
}

async function showDashboardView(e) {
    if (e) e.preventDefault();
    if (!(await ensureAuthenticated())) return;

    hideAllViews();
    document.getElementById('dashboard-view').className = 'app-container view-active';
    const displayName = currentUserProfile.fullName || currentUserProfile.username;
    document.getElementById('dashboard-user-greeting').textContent = `Welcome back, ${displayName}`;
    document.getElementById('dashboard-user-subtitle').textContent = `Track, analyze, and optimize your personal finances`;

    setActiveNav('dashboard');
    showSubview('overview');
    loadOverviewData();
}

async function showTransactionsView(e) {
    if (e) e.preventDefault();
    if (!(await ensureAuthenticated())) return;

    hideAllViews();
    document.getElementById('dashboard-view').className = 'app-container view-active';
    document.getElementById('dashboard-user-greeting').textContent = 'Transaction Ledger';
    document.getElementById('dashboard-user-subtitle').textContent = 'Server-filtered search, date ranges, and CSV export';

    setActiveNav('transactions');
    showSubview('transactions');
    fetchFilteredTransactions();
}

async function showBudgetsView(e) {
    if (e) e.preventDefault();
    if (!(await ensureAuthenticated())) return;

    hideAllViews();
    document.getElementById('dashboard-view').className = 'app-container view-active';
    document.getElementById('dashboard-user-greeting').textContent = 'Category Budgets';
    document.getElementById('dashboard-user-subtitle').textContent = 'Plan and monitor monthly spending caps with BigDecimal precision';

    setActiveNav('budgets');
    showSubview('budgets');
    fetchBudgetSummaries();
}

async function showGoalsView(e) {
    if (e) e.preventDefault();
    if (!(await ensureAuthenticated())) return;

    hideAllViews();
    document.getElementById('dashboard-view').className = 'app-container view-active';
    document.getElementById('dashboard-user-greeting').textContent = 'Savings Goals';
    document.getElementById('dashboard-user-subtitle').textContent = 'Build wealth milestones and track every deposit';

    setActiveNav('goals');
    showSubview('goals');
    fetchSavingsGoals();
}

async function showProfileView(e) {
    if (e) e.preventDefault();
    if (!(await ensureAuthenticated())) return;

    hideAllViews();
    document.getElementById('dashboard-view').className = 'app-container view-active';
    document.getElementById('dashboard-user-greeting').textContent = 'Profile & Security';
    document.getElementById('dashboard-user-subtitle').textContent = 'Manage your personal details, currency, and account security';

    setActiveNav('profile');
    showSubview('profile');
    loadProfileData();
}

function showLandingPage(e) {
    if (e) e.preventDefault();
    hideAllViews();
    document.getElementById('landing-view').className = 'view-active';
    setActiveNav('home');
}

function showLoginView(e) {
    if (e) e.preventDefault();
    hideAllViews();
    document.getElementById('login-view').className = 'view-active auth-view';
}

function showRegisterView(e) {
    if (e) e.preventDefault();
    hideAllViews();
    document.getElementById('register-view').className = 'view-active auth-view';
}

function hideAllViews() {
    document.getElementById('landing-view').className = 'view-hidden';
    document.getElementById('dashboard-view').className = 'app-container view-hidden';
    document.getElementById('login-view').className = 'view-hidden auth-view';
    document.getElementById('register-view').className = 'view-hidden auth-view';
}

async function handleLogin(e) {
    e.preventDefault();
    if (!validateLogin()) return;

    const usernameInput = document.getElementById('login-username').value.trim();
    const passwordInput = document.getElementById('login-password').value;
    const submitBtn = document.getElementById('login-submit-btn');

    try {
        if (submitBtn) submitBtn.disabled = true;
        const response = await fetch(`${API.AUTH}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify({ username: usernameInput, password: passwordInput })
        });
        if (!response.ok) throw new Error(await parseApiError(response, 'Invalid credentials.'));

        const user = await response.json();
        setCurrentProfile(user);
        showToast(`Welcome back, ${user.fullName || user.username}!`);
        document.getElementById('login-form').reset();
        showDashboardView();
    } catch (error) {
        showToast(error.message || 'Login failed.', 'error');
    } finally {
        if (submitBtn) submitBtn.disabled = false;
    }
}

async function handleRegister(e) {
    e.preventDefault();
    if (!validateRegister()) return;

    const fullName = document.getElementById('register-fullname')?.value.trim() || '';
    const username = document.getElementById('register-username').value.trim();
    const email = document.getElementById('register-email').value.trim();
    const password = document.getElementById('register-password').value;
    const submitBtn = document.getElementById('register-submit-btn');

    try {
        if (submitBtn) submitBtn.disabled = true;
        const response = await fetch(`${API.AUTH}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify({ username, email, fullName: fullName || username, password })
        });
        if (!response.ok) throw new Error(await parseApiError(response, 'Registration failed.'));

        showToast('Account created! Please sign in.');
        document.getElementById('register-form').reset();
        updatePasswordStrength('');
        updatePasswordChecklist('');
        showLoginView();
    } catch (error) {
        showToast(error.message || 'Registration failed.', 'error');
    } finally {
        if (submitBtn) submitBtn.disabled = false;
    }
}

async function handleLogout(e) {
    if (e) e.preventDefault();
    try {
        await fetch(`${API.AUTH}/logout`, { method: 'POST', credentials: 'same-origin' });
    } catch (err) {
        console.error('Logout error:', err);
    }

    currentUserProfile = null;
    allTransactions = [];
    filteredTransactions = [];
    budgetSummaries = [];
    savingsGoals = [];
    dashboardAnalytics = null;
    localStorage.removeItem('mywallet_user');
    localStorage.removeItem('mywallet_email');

    showToast('Logged out successfully.');
    showLandingPage();
}

// =============================================
// FORMATTING UTILITIES
// =============================================
function getTodayIso() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function formatCurrency(amount) {
    const num = Number(amount || 0);
    const sym = getCurrencySymbol();
    const formatted = Math.abs(num).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
    return num < 0 ? `-${sym} ${formatted}` : `${sym} ${formatted}`;
}

function formatDate(dateStr) {
    if (!dateStr) return '—';
    const parts = String(dateStr).split('-');
    if (parts.length === 3) {
        const dateObj = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        return dateObj.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    }
    return dateStr;
}

function escapeHTML(str) {
    return String(str ?? '').replace(/[&<>'"]/g, tag => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        "'": '&#39;',
        '"': '&quot;'
    }[tag] || tag));
}

function escapeAttr(str) {
    return escapeHTML(str).replace(/\\/g, '\\\\');
}
