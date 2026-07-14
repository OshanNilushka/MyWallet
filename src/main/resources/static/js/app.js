// Global Variables
let transactions = [];
let budgets = [];
let cashflowChart = null;
let categoryChart = null;

const API_BASE_URL = '/api/transactions';
const BUDGET_API_URL = '/api/budgets';

// DOM Elements
const totalBalanceEl = document.getElementById('total-balance');
const totalIncomeEl = document.getElementById('total-income');
const totalExpenseEl = document.getElementById('total-expense');
const incomeCountEl = document.getElementById('income-count');
const expenseCountEl = document.getElementById('expense-count');
const transactionsBody = document.getElementById('transactions-body');
const overviewTransactionsBody = document.getElementById('overview-transactions-body');
const transactionForm = document.getElementById('transaction-form');
const transactionModal = document.getElementById('transaction-modal');
const modalTitle = document.getElementById('modal-title');
const modalCloseBtn = document.getElementById('modal-close-btn');
const formCancelBtn = document.getElementById('form-cancel-btn');
const addTransactionBtn = document.getElementById('add-transaction-btn');
const formSubmitText = document.getElementById('form-submit-text');

// Form Fields
const formId = document.getElementById('form-id');
const formDescription = document.getElementById('form-description');
const formAmount = document.getElementById('form-amount');
const formDate = document.getElementById('form-date');
const formCategory = document.getElementById('form-category');
const typeIncomeRadio = document.getElementById('type-income');
const typeExpenseRadio = document.getElementById('type-expense');

// Search & Filter Inputs
const searchInput = document.getElementById('search-input');
const typeFilter = document.getElementById('type-filter');
const categoryFilter = document.getElementById('category-filter');
const filterStartDate = document.getElementById('filter-start-date');
const filterEndDate = document.getElementById('filter-end-date');
const clearDateFiltersBtn = document.getElementById('clear-date-filters-btn');
const exportCsvBtn = document.getElementById('export-csv-btn');

// Subview DOM Elements
const subviewOverview = document.getElementById('subview-overview');
const subviewTransactions = document.getElementById('subview-transactions');
const subviewBudgets = document.getElementById('subview-budgets');

// Navigation DOM Elements
const navHomeBtn = document.getElementById('nav-home-btn');
const navDashboardBtn = document.getElementById('nav-dashboard-btn');
const navTransactionsBtn = document.getElementById('nav-transactions-btn');
const navBudgetsBtn = document.getElementById('nav-budgets-btn');
const sidebarBrandBtn = document.getElementById('sidebar-brand-btn');
const mobileBrandBtn = document.getElementById('mobile-brand-btn');
const overviewViewAllBtn = document.getElementById('overview-view-all-btn');

// Budget View Elements
const budgetForm = document.getElementById('budget-form');
const budgetCategory = document.getElementById('budget-category');
const budgetLimit = document.getElementById('budget-limit');
const budgetCardsContainer = document.getElementById('budget-cards-container');

// App Initialization
document.addEventListener('DOMContentLoaded', () => {
    // Initialize Lucide Icons
    lucide.createIcons();

    // Set default date to today
    formDate.value = new Date().toISOString().split('T')[0];

    // Always show landing page on load — user must explicitly login
    // (Backend session still secures all API endpoints from unauthorized access)
    showLandingPage();

    // Event Listeners
    addTransactionBtn.addEventListener('click', () => openModal(false));
    modalCloseBtn.addEventListener('click', closeModal);
    formCancelBtn.addEventListener('click', closeModal);
    transactionForm.addEventListener('submit', handleFormSubmit);

    // Filters Event Listeners
    searchInput.addEventListener('input', filterAndRender);
    typeFilter.addEventListener('change', filterAndRender);
    categoryFilter.addEventListener('change', filterAndRender);
    filterStartDate.addEventListener('change', filterAndRender);
    filterEndDate.addEventListener('change', filterAndRender);
    clearDateFiltersBtn.addEventListener('click', clearDateFilters);
    exportCsvBtn.addEventListener('click', exportToCSV);

    // Category Select Grouping Update
    typeIncomeRadio.addEventListener('change', updateFormCategoryOptions);
    typeExpenseRadio.addEventListener('change', updateFormCategoryOptions);

    // Welcome Page Toggle Listeners
    document.querySelectorAll('.launch-dashboard-btn').forEach(btn => {
        btn.addEventListener('click', showDashboardView);
    });
    navHomeBtn.addEventListener('click', showLandingPage);
    navDashboardBtn.addEventListener('click', showDashboardView);
    navTransactionsBtn.addEventListener('click', showTransactionsView);
    navBudgetsBtn.addEventListener('click', showBudgetsView);
    sidebarBrandBtn.addEventListener('click', showLandingPage);
    mobileBrandBtn.addEventListener('click', showLandingPage);
    overviewViewAllBtn.addEventListener('click', showTransactionsView);

    // Budget Setup Listener
    budgetForm.addEventListener('submit', handleBudgetSubmit);

    // Auth Form & Link Listeners
    document.getElementById('login-form').addEventListener('submit', handleLogin);
    document.getElementById('register-form').addEventListener('submit', handleRegister);
    document.getElementById('go-to-register-btn').addEventListener('click', showRegisterView);
    document.getElementById('go-to-login-btn').addEventListener('click', showLoginView);
    document.getElementById('nav-logout-btn').addEventListener('click', handleLogout);

    // Attach real-time field validation listeners
    attachValidationListeners();
});

