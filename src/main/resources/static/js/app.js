// Global Variables
let transactions = [];
let cashflowChart = null;
let categoryChart = null;

const API_BASE_URL = '/api/transactions';

// DOM Elements
const totalBalanceEl = document.getElementById('total-balance');
const totalIncomeEl = document.getElementById('total-income');
const totalExpenseEl = document.getElementById('total-expense');
const incomeCountEl = document.getElementById('income-count');
const expenseCountEl = document.getElementById('expense-count');
const transactionsBody = document.getElementById('transactions-body');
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

// App Initialization
document.addEventListener('DOMContentLoaded', () => {
    // Initialize Lucide Icons
    lucide.createIcons();
    
    // Set default date to today
    formDate.value = new Date().toISOString().split('T')[0];
    
    // Check session on load
    const user = getCurrentUser();
    if (user) {
        showDashboard();
        fetchTransactions();
    } else {
        showLandingPage();
    }
    
    // Event Listeners
    addTransactionBtn.addEventListener('click', () => openModal(false));
    modalCloseBtn.addEventListener('click', closeModal);
    formCancelBtn.addEventListener('click', closeModal);
    transactionForm.addEventListener('submit', handleFormSubmit);
    
    // Filters Event Listeners
    searchInput.addEventListener('input', filterAndRender);
    typeFilter.addEventListener('change', filterAndRender);
    categoryFilter.addEventListener('change', filterAndRender);
    
    // Category Select Grouping Update
    typeIncomeRadio.addEventListener('change', updateFormCategoryOptions);
    typeExpenseRadio.addEventListener('change', updateFormCategoryOptions);

    // Welcome Page Toggle Listeners
    document.querySelectorAll('.launch-dashboard-btn').forEach(btn => {
        btn.addEventListener('click', showDashboard);
    });
    document.getElementById('nav-home-btn').addEventListener('click', showLandingPage);
    document.getElementById('nav-dashboard-btn').addEventListener('click', showDashboard);
    document.getElementById('sidebar-brand-btn').addEventListener('click', showLandingPage);
    document.getElementById('mobile-brand-btn').addEventListener('click', showLandingPage);

    // Auth Form & Link Listeners
    document.getElementById('login-form').addEventListener('submit', handleLogin);
    document.getElementById('register-form').addEventListener('submit', handleRegister);
    document.getElementById('go-to-register-btn').addEventListener('click', showRegisterView);
    document.getElementById('go-to-login-btn').addEventListener('click', showLoginView);
    document.getElementById('nav-logout-btn').addEventListener('click', handleLogout);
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

// Fetch Transactions from API
async function fetchTransactions() {
    const user = getCurrentUser();
    if (!user) return;
    
    try {
        const response = await fetch(`${API_BASE_URL}?username=${encodeURIComponent(user)}`);
        if (!response.ok) throw new Error('Failed to fetch transactions.');
        transactions = await response.json();
        
        // Sort transactions by date descending
        transactions.sort((a, b) => new Date(b.date) - new Date(a.date));
        
        updateStats();
        filterAndRender();
        initCharts();
    } catch (error) {
        console.error('Error fetching transactions:', error);
        showToast('Error loading transactions. Make sure database is running.', 'error');
    }
}

// Update Dashboard Statistics Cards
function updateStats() {
    let balance = 0;
    let income = 0;
    let expense = 0;
    let incCount = 0;
    let expCount = 0;
    
    transactions.forEach(t => {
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
    
    const filtered = transactions.filter(t => {
        const matchesSearch = t.description.toLowerCase().includes(searchVal);
        const matchesType = typeVal === 'ALL' || t.type === typeVal;
        const matchesCategory = catVal === 'ALL' || t.category === catVal;
        return matchesSearch && matchesType && matchesCategory;
    });
    
    renderTransactions(filtered);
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
    
    const id = formId.value;
    const type = typeIncomeRadio.checked ? 'INCOME' : 'EXPENSE';
    const user = getCurrentUser();
    if (!user) {
        showToast('Please login first.', 'error');
        return;
    }
    
    const payload = {
        description: formDescription.value.trim(),
        amount: parseFloat(formAmount.value),
        type: type,
        category: formCategory.value,
        date: formDate.value,
        username: user
    };
    
    const isEdit = id !== '';
    const url = isEdit ? `${API_BASE_URL}/${id}` : API_BASE_URL;
    const method = isEdit ? 'PUT' : 'POST';
    
    try {
        const response = await fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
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
window.editTransaction = function(id) {
    const t = transactions.find(item => item.id === id);
    if (t) openModal(true, t);
};

// Trigger Delete
window.deleteTransaction = async function(id) {
    if (confirm('Are you sure you want to delete this transaction?')) {
        try {
            const response = await fetch(`${API_BASE_URL}/${id}`, {
                method: 'DELETE'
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
function initCharts() {
    // 1. Expense Categories Breakdown
    const expenseCategories = {};
    transactions.filter(t => t.type === 'EXPENSE').forEach(t => {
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
        categoryCtx.clearRect(0,0, 300, 300);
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
                            label: function(context) {
                                return ` Rs. ${context.raw.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
                            }
                        }
                    }
                },
                cutout: '68%'
            }
        });
    }
    
    // 2. Cashflow Trend (Sort Chronologically for Trend)
    const sortedChron = [...transactions].reverse();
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
                        callback: function(value) {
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

// Page View Toggle Functions
function showDashboard(e) {
    if (e) e.preventDefault();
    
    const user = getCurrentUser();
    if (!user) {
        showLoginView();
        return;
    }
    
    hideAllViews();
    document.getElementById('dashboard-view').className = 'app-container view-active';
    document.getElementById('dashboard-user-greeting').textContent = `Welcome back, ${user}`;
    
    // Active navigation class toggle
    document.getElementById('nav-home-btn').classList.remove('active');
    document.getElementById('nav-dashboard-btn').classList.add('active');
    
    // Render/re-adjust charts dynamically
    setTimeout(() => {
        initCharts();
    }, 100);
}

function showLandingPage(e) {
    if (e) e.preventDefault();
    hideAllViews();
    document.getElementById('landing-view').className = 'view-active';
    
    // Active navigation class toggle
    document.getElementById('nav-dashboard-btn').classList.remove('active');
    document.getElementById('nav-home-btn').classList.add('active');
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
    const usernameInput = document.getElementById('login-username').value.trim();
    const passwordInput = document.getElementById('login-password').value;
    
    try {
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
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
        
        showDashboard();
        fetchTransactions();
    } catch (error) {
        console.error('Error logging in:', error);
        showToast(error.message || 'Login failed. Please try again.', 'error');
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const usernameInput = document.getElementById('register-username').value.trim();
    const emailInput = document.getElementById('register-email').value.trim();
    const passwordInput = document.getElementById('register-password').value;
    const confirmInput = document.getElementById('register-confirm').value;
    
    if (passwordInput.length < 6) {
        showToast('Password must be at least 6 characters.', 'error');
        return;
    }
    
    if (passwordInput !== confirmInput) {
        showToast('Passwords do not match.', 'error');
        return;
    }
    
    try {
        const response = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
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

function handleLogout(e) {
    if (e) e.preventDefault();
    localStorage.removeItem('mywallet_user');
    localStorage.removeItem('mywallet_email');
    showToast('Logged out successfully.');
    
    // Clear dynamic states
    transactions = [];
    updateStats();
    filterAndRender();
    
    showLandingPage();
}
