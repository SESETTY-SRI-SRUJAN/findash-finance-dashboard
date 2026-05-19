let transactions = JSON.parse(localStorage.getItem('transactions')) || [];
let goals = JSON.parse(localStorage.getItem('goals')) || [];
const monthlyBudget = 2000;

const balanceEl = document.getElementById('total-balance');
const incomeEl = document.getElementById('total-income');
const expenseEl = document.getElementById('total-expense');
const form = document.getElementById('transaction-form');
const listEl = document.getElementById('transaction-list');
const themeSwitch = document.getElementById('theme-switch');
const filterBtns = document.querySelectorAll('.filter-btn');

const budgetSpentEl = document.getElementById('budget-spent');
const budgetProgressEl = document.getElementById('budget-progress');

let notifications = JSON.parse(localStorage.getItem('notifications')) || [
    { id: 1, message: "Welcome to FinDash!", read: false }
];

const notifBtn = document.getElementById('notification-btn');
const notifDropdown = document.getElementById('notification-dropdown');
const notifBadge = document.getElementById('notification-badge');
const notifList = document.getElementById('notification-list');
const clearNotifsBtn = document.getElementById('clear-notifications');

let mainChart;
let trendChartInstance;
let detailedCategoryChartInstance;

const navItems = document.querySelectorAll('.nav-item[data-target]');
const viewSections = document.querySelectorAll('.view-section');

navItems.forEach(item => {
    item.addEventListener('click', (e) => {
        e.preventDefault();

        document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));

        item.classList.add('active');

        viewSections.forEach(view => view.classList.add('hidden'));

        const targetId = item.getAttribute('data-target');

        document.getElementById(targetId).classList.remove('hidden');

        const headerTitle = document.querySelector('.welcome-text h1');
        const headerDesc = document.querySelector('.welcome-text p');

        if (targetId === 'analytics-view') {
            headerTitle.innerText = 'Analytics & Reports';
            headerDesc.innerText = 'Detailed breakdown of your finances';
            initAnalytics();
        } else if (targetId === 'goals-view') {
            headerTitle.innerText = 'Savings Goals';
            headerDesc.innerText = 'Track and manage your financial goals';
            renderGoals();
        } else {
            headerTitle.innerText = 'Dashboard';
            headerDesc.innerText = "Welcome back, here's your financial overview";
        }
    });
});

function formatMoney(amount) {
    return '$' + parseFloat(amount).toFixed(2);
}

function updateValues() {
    const amounts = transactions.map(t => t.type === 'income' ? t.amount : -t.amount);

    const total = amounts.reduce((acc, item) => (acc += item), 0).toFixed(2);

    const income = amounts
        .filter(item => item > 0)
        .reduce((acc, item) => (acc += item), 0)
        .toFixed(2);

    const expense = (
        amounts
            .filter(item => item < 0)
            .reduce((acc, item) => (acc += item), 0) * -1
    ).toFixed(2);

    animateValue(balanceEl, 0, total, 500);
    animateValue(incomeEl, 0, income, 500);
    animateValue(expenseEl, 0, expense, 500);

    budgetSpentEl.innerText = formatMoney(expense);

    const progressPercent = Math.min((expense / monthlyBudget) * 100, 100);

    budgetProgressEl.style.width = `${progressPercent}%`;

    if (progressPercent > 90) {
        budgetProgressEl.style.backgroundColor = 'var(--danger)';
    } else if (progressPercent > 70) {
        budgetProgressEl.style.backgroundColor = '#f59e0b';
    } else {
        budgetProgressEl.style.backgroundColor = 'var(--accent)';
    }
}

function animateValue(obj, start, end, duration) {
    let startTimestamp = null;

    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;

        const progress = Math.min((timestamp - startTimestamp) / duration, 1);

        obj.innerHTML = formatMoney((progress * (end - start) + start));

        if (progress < 1) {
            window.requestAnimationFrame(step);
        }
    };

    window.requestAnimationFrame(step);
}