// Toast Notifications
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toast-message');
    const toastIcon = document.getElementById('toast-icon');

    toastMessage.textContent = message;

    // Update classes and icons
    toast.className = 'toast'; // reset
    if (type === 'error') {
        toast.classList.add('badge-expense');
        toastIcon.setAttribute('data-lucide', 'alert-circle');
    } else {
        toast.classList.add('badge-income');
        toastIcon.setAttribute('data-lucide', 'check-circle');
    }

    lucide.createIcons();

    toast.classList.remove('hidden');

    // Hide after 3 seconds
    setTimeout(() => {
        toast.classList.add('hidden');
    }, 3000);
}

// =============================================
// FORM VALIDATION MODULE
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

function clearAllFieldErrors(fieldPairs) {
    fieldPairs.forEach(([inputId, errorId]) => {
        clearFieldError(inputId, errorId);
        const input = document.getElementById(inputId);
        if (input) input.classList.remove('input-valid');
    });
}

// --- Password Strength ---
function getPasswordStrength(password) {
    let score = 0;
    if (password.length >= 6) score++;
    if (password.length >= 10) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    return score;
}

function updatePasswordStrength(password) {
    const bar = document.getElementById('password-strength-bar');
    const label = document.getElementById('password-strength-label');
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

// --- Login Validation ---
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

// --- Register Validation ---
function validateRegister() {
    let valid = true;
    const username = document.getElementById('register-username').value.trim();
    const email = document.getElementById('register-email').value.trim();
    const password = document.getElementById('register-password').value;
    const confirm = document.getElementById('register-confirm').value;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!username || username.length < 3) {
        setFieldError('register-username', 'err-register-username', 'Username must be at least 3 characters.');
        valid = false;
    } else if (/\s/.test(username)) {
        setFieldError('register-username', 'err-register-username', 'Username cannot contain spaces.');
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

    if (!confirm) {
        setFieldError('register-confirm', 'err-register-confirm', 'Please confirm your password.');
        valid = false;
    } else if (confirm !== password) {
        setFieldError('register-confirm', 'err-register-confirm', 'Passwords do not match.');
        valid = false;
    } else {
        clearFieldError('register-confirm', 'err-register-confirm');
        setFieldValid('register-confirm');
    }

    return valid;
}

// --- Transaction Form Validation ---
function validateTransactionForm() {
    let valid = true;
    const description = document.getElementById('form-description').value.trim();
    const amount = parseFloat(document.getElementById('form-amount').value);
    const date = document.getElementById('form-date').value;
    const category = document.getElementById('form-category').value;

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

    if (!document.getElementById('form-amount').value || isNaN(amount) || amount <= 0) {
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

// --- Budget Form Validation ---
function validateBudgetForm() {
    let valid = true;
    const category = document.getElementById('budget-category').value;
    const limit = parseFloat(document.getElementById('budget-limit').value);

    if (!category) {
        setFieldError('budget-category', 'err-budget-category', 'Please select a category.');
        valid = false;
    } else {
        clearFieldError('budget-category', 'err-budget-category');
        setFieldValid('budget-category');
    }

    if (!document.getElementById('budget-limit').value || isNaN(limit) || limit <= 0) {
        setFieldError('budget-limit', 'err-budget-limit', 'Enter a valid limit amount greater than 0.');
        valid = false;
    } else {
        clearFieldError('budget-limit', 'err-budget-limit');
        setFieldValid('budget-limit');
    }

    return valid;
}

// --- Real-time Listeners with "Touched" Pattern ---
// Error shows when user LEAVES a field (blur), then updates live as they retype
function attachValidationListeners() {
    const touched = new Set(); // track which fields have been interacted with

    function liveValidate(id) {
        switch(id) {
            case 'login-username': {
                const v = document.getElementById('login-username').value.trim();
                v ? (clearFieldError('login-username', 'err-login-username'), setFieldValid('login-username'))
                  : setFieldError('login-username', 'err-login-username', 'Username or email is required.');
                break;
            }
            case 'login-password': {
                const v = document.getElementById('login-password').value;
                v ? (clearFieldError('login-password', 'err-login-password'), setFieldValid('login-password'))
                  : setFieldError('login-password', 'err-login-password', 'Password is required.');
                break;
            }
            case 'register-username': {
                const v = document.getElementById('register-username').value.trim();
                if (!v) setFieldError('register-username', 'err-register-username', 'Username is required.');
                else if (v.length < 3) setFieldError('register-username', 'err-register-username', 'At least 3 characters required.');
                else if (/\s/.test(v)) setFieldError('register-username', 'err-register-username', 'No spaces allowed.');
                else { clearFieldError('register-username', 'err-register-username'); setFieldValid('register-username'); }
                break;
            }
            case 'register-email': {
                const v = document.getElementById('register-email').value.trim();
                const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
                (v && ok) ? (clearFieldError('register-email', 'err-register-email'), setFieldValid('register-email'))
                           : setFieldError('register-email', 'err-register-email', v ? 'Enter a valid email address.' : 'Email is required.');
                break;
            }
            case 'register-password': {
                const v = document.getElementById('register-password').value;
                updatePasswordStrength(v);
                if (!v || v.length < 6) setFieldError('register-password', 'err-register-password', v ? 'Min. 6 characters required.' : 'Password is required.');
                else { clearFieldError('register-password', 'err-register-password'); setFieldValid('register-password'); }
                // Re-check confirm if already touched
                if (touched.has('register-confirm')) liveValidate('register-confirm');
                break;
            }
            case 'register-confirm': {
                const p = document.getElementById('register-password').value;
                const c = document.getElementById('register-confirm').value;
                if (!c) setFieldError('register-confirm', 'err-register-confirm', 'Please confirm your password.');
                else if (c !== p) setFieldError('register-confirm', 'err-register-confirm', 'Passwords do not match.');
                else { clearFieldError('register-confirm', 'err-register-confirm'); setFieldValid('register-confirm'); }
                break;
            }
            case 'form-description': {
                const v = document.getElementById('form-description').value.trim();
                if (!v) setFieldError('form-description', 'err-form-description', 'Description is required.');
                else if (v.length > 120) setFieldError('form-description', 'err-form-description', 'Max 120 characters allowed.');
                else { clearFieldError('form-description', 'err-form-description'); setFieldValid('form-description'); }
                break;
            }
            case 'form-amount': {
                const v = parseFloat(document.getElementById('form-amount').value);
                const raw = document.getElementById('form-amount').value;
                if (!raw) setFieldError('form-amount', 'err-form-amount', 'Amount is required.');
                else if (isNaN(v) || v <= 0) setFieldError('form-amount', 'err-form-amount', 'Must be a positive number.');
                else { clearFieldError('form-amount', 'err-form-amount'); setFieldValid('form-amount'); }
                break;
            }
            case 'form-date': {
                const v = document.getElementById('form-date').value;
                v ? (clearFieldError('form-date', 'err-form-date'), setFieldValid('form-date'))
                  : setFieldError('form-date', 'err-form-date', 'Date is required.');
                break;
            }
            case 'form-category': {
                const v = document.getElementById('form-category').value;
                v ? (clearFieldError('form-category', 'err-form-category'), setFieldValid('form-category'))
                  : setFieldError('form-category', 'err-form-category', 'Please select a category.');
                break;
            }
            case 'budget-category': {
                const v = document.getElementById('budget-category').value;
                v ? (clearFieldError('budget-category', 'err-budget-category'), setFieldValid('budget-category'))
                  : setFieldError('budget-category', 'err-budget-category', 'Please select a category.');
                break;
            }
            case 'budget-limit': {
                const raw = document.getElementById('budget-limit').value;
                const v = parseFloat(raw);
                if (!raw) setFieldError('budget-limit', 'err-budget-limit', 'Limit amount is required.');
                else if (isNaN(v) || v <= 0) setFieldError('budget-limit', 'err-budget-limit', 'Must be a positive number.');
                else { clearFieldError('budget-limit', 'err-budget-limit'); setFieldValid('budget-limit'); }
                break;
            }
        }
    }

    function attachField(id, events = ['input']) {
        const el = document.getElementById(id);
        if (!el) return;

        // On blur: mark as touched and validate immediately
        el.addEventListener('blur', () => {
            touched.add(id);
            liveValidate(id);
        });

        // On input/change: validate only if already touched
        events.forEach(evt => {
            el.addEventListener(evt, () => {
                if (touched.has(id)) liveValidate(id);
            });
        });
    }

    // Password strength always updates live (no touch needed)
    document.getElementById('register-password')?.addEventListener('input', () => {
        updatePasswordStrength(document.getElementById('register-password').value);
    });

    // Attach all fields
    attachField('login-username');
    attachField('login-password');
    attachField('register-username');
    attachField('register-email');
    attachField('register-password');
    attachField('register-confirm');
    attachField('form-description');
    attachField('form-amount');
    attachField('form-date', ['change']);
    attachField('form-category', ['change']);
    attachField('budget-category', ['change']);
    attachField('budget-limit');
}

// Fetch Transactions from API
async function fetchTransactions() {
    try {
        const response = await fetch(API_BASE_URL, { credentials: 'same-origin' });
        if (response.status === 401) {
            console.warn('Session expired on backend. Logging out.');
            handleLogout();
            return;
        }
        if (!response.ok) throw new Error('Failed to fetch transactions.');
        transactions = await response.json();

        // Sort transactions by date descending
        transactions.sort((a, b) => new Date(b.date) - new Date(a.date));

        updateStats(transactions);
        filterAndRender();
        fetchBudgets(); // Fetch budgets alongside transactions to keep progress updated
        initCharts(transactions);
    } catch (error) {
        console.error('Error fetching transactions:', error);
        showToast('Error loading transactions. Make sure database is running.', 'error');
    }
}

// Update Dashboard Statistics Cards
function updateStats(list = transactions) {
    let balance = 0;
    let income = 0;
    let expense = 0;
    let incCount = 0;
    let expCount = 0;

    list.forEach(t => {
        if (t.type === 'INCOME') {
            income += t.amount;
            balance += t.amount;
            incCount++;
        } else {
            expense += t.amount;
            balance -= t.amount;
            expCount++;
        }
    });

    totalBalanceEl.textContent = formatCurrency(balance);
    totalIncomeEl.textContent = formatCurrency(income);
    totalExpenseEl.textContent = formatCurrency(expense);

    incomeCountEl.textContent = `${incCount} source${incCount !== 1 ? 's' : ''}`;
    expenseCountEl.textContent = `${expCount} item${expCount !== 1 ? 's' : ''}`;

    // Balance visual state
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
    lucide.createIcons();
}

// Filter and Render List
function filterAndRender() {
    const searchVal = searchInput.value.toLowerCase().trim();
    const typeVal = typeFilter.value;
    const catVal = categoryFilter.value;
    const startVal = filterStartDate.value;
    const endVal = filterEndDate.value;

    const filtered = transactions.filter(t => {
        const matchesSearch = t.description.toLowerCase().includes(searchVal);
        const matchesType = typeVal === 'ALL' || t.type === typeVal;
        const matchesCategory = catVal === 'ALL' || t.category === catVal;
        
        let matchesDate = true;
        if (startVal) {
            matchesDate = matchesDate && (t.date >= startVal);
        }
        if (endVal) {
            matchesDate = matchesDate && (t.date <= endVal);
        }
        return matchesSearch && matchesType && matchesCategory && matchesDate;
    });

    updateStats(filtered);
    renderTransactions(filtered);
    renderOverviewTransactions(transactions); // Overview always displays latest overall activity
    initCharts(filtered);
    
    // Also recalculate and re-render budgets when transactions filter changes (since spending changes)
    renderBudgets();
}

// Clear Date Range Filters
function clearDateFilters() {
    filterStartDate.value = '';
    filterEndDate.value = '';
    filterAndRender();
}

// Export Filtered Transactions to CSV
function exportToCSV() {
    const searchVal = searchInput.value.toLowerCase().trim();
    const typeVal = typeFilter.value;
    const catVal = categoryFilter.value;
    const startVal = filterStartDate.value;
    const endVal = filterEndDate.value;

    const filtered = transactions.filter(t => {
        const matchesSearch = t.description.toLowerCase().includes(searchVal);
        const matchesType = typeVal === 'ALL' || t.type === typeVal;
        const matchesCategory = catVal === 'ALL' || t.category === catVal;
        
        let matchesDate = true;
        if (startVal) {
            matchesDate = matchesDate && (t.date >= startVal);
        }
        if (endVal) {
            matchesDate = matchesDate && (t.date <= endVal);
        }
        return matchesSearch && matchesType && matchesCategory && matchesDate;
    });

    if (filtered.length === 0) {
        showToast('No transactions to export.', 'error');
        return;
    }

    // Generate CSV content
    let csvContent = 'Date,Description,Category,Type,Amount (Rs.)\n';
    filtered.forEach(t => {
        const descEscaped = t.description.replace(/"/g, '""');
        csvContent += `"${t.date}","${descEscaped}","${t.category}","${t.type}",${t.amount}\n`;
    });

    // Create blob and trigger download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const user = getCurrentUser();
    const dateStr = new Date().toISOString().split('T')[0];
    
    link.setAttribute('href', url);
    link.setAttribute('download', `MyWallet_${user}_Transactions_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showToast(`Successfully exported ${filtered.length} transactions!`);
}

// Render Transactions in Table
function renderTransactions(list) {
    transactionsBody.innerHTML = '';

    if (list.length === 0) {
        transactionsBody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-muted" style="padding: 40px 0;">
                    <i data-lucide="inbox" style="width: 48px; height: 48px; margin-bottom: 10px; opacity: 0.5;"></i>
                    <p>No transactions found.</p>
                </td>
            </tr>
        `;
        lucide.createIcons();
        return;
    }

    list.forEach(t => {
        const row = document.createElement('tr');

        // Date
        const dateFormatted = formatDate(t.date);

        // Type Badge
        const typeBadge = t.type === 'INCOME'
            ? `<span class="badge badge-income"><i data-lucide="arrow-up-right"></i>Income</span>`
            : `<span class="badge badge-expense"><i data-lucide="arrow-down-left"></i>Expense</span>`;

        // Amount Style
        const amountClass = t.type === 'INCOME' ? 'text-success' : 'text-danger';
        const amountPrefix = t.type === 'INCOME' ? '+' : '-';

        // Category Dot
        const catClass = t.category.toLowerCase().replace(/\s+/g, '-');

        row.innerHTML = `
            <td>${dateFormatted}</td>
            <td style="font-weight: 500;">${escapeHTML(t.description)}</td>
            <td>
                <div class="category-icon-tag">
                    <span class="category-dot ${catClass}"></span>
                    <span>${t.category}</span>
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
        transactionsBody.appendChild(row);
    });

    lucide.createIcons();
}

// Render Overview (Latest 5 Transactions)
function renderOverviewTransactions(list) {
    if (!overviewTransactionsBody) return;
    overviewTransactionsBody.innerHTML = '';
    
    // Get latest 5 transactions
    const latest5 = list.slice(0, 5);
    
    if (latest5.length === 0) {
        overviewTransactionsBody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-muted" style="padding: 30px 0;">
                    <i data-lucide="inbox" style="width: 40px; height: 40px; margin-bottom: 8px; opacity: 0.5;"></i>
                    <p>No recent activity found.</p>
                </td>
            </tr>
        `;
        lucide.createIcons();
        return;
    }
    
    latest5.forEach(t => {
        const row = document.createElement('tr');
        const dateFormatted = formatDate(t.date);
        const typeBadge = t.type === 'INCOME'
            ? `<span class="badge badge-income"><i data-lucide="arrow-up-right"></i>Income</span>`
            : `<span class="badge badge-expense"><i data-lucide="arrow-down-left"></i>Expense</span>`;
        const amountClass = t.type === 'INCOME' ? 'text-success' : 'text-danger';
        const amountPrefix = t.type === 'INCOME' ? '+' : '-';
        const catClass = t.category.toLowerCase().replace(/\s+/g, '-');

        row.innerHTML = `
            <td>${dateFormatted}</td>
            <td style="font-weight: 500;">${escapeHTML(t.description)}</td>
            <td>
                <div class="category-icon-tag">
                    <span class="category-dot ${catClass}"></span>
                    <span>${t.category}</span>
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
        overviewTransactionsBody.appendChild(row);
    });

    lucide.createIcons();
}

// Modal Toggle
function openModal(isEdit = false, transactionData = null) {
    transactionForm.reset();
    formId.value = '';
    formDate.value = new Date().toISOString().split('T')[0];

    if (isEdit && transactionData) {
        modalTitle.textContent = 'Edit Transaction';
        formSubmitText.textContent = 'Update Transaction';

        formId.value = transactionData.id;
        formDescription.value = transactionData.description;
        formAmount.value = transactionData.amount;
        formDate.value = transactionData.date;

        // Check Type Radio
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

// Update category dropdown groups depending on selected type
function updateFormCategoryOptions() {
    const isIncome = typeIncomeRadio.checked;
    const incomeGroup = document.getElementById('income-opts');
    const expenseGroup = document.getElementById('expense-opts');

    if (isIncome) {
        incomeGroup.disabled = false;
        expenseGroup.disabled = true;
        formCategory.value = 'Salary'; // default
    } else {
        incomeGroup.disabled = true;
        expenseGroup.disabled = false;
        formCategory.value = 'Food'; // default
    }
}

// Handle Form Submission (Add/Edit)
async function handleFormSubmit(e) {
    e.preventDefault();
    if (!validateTransactionForm()) return;

    const id = formId.value;
    const type = typeIncomeRadio.checked ? 'INCOME' : 'EXPENSE';

    const payload = {
        description: formDescription.value.trim(),
        amount: parseFloat(formAmount.value),
        type: type,
        category: formCategory.value,
        date: formDate.value
    };

    const isEdit = id !== '';
    const url = isEdit ? `${API_BASE_URL}/${id}` : API_BASE_URL;
    const method = isEdit ? 'PUT' : 'POST';

    try {
        const response = await fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify(payload)
        });

        if (!response.ok) throw new Error('Failed to save transaction');

        showToast(isEdit ? 'Transaction updated successfully!' : 'Transaction saved successfully!');
        closeModal();
        fetchTransactions();
    } catch (error) {
        console.error('Error saving transaction:', error);
        showToast('Error saving transaction. Check your inputs.', 'error');
    }
}

// Trigger Edit Mode
window.editTransaction = function (id) {
    const t = transactions.find(item => item.id === id);
    if (t) openModal(true, t);
};

// Trigger Delete
window.deleteTransaction = async function (id) {
    if (confirm('Are you sure you want to delete this transaction?')) {
        try {
            const response = await fetch(`${API_BASE_URL}/${id}`, {
                method: 'DELETE',
                credentials: 'same-origin'
            });

            if (!response.ok) throw new Error('Failed to delete transaction');

            showToast('Transaction deleted successfully!');
            fetchTransactions();
        } catch (error) {
            console.error('Error deleting transaction:', error);
            showToast('Could not delete transaction.', 'error');
        }
    }
};

// Initialize or update Charts
function initCharts(list = transactions) {
    // 1. Expense Categories Breakdown
    const expenseCategories = {};
    list.filter(t => t.type === 'EXPENSE').forEach(t => {
        expenseCategories[t.category] = (expenseCategories[t.category] || 0) + t.amount;
    });

    const categoryLabels = Object.keys(expenseCategories);
    const categoryData = Object.values(expenseCategories);

    // Category Colors Mapping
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
    }

    const categoryCtx = document.getElementById('categoryChart').getContext('2d');
    if (categoryData.length === 0) {
        // Draw placeholder text in chart if no data
        categoryCtx.clearRect(0, 0, 300, 300);
        categoryCtx.font = '14px Inter';
        categoryCtx.fillStyle = '#94a3b8';
        categoryCtx.textAlign = 'center';
        categoryCtx.fillText('No expenses to analyze', 150, 150);
    } else {
        categoryChart = new Chart(categoryCtx, {
            type: 'doughnut',
            data: {
                labels: categoryLabels,
                datasets: [{
                    data: categoryData,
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
                        labels: {
                            color: '#94a3b8',
                            font: { family: 'Inter', size: 11 },
                            padding: 15
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function (context) {
                                return ` Rs. ${context.raw.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                            }
                        }
                    }
                },
                cutout: '68%'
            }
        });
    }

    // 2. Cashflow Trend (Sort Chronologically for Trend)
    const sortedChron = [...list].reverse();
    const datesMap = {};

    sortedChron.forEach(t => {
        if (!datesMap[t.date]) {
            datesMap[t.date] = { income: 0, expense: 0 };
        }
        if (t.type === 'INCOME') {
            datesMap[t.date].income += t.amount;
        } else {
            datesMap[t.date].expense += t.amount;
        }
    });

    const dates = Object.keys(datesMap).slice(-7); // last 7 transaction days
    const incomeDataset = dates.map(d => datesMap[d].income);
    const expenseDataset = dates.map(d => datesMap[d].expense);
    const formattedDates = dates.map(d => formatDate(d));

    if (cashflowChart) {
        cashflowChart.destroy();
    }

    const cashflowCtx = document.getElementById('cashflowChart').getContext('2d');

    cashflowChart = new Chart(cashflowCtx, {
        type: 'line',
        data: {
            labels: formattedDates.length > 0 ? formattedDates : ['No Data'],
            datasets: [
                {
                    label: 'Income',
                    data: incomeDataset.length > 0 ? incomeDataset : [0],
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.05)',
                    fill: true,
                    tension: 0.35,
                    borderWidth: 3,
                    pointRadius: 4,
                    pointHoverRadius: 6
                },
                {
                    label: 'Expense',
                    data: expenseDataset.length > 0 ? expenseDataset : [0],
                    borderColor: '#f43f5e',
                    backgroundColor: 'rgba(244, 63, 94, 0.05)',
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
                        callback: function (value) {
                            return 'Rs.' + value.toLocaleString();
                        }
                    }
                }
            }
        }
    });
}

