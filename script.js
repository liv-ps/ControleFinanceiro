// Estado inicial
let currentDate = new Date();
let currentTab = 'fixos';

const tabNames = {
  fixos: 'Gastos Fixos',
  variaveis: 'Gastos Variáveis',
  dividas: 'Dívidas',
  entradas: 'Entradas'
};

// Carregar dados salvos no navegador
let financeData = JSON.parse(localStorage.getItem('financeApp_data')) || {};

function getMonthKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

function formatCurrency(value) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function ensureMonthData(key) {
  if (!financeData[key]) {
    financeData[key] = {
      fixos: [],
      variaveis: [],
      dividas: [],
      entradas: []
    };
  }
}

function saveData() {
  localStorage.setItem('financeApp_data', JSON.stringify(financeData));
}

// Atualiza apenas os totais sem recriar os campos enquanto você digita
function updateTotalsOnly() {
  const monthKey = getMonthKey(currentDate);
  ensureMonthData(monthKey);
  const monthData = financeData[monthKey];

  const sumFixos = monthData.fixos.reduce((acc, item) => acc + (parseFloat(item.amount) || 0), 0);
  const sumVariaveis = monthData.variaveis.reduce((acc, item) => acc + (parseFloat(item.amount) || 0), 0);
  const sumDividas = monthData.dividas.reduce((acc, item) => acc + (parseFloat(item.amount) || 0), 0);
  const sumEntradas = monthData.entradas.reduce((acc, item) => acc + (parseFloat(item.amount) || 0), 0);

  const totals = {
    fixos: sumFixos,
    variaveis: sumVariaveis,
    dividas: sumDividas,
    entradas: sumEntradas
  };

  document.getElementById('tab-title').textContent = `Total em ${tabNames[currentTab]}:`;
  document.getElementById('tab-total').textContent = formatCurrency(totals[currentTab]);

  const finalBalance = sumEntradas - (sumFixos + sumVariaveis + sumDividas);
  const balanceEl = document.getElementById('final-balance');
  balanceEl.textContent = formatCurrency(finalBalance);
  balanceEl.className = finalBalance >= 0 ? 'positive' : 'negative';
}

// Atualizar toda a interface
function renderApp() {
  const monthKey = getMonthKey(currentDate);
  ensureMonthData(monthKey);
  const monthData = financeData[monthKey];

  const monthText = currentDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  document.getElementById('current-month-display').textContent = monthText;

  updateTotalsOnly();

  const listEl = document.getElementById('items-list');
  listEl.innerHTML = '';

  const currentItems = monthData[currentTab];
  if (currentItems.length === 0) {
    listEl.innerHTML = '<p class="empty-msg">Nenhum lançamento nesta aba.</p>';
    return;
  }

  currentItems.forEach((item, index) => {
    const li = document.createElement('li');

    // Campo separado para o Nome
    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.className = 'inline-name-input';
    nameInput.placeholder = 'Nome do lançamento...';
    nameInput.value = item.desc || '';
    nameInput.addEventListener('input', (e) => {
      financeData[monthKey][currentTab][index].desc = e.target.value;
      saveData();
    });

    // Campo separado para o Valor
    const amountWrapper = document.createElement('div');
    amountWrapper.className = 'inline-amount-wrapper';
    amountWrapper.innerHTML = '<span>R$</span>';

    const amountInput = document.createElement('input');
    amountInput.type = 'number';
    amountInput.step = '0.01';
    amountInput.min = '0';
    amountInput.className = 'inline-amount-input';
    amountInput.placeholder = '0,00';
    amountInput.value = item.amount > 0 ? item.amount : '';
    amountInput.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value);
      financeData[monthKey][currentTab][index].amount = isNaN(val) ? 0 : val;
      saveData();
      updateTotalsOnly();
    });

    amountWrapper.appendChild(amountInput);
    li.appendChild(nameInput);
    li.appendChild(amountWrapper);
    listEl.appendChild(li);
  });
}