function addTransactionDOM(transaction) {
    const sign = transaction.type === 'income' ? '+' : '-';

    const row = document.createElement('tr');

    row.style.animation = 'fadeIn 0.3s ease-out';

    row.innerHTML = `
        <td>${transaction.title}</td>
        <td>${transaction.category}</td>
        <td>${transaction.date}</td>
        <td class="${transaction.type === 'income' ? 'amt-income' : 'amt-expense'}">
            ${sign}${formatMoney(transaction.amount)}
        </td>
        <td>
            <button class="delete-btn" onclick="removeTransaction(${transaction.id})">
                <i class="fa-solid fa-trash"></i>
            </button>
        </td>
    `;

    listEl.appendChild(row);
}

window.removeTransaction = function (id) {
    transactions = transactions.filter(t => t.id !== id);

    updateLocalStorage();

    init();
};

form.addEventListener('submit', (e) => {
    e.preventDefault();

    const title = document.getElementById('t-title').value;
    const amount = +document.getElementById('t-amount').value;
    const type = document.getElementById('t-type').value;
    const category = document.getElementById('t-category').value;

    if (title.trim() === '' || isNaN(amount) || amount <= 0 || category === '') {
        alert('Please enter valid data');
        return;
    }

    const transaction = {
        id: generateID(),
        title,
        amount,
        type,
        category,
        date: new Date().toISOString().split('T')[0]
    };

    transactions.push(transaction);

    updateLocalStorage();

    addNotification(`Added ${type === 'income' ? '+' : '-'}${formatMoney(amount)} for ${title}`);

    init();

    form.reset();
});

function generateID() {
    return Math.floor(Math.random() * 100000000);
}

function updateLocalStorage() {
    localStorage.setItem('transactions', JSON.stringify(transactions));
}

function initChart() {
    const ctx = document.getElementById('mainChart').getContext('2d');

    const expenseData = transactions.filter(t => t.type === 'expense');

    const categories = {};

    expenseData.forEach(t => {
        categories[t.category] = (categories[t.category] || 0) + t.amount;
    });

    const labels = Object.keys(categories).length
        ? Object.keys(categories)
        : ['No Data'];

    const data = Object.values(categories).length
        ? Object.values(categories)
        : [1];

    if (mainChart) {
        mainChart.destroy();
    }

    const isDark = document.body.classList.contains('dark-theme');

    const textColor = isDark ? '#f8fafc' : '#0f172a';

    mainChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels,
            datasets: [{
                data,
                backgroundColor: [
                    '#3b82f6',
                    '#22c55e',
                    '#ef4444',
                    '#f59e0b',
                    '#8b5cf6',
                    '#ec4899'
                ],
                borderWidth: 0,
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'right',
                    labels: { color: textColor }
                }
            },
            cutout: '70%'
        }
    });
}