// Helpers
function formatCurrency(amount) {
    return 'Rs. ' + amount.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function formatDate(dateStr) {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    const dateObj = new Date(dateStr);
    return dateObj.toLocaleDateString('en-US', options);
}

function escapeHTML(str) {
    return str.replace(/[&<>'"]/g,
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}

// Session Helpers
function getCurrentUser() {
    return localStorage.getItem('mywallet_user');
}

async function checkSessionAndInit() {
    try {
        const response = await fetch('/api/auth/me', { credentials: 'same-origin' });
        if (response.ok) {
            const user = await response.json();
            localStorage.setItem('mywallet_user', user.username);
            localStorage.setItem('mywallet_email', user.email);
            showDashboardView();
            fetchTransactions();
        } else {
            localStorage.removeItem('mywallet_user');
            localStorage.removeItem('mywallet_email');
            showLandingPage();
        }
    } catch (error) {
        console.error('Error checking session:', error);
        // Fallback to local storage if server is offline during load
        const user = getCurrentUser();
        if (user) {
            showDashboardView();
            fetchTransactions();
        } else {
            showLandingPage();
        }
    }
}

async function showDashboardView(e) {
    if (e) e.preventDefault();

    try {
        const response = await fetch('/api/auth/me', { credentials: 'same-origin' });
        if (response.ok) {
            const user = await response.json();
            localStorage.setItem('mywallet_user', user.username);
            localStorage.setItem('mywallet_email', user.email);

            hideAllViews();
            document.getElementById('dashboard-view').className = 'app-container view-active';
            document.getElementById('dashboard-user-greeting').textContent = `Welcome back, ${user.username}`;
            document.getElementById('dashboard-user-subtitle').textContent = `Track, analyze, and optimize your personal finances`;

            // Active navigation class toggle
            navHomeBtn.classList.remove('active');
            navDashboardBtn.classList.add('active');
            if (navTransactionsBtn) navTransactionsBtn.classList.remove('active');
            if (navBudgetsBtn) navBudgetsBtn.classList.remove('active');

            // Show Overview Subview, Hide Others
            subviewOverview.classList.remove('view-hidden');
            subviewTransactions.classList.add('view-hidden');
            subviewBudgets.classList.add('view-hidden');

            // Load data and re-adjust charts
            fetchTransactions();
            setTimeout(() => {
                initCharts(transactions);
            }, 100);
        } else {
            // No active session on backend, redirect to login page
            showLoginView();
        }
    } catch (error) {
        console.error('Error verifying session:', error);
        // Fallback to local storage if server is offline
        const user = getCurrentUser();
        if (user) {
            hideAllViews();
            document.getElementById('dashboard-view').className = 'app-container view-active';
            document.getElementById('dashboard-user-greeting').textContent = `Welcome back, ${user}`;
            document.getElementById('dashboard-user-subtitle').textContent = `Track, analyze, and optimize your personal finances`;

            navHomeBtn.classList.remove('active');
            navDashboardBtn.classList.add('active');
            if (navTransactionsBtn) navTransactionsBtn.classList.remove('active');
            if (navBudgetsBtn) navBudgetsBtn.classList.remove('active');

            subviewOverview.classList.remove('view-hidden');
            subviewTransactions.classList.add('view-hidden');
            subviewBudgets.classList.add('view-hidden');

            fetchTransactions();
            setTimeout(() => {
                initCharts(transactions);
            }, 100);
        } else {
            showLoginView();
        }
    }
}

function showTransactionsView(e) {
    if (e) e.preventDefault();

    hideAllViews();
    document.getElementById('dashboard-view').className = 'app-container view-active';
    document.getElementById('dashboard-user-greeting').textContent = `Transaction Ledger`;
    document.getElementById('dashboard-user-subtitle').textContent = `Search, filter, and export your cashflow records`;

    // Active navigation class toggle
    navHomeBtn.classList.remove('active');
    navDashboardBtn.classList.remove('active');
    navTransactionsBtn.classList.add('active');
    navBudgetsBtn.classList.remove('active');

    // Show Transactions Subview, Hide Others
    subviewOverview.classList.add('view-hidden');
    subviewTransactions.classList.remove('view-hidden');
    subviewBudgets.classList.add('view-hidden');

    // Reload data when navigating to this view
    fetchTransactions();
}

function showBudgetsView(e) {
    if (e) e.preventDefault();

    hideAllViews();
    document.getElementById('dashboard-view').className = 'app-container view-active';
    document.getElementById('dashboard-user-greeting').textContent = `Category Budgets`;
    document.getElementById('dashboard-user-subtitle').textContent = `Plan and monitor monthly spending caps`;

    // Active navigation class toggle
    navHomeBtn.classList.remove('active');
    navDashboardBtn.classList.remove('active');
    navTransactionsBtn.classList.remove('active');
    navBudgetsBtn.classList.add('active');

    // Show Budgets Subview, Hide Others
    subviewOverview.classList.add('view-hidden');
    subviewTransactions.classList.add('view-hidden');
    subviewBudgets.classList.remove('view-hidden');

    // Reload data when navigating to this view
    fetchBudgets();
    fetchTransactions(); // needed for spending calculations in budget cards
}

// Fetch Budgets from API
async function fetchBudgets() {
    try {
        const response = await fetch(BUDGET_API_URL, { credentials: 'same-origin' });
        if (response.status === 401) {
            console.warn('Session expired on backend. Logging out.');
            handleLogout();
            return;
        }
        if (!response.ok) throw new Error('Failed to fetch budgets.');
        budgets = await response.json();
        
        renderBudgets();
    } catch (error) {
        console.error('Error fetching budgets:', error);
        showToast('Could not load budget settings.', 'error');
    }
}

// Render Budgets Progress Cards
function renderBudgets() {
    if (!budgetCardsContainer) return;

    budgetCardsContainer.innerHTML = '';

    if (budgets.length === 0) {
        budgetCardsContainer.innerHTML = `
            <div class="no-budgets-placeholder">
                <i data-lucide="wallet" style="width: 48px; height: 48px; opacity: 0.4; margin-bottom: 12px;"></i>
                <p>No budget limits set. Create one using the form on the left.</p>
            </div>
        `;
        lucide.createIcons();
        return;
    }

    // Calculate spend per category in the current calendar month
    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth(); // 0-indexed

    const categorySpend = {};
    transactions.forEach(t => {
        if (t.type === 'EXPENSE') {
            const tDate = new Date(t.date);
            if (tDate.getFullYear() === currentYear && tDate.getMonth() === currentMonth) {
                categorySpend[t.category] = (categorySpend[t.category] || 0) + t.amount;
            }
        }
    });

    budgets.forEach(b => {
        const spent = categorySpend[b.category] || 0;
        const limit = b.limitAmount;
        let percentage = limit > 0 ? (spent / limit) * 100 : 0;
        
        // Progress percentage for display (capped at 100 in visual bar)
        const progressPercent = Math.min(percentage, 100);
        
        // Dynamic styling variables
        let progressFillClass = 'bg-budget-green';
        let badgeClass = 'text-budget-green';
        let statusText = 'On Track';

        if (percentage >= 100) {
            progressFillClass = 'bg-budget-overspent';
            badgeClass = 'text-budget-overspent';
            statusText = 'Overspent!';
        } else if (percentage >= 90) {
            progressFillClass = 'bg-budget-red';
            badgeClass = 'text-budget-red';
            statusText = 'Critical limit';
        } else if (percentage >= 70) {
            progressFillClass = 'bg-budget-yellow';
            badgeClass = 'text-budget-yellow';
            statusText = 'Warning limit';
        }

        const percentageFormatted = percentage.toFixed(0);
        const card = document.createElement('div');
        card.className = 'budget-card';

        // Map categories to icon tags or colors
        const catClass = b.category.toLowerCase().replace(/\s+/g, '-');

        card.innerHTML = `
            <div class="budget-card-header">
                <div class="budget-category-title">
                    <span class="category-dot ${catClass}"></span>
                    <span>${b.category}</span>
                </div>
                <div class="budget-actions">
                    <span class="budget-percentage-badge ${badgeClass}">${percentageFormatted}% — ${statusText}</span>
                    <button class="btn-icon text-danger" onclick="deleteBudget(${b.id})" title="Remove Limit" style="width: 28px; height: 28px; border-radius: 6px; padding: 0;">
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
        `;
        budgetCardsContainer.appendChild(card);
    });

    lucide.createIcons();
}

// Handle Set Budget Form Submit
async function handleBudgetSubmit(e) {
    e.preventDefault();
    if (!validateBudgetForm()) return;

    const payload = {
        category: budgetCategory.value,
        limitAmount: parseFloat(budgetLimit.value)
    };

    try {
        const response = await fetch(BUDGET_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errorMsg = await response.text();
            throw new Error(errorMsg || 'Failed to save budget.');
        }

        showToast(`Budget for ${payload.category} saved successfully!`);
        budgetForm.reset();
        fetchBudgets();
    } catch (error) {
        console.error('Error saving budget:', error);
        showToast(error.message || 'Could not save budget. Check your inputs.', 'error');
    }
}

// Delete Category Budget Limit
window.deleteBudget = async function(id) {
    if (confirm('Are you sure you want to delete this budget limit?')) {
        try {
            const response = await fetch(`${BUDGET_API_URL}/${id}`, {
                method: 'DELETE',
                credentials: 'same-origin'
            });

            if (!response.ok) throw new Error('Failed to delete budget');

            showToast('Budget limit removed.');
            fetchBudgets();
        } catch (error) {
            console.error('Error deleting budget:', error);
            showToast('Could not delete budget limit.', 'error');
        }
    }
};

function showLandingPage(e) {
    if (e) e.preventDefault();
    hideAllViews();
    document.getElementById('landing-view').className = 'view-active';

    // Active navigation class toggle
    navDashboardBtn.classList.remove('active');
    navHomeBtn.classList.add('active');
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

// Auth Submit Handlers
async function handleLogin(e) {
    e.preventDefault();
    if (!validateLogin()) return;
    const usernameInput = document.getElementById('login-username').value.trim();
    const passwordInput = document.getElementById('login-password').value;

    try {
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify({ username: usernameInput, password: passwordInput })
        });

        if (!response.ok) {
            const errText = await response.text();
            throw new Error(errText || 'Invalid credentials');
        }

        const user = await response.json();
        localStorage.setItem('mywallet_user', user.username);
        localStorage.setItem('mywallet_email', user.email);

        showToast(`Welcome back, ${user.username}!`);
        document.getElementById('login-form').reset();

        showDashboardView(); // showDashboardView now calls fetchTransactions internally
    } catch (error) {
        console.error('Error logging in:', error);
        showToast(error.message || 'Login failed. Please try again.', 'error');
    }
}

async function handleRegister(e) {
    e.preventDefault();
    if (!validateRegister()) return;

    const usernameInput = document.getElementById('register-username').value.trim();
    const emailInput = document.getElementById('register-email').value.trim();
    const passwordInput = document.getElementById('register-password').value;
    const confirmInput = document.getElementById('register-confirm').value;

    try {
        const response = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify({ username: usernameInput, email: emailInput, password: passwordInput })
        });

        if (!response.ok) {
            const errText = await response.text();
            throw new Error(errText || 'Registration failed');
        }

        showToast('Registration successful! Please login.');
        document.getElementById('register-form').reset();
        showLoginView();
    } catch (error) {
        console.error('Error registering:', error);
        showToast(error.message || 'Registration failed. Try a different username/email.', 'error');
    }
}

async function handleLogout(e) {
    if (e) e.preventDefault();
    
    try {
        await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
    } catch (err) {
        console.error('Failed to log out on server:', err);
    }
    
    localStorage.removeItem('mywallet_user');
    localStorage.removeItem('mywallet_email');
    showToast('Logged out successfully.');

    // Clear dynamic states
    transactions = [];
    updateStats();
    filterAndRender();

    showLandingPage();
}