// Navegação entre meses
document.getElementById('prev-month').addEventListener('click', () => {
  currentDate.setMonth(currentDate.getMonth() - 1);
  renderApp();
});

document.getElementById('next-month').addEventListener('click', () => {
  currentDate.setMonth(currentDate.getMonth() + 1);
  renderApp();
});

// Troca de abas
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentTab = btn.dataset.tab;
    renderApp();
  });
});

// Modal de Adicionar (+)
const addModal = document.getElementById('add-modal');
document.getElementById('add-btn').addEventListener('click', () => {
  document.getElementById('item-category').value = currentTab;
  addModal.classList.remove('hidden');
});

document.getElementById('close-add-modal').addEventListener('click', () => {
  addModal.classList.add('hidden');
});

document.getElementById('add-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const category = document.getElementById('item-category').value;
  const desc = document.getElementById('item-desc').value.trim();
  const rawAmount = parseFloat(document.getElementById('item-amount').value);
  const amount = isNaN(rawAmount) ? 0 : rawAmount;

  // Permite adicionar mesmo se só o nome ou só o valor foi preenchido
  if (!desc && amount === 0) {
    alert('Preencha pelo menos o nome ou o valor.');
    return;
  }

  const monthKey = getMonthKey(currentDate);
  ensureMonthData(monthKey);

  financeData[monthKey][category].push({
    id: Date.now(),
    desc,
    amount
  });

  saveData();
  e.target.reset();
  addModal.classList.add('hidden');
  renderApp();
});

// Menu de 3 pontos
const menuBtn = document.getElementById('menu-btn');
const dropdown = document.getElementById('dropdown-menu');

menuBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  dropdown.classList.toggle('hidden');
});

document.addEventListener('click', () => {
  dropdown.classList.add('hidden');
});

// Apagar mês inteiro
document.getElementById('btn-clear-month').addEventListener('click', () => {
  const monthText = document.getElementById('current-month-display').textContent;
  if (confirm(`Tem certeza que deseja apagar TODOS os dados de ${monthText}?`)) {
    const monthKey = getMonthKey(currentDate);
    delete financeData[monthKey];
    saveData();
    renderApp();
  }
});

// Modal para apagar valores individuais
const deleteModal = document.getElementById('delete-modal');
document.getElementById('btn-manage-items').addEventListener('click', () => {
  openDeleteModal();
});

document.getElementById('close-delete-modal').addEventListener('click', () => {
  deleteModal.classList.add('hidden');
});

function openDeleteModal() {
  const monthKey = getMonthKey(currentDate);
  ensureMonthData(monthKey);
  const monthData = financeData[monthKey];
  const deleteListEl = document.getElementById('delete-items-list');
  deleteListEl.innerHTML = '';

  let hasItems = false;

  Object.keys(tabNames).forEach(catKey => {
    monthData[catKey].forEach((item, index) => {
      hasItems = true;
      const itemName = item.desc ? item.desc : '(Sem nome)';
      const li = document.createElement('li');
      li.innerHTML = `
        <div>
          <strong>[${tabNames[catKey]}]</strong> ${itemName} - ${formatCurrency(item.amount || 0)}
        </div>
        <button class="delete-item-btn" data-cat="${catKey}" data-index="${index}">Apagar</button>
      `;
      deleteListEl.appendChild(li);
    });
  });

  if (!hasItems) {
    deleteListEl.innerHTML = '<p class="empty-msg">Nenhum valor cadastrado neste mês.</p>';
  }

  document.querySelectorAll('.delete-item-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.cat;
      const idx = parseInt(btn.dataset.index);
      financeData[monthKey][cat].splice(idx, 1);
      saveData();
      renderApp();
      openDeleteModal();
    });
  });

  deleteModal.classList.remove('hidden');
}

// Inicializar app
renderApp();