function initAnalytics() {
    const isDark = document.body.classList.contains('dark-theme');

    const textColor = isDark ? '#f8fafc' : '#0f172a';

    const gridColor = isDark
        ? 'rgba(255, 255, 255, 0.1)'
        : 'rgba(0, 0, 0, 0.1)';

    const trendCtx = document.getElementById('trendChart').getContext('2d');

    const dateMap = {};

    transactions.forEach(t => {
        if (!dateMap[t.date]) {
            dateMap[t.date] = { income: 0, expense: 0 };
        }

        dateMap[t.date][t.type] += t.amount;
    });

    const sortedDates = Object.keys(dateMap).sort(
        (a, b) => new Date(a) - new Date(b)
    );

    const incomeData = sortedDates.map(date => dateMap[date].income);

    const expenseData = sortedDates.map(date => dateMap[date].expense);

    if (trendChartInstance) trendChartInstance.destroy();

    trendChartInstance = new Chart(trendCtx, {
        type: 'bar',
        data: {
            labels: sortedDates.length ? sortedDates : ['No Data'],
            datasets: [
                {
                    label: 'Income',
                    data: incomeData.length ? incomeData : [0],
                    backgroundColor: '#22c55e',
                    borderRadius: 4,
                    maxBarThickness: 60
                },
                {
                    label: 'Expense',
                    data: expenseData.length ? expenseData : [0],
                    backgroundColor: '#ef4444',
                    borderRadius: 4,
                    maxBarThickness: 60
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    grid: { color: gridColor },
                    ticks: { color: textColor }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: textColor }
                }
            },
            plugins: {
                legend: {
                    labels: { color: textColor }
                }
            }
        }
    });

    const detailedCtx = document.getElementById('detailedCategoryChart').getContext('2d');

    const expenseTrans = transactions.filter(t => t.type === 'expense');

    const catMap = {};

    expenseTrans.forEach(t => {
        catMap[t.category] = (catMap[t.category] || 0) + t.amount;
    });

    const catLabels = Object.keys(catMap).length
        ? Object.keys(catMap)
        : ['No Data'];

    const catData = Object.values(catMap).length
        ? Object.values(catMap)
        : [1];

    const colors = [
        '#3b82f6',
        '#22c55e',
        '#ef4444',
        '#f59e0b',
        '#8b5cf6',
        '#ec4899'
    ];

    if (detailedCategoryChartInstance) {
        detailedCategoryChartInstance.destroy();
    }

    detailedCategoryChartInstance = new Chart(detailedCtx, {
        type: 'doughnut',
        data: {
            labels: catLabels,
            datasets: [{
                data: catData,
                backgroundColor: colors,
                borderWidth: 0,
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: textColor }
                }
            },
            cutout: '60%'
        }
    });

    const progressList = document.getElementById('category-progress-list');

    progressList.innerHTML = '';

    if (Object.keys(catMap).length === 0) {
        progressList.innerHTML =
            '<p style="color: var(--text-muted)">No expenses yet.</p>';
    } else {
        const sortedCats = Object.entries(catMap).sort((a, b) => b[1] - a[1]);

        const maxAmount = sortedCats[0][1];

        sortedCats.forEach(([cat, amount], index) => {
            const percent = (amount / maxAmount) * 100;

            const color = colors[index % colors.length];

            const itemHTML = `
                <div class="category-item">
                    <div class="category-item-header">
                        <span>${cat}</span>
                        <span>${formatMoney(amount)}</span>
                    </div>
                    <div class="category-progress-bg">
                        <div class="category-progress-fill" style="width: ${percent}%; background-color: ${color}"></div>
                    </div>
                </div>
            `;

            progressList.insertAdjacentHTML('beforeend', itemHTML);
        });
    }
}

filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));

        btn.classList.add('active');

        const filter = btn.dataset.filter;

        renderList(filter);
    });
});

function renderList(filter = 'all') {
    listEl.innerHTML = '';

    const filtered = filter === 'all'
        ? transactions
        : transactions.filter(t => t.type === filter);

    filtered.sort((a, b) => new Date(b.date) - new Date(a.date));

    filtered.slice(0, 5).forEach(addTransactionDOM);
}

themeSwitch.addEventListener('change', () => {
    if (themeSwitch.checked) {
        document.body.classList.add('dark-theme');
        document.body.classList.remove('light-theme');
    } else {
        document.body.classList.remove('dark-theme');
        document.body.classList.add('light-theme');
    }

    initChart();

    if (!document.getElementById('analytics-view').classList.contains('hidden')) {
        initAnalytics();
    }
});

function init() {
    renderList('all');

    updateValues();

    initChart();

    renderNotifications();
}

function renderNotifications() {
    notifList.innerHTML = '';

    const unreadCount = notifications.filter(n => !n.read).length;

    if (unreadCount > 0) {
        notifBadge.classList.add('active');
    } else {
        notifBadge.classList.remove('active');
    }

    if (notifications.length === 0) {
        notifList.innerHTML =
            '<div class="notification-item empty">No new notifications</div>';

        return;
    }

    [...notifications].reverse().forEach(n => {
        const item = document.createElement('div');

        item.className = 'notification-item';

        item.innerText = n.message;

        notifList.appendChild(item);
    });
}

function addNotification(message) {
    notifications.push({
        id: generateID(),
        message,
        read: false
    });

    localStorage.setItem('notifications', JSON.stringify(notifications));

    renderNotifications();
}

notifBtn.addEventListener('click', (e) => {
    if (e.target.closest('#notification-dropdown')) return;

    notifDropdown.classList.toggle('hidden');

    if (!notifDropdown.classList.contains('hidden')) {
        notifications.forEach(n => n.read = true);

        localStorage.setItem('notifications', JSON.stringify(notifications));

        notifBadge.classList.remove('active');
    }
});

document.addEventListener('click', (e) => {
    if (!notifBtn.contains(e.target)) {
        notifDropdown.classList.add('hidden');
    }
});

clearNotifsBtn.addEventListener('click', () => {
    notifications = [];

    localStorage.setItem('notifications', JSON.stringify(notifications));

    renderNotifications();
});

const goalForm = document.getElementById('goal-form');

const goalsGrid = document.getElementById('goals-grid');

if (goalForm) {
    goalForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const name = document.getElementById('g-name').value;

        const target = +document.getElementById('g-target').value;

        const saved = +document.getElementById('g-saved').value || 0;

        if (name.trim() === '' || isNaN(target) || target <= 0) {
            alert('Please enter valid goal details');
            return;
        }

        const newGoal = {
            id: generateID(),
            name,
            target,
            saved
        };

        goals.push(newGoal);

        updateGoalsStorage();

        renderGoals();

        addNotification(`Created new goal: ${name}`);

        goalForm.reset();
    });
}

function updateGoalsStorage() {
    localStorage.setItem('goals', JSON.stringify(goals));
}

function renderGoals() {
    if (!goalsGrid) return;

    goalsGrid.innerHTML = '';

    if (goals.length === 0) {
        goalsGrid.innerHTML =
            '<p style="color: var(--text-muted); padding: 20px; grid-column: 1 / -1;">No goals set yet. Create one above!</p>';

        return;
    }

    goals.forEach(goal => {
        const percent = Math.min((goal.saved / goal.target) * 100, 100);

        const card = document.createElement('div');

        card.className = 'goal-card glass-panel';

        card.innerHTML = `
            <div class="goal-card-header">
                <h3>${goal.name}</h3>
                <div class="goal-actions">
                    <button class="btn-delete" onclick="deleteGoal(${goal.id})">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
            </div>

            <div class="goal-amounts">
                <span class="saved">${formatMoney(goal.saved)}</span>
                <span class="target">Goal: ${formatMoney(goal.target)}</span>
            </div>

            <div class="progress-bar-container">
                <div class="progress-bar" style="width: ${percent}%; background-color: ${percent >= 100 ? 'var(--success)' : 'var(--accent)'}"></div>
            </div>

            <button class="goal-btn" onclick="contributeToGoal(${goal.id})">
                Add Funds
            </button>
        `;

        goalsGrid.appendChild(card);
    });
}

window.deleteGoal = function (id) {
    goals = goals.filter(g => g.id !== id);

    updateGoalsStorage();

    renderGoals();

    addNotification('Goal deleted');
};

window.contributeToGoal = function (id) {
    const amountStr = prompt("How much would you like to add to this goal?");

    if (amountStr === null) return;

    const amount = parseFloat(amountStr);

    if (isNaN(amount) || amount <= 0) {
        alert("Please enter a valid positive number.");
        return;
    }

    const goalIndex = goals.findIndex(g => g.id === id);

    if (goalIndex !== -1) {
        goals[goalIndex].saved += amount;

        updateGoalsStorage();

        renderGoals();

        addNotification(
            `Added ${formatMoney(amount)} to ${goals[goalIndex].name}`
        );
    }
};

init();