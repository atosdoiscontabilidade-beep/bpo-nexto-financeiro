// app.js
// Arquivo principal da aplicação BPO Financeiro

import { 
    db, 
    auth, 
    getUserCollection, 
    initializeApp as initFirebase,
    Timestamp 
} from './firebase-config.js';

import { 
    collection, 
    doc, 
    getDocs, 
    setDoc, 
    addDoc,
    updateDoc,
    deleteDoc, 
    onSnapshot,
    query,
    where,
    orderBy 
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// Variáveis globais
let currentUser = null;
let currentFilters = {
    month: 'todos',
    year: '2024',
    type: 'real',
    bank: 'todos'
};

// Dados em cache
let transactionsData = [];
let categoriesData = {};
let banksData = [];

// Elementos DOM
const elements = {
    // Cards do dashboard
    receitasTotais: document.getElementById('receitas-totais'),
    despesasTotais: document.getElementById('despesas-totais'),
    saldo: document.getElementById('saldo'),
    margemBruta: document.getElementById('margem-bruta'),
    roi: document.getElementById('roi'),
    ticketMedio: document.getElementById('ticket-medio'),
    
    // Filtros
    geralMonthSelect: document.getElementById('geral-month-select'),
    geralYearSelect: document.getElementById('geral-year-select'),
    geralBankSelect: document.getElementById('geral-bank-select'),
    geralTypeSelect: document.getElementById('geral-type-select'),
    
    // Tabelas
    cashFlowTableBody: document.getElementById('cash-flow-table-body'),
    
    // Outros
    userId: document.getElementById('user-id'),
    appId: document.getElementById('app-id')
};

// Função para formatar valores monetários
function formatCurrency(value) {
    return new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    }).format(value);
}

// Função para formatar percentual
function formatPercentage(value) {
    return `${value.toFixed(1)}%`;
}

// Função para calcular métricas do dashboard
function calculateDashboardMetrics(transactions) {
    const filteredTransactions = filterTransactions(transactions);
    
    let receitas = 0;
    let despesas = 0;
    let custos = 0;
    let totalTransactions = 0;
    
    filteredTransactions.forEach(transaction => {
        const value = parseFloat(transaction.value) || 0;
        totalTransactions++;
        
        switch (transaction.type) {
            case 'receita':
                receitas += value;
                break;
            case 'despesa':
                despesas += value;
                break;
            case 'custo':
                custos += value;
                break;
        }
    });
    
    const saldo = receitas - despesas - custos;
    const margemBruta = receitas > 0 ? ((receitas - custos) / receitas) * 100 : 0;
    const roi = (custos + despesas) > 0 ? (saldo / (custos + despesas)) * 100 : 0;
    const ticketMedio = totalTransactions > 0 ? receitas / totalTransactions : 0;
    
    return {
        receitas,
        despesas: despesas + custos,
        saldo,
        margemBruta,
        roi,
        ticketMedio
    };
}

// Função para filtrar transações
function filterTransactions(transactions) {
    return transactions.filter(transaction => {
        // Filtro por mês
        if (currentFilters.month !== 'todos') {
            const transactionMonth = new Date(transaction.date).getMonth();
            const filterMonth = getMonthNumber(currentFilters.month);
            if (transactionMonth !== filterMonth) return false;
        }
        
        // Filtro por ano
        if (currentFilters.year !== 'todos') {
            const transactionYear = new Date(transaction.date).getFullYear().toString();
            if (transactionYear !== currentFilters.year) return false;
        }
        
        // Filtro por banco
        if (currentFilters.bank !== 'todos') {
            if (transaction.bank !== currentFilters.bank) return false;
        }
        
        // Filtro por tipo (real/orçado)
        if (transaction.budgetType !== currentFilters.type) return false;
        
        return true;
    });
}

// Função para converter nome do mês para número
function getMonthNumber(monthName) {
    const months = {
        'jan': 0, 'fev': 1, 'mar': 2, 'abr': 3,
        'mai': 4, 'jun': 5, 'jul': 6, 'ago': 7,
        'set': 8, 'out': 9, 'nov': 10, 'dez': 11
    };
    return months[monthName];
}

// Função para atualizar cards do dashboard
function updateDashboardCards() {
    const metrics = calculateDashboardMetrics(transactionsData);
    
    if (elements.receitasTotais) {
        elements.receitasTotais.textContent = formatCurrency(metrics.receitas);
        elements.receitasTotais.parentElement.classList.remove('bg-green-500', 'bg-red-500', 'bg-gray-500');
        elements.receitasTotais.parentElement.classList.add(
            metrics.receitas > 0 ? 'bg-green-500' : 'bg-gray-500'
        );
    }
    
    if (elements.despesasTotais) {
        elements.despesasTotais.textContent = formatCurrency(metrics.despesas);
        elements.despesasTotais.parentElement.classList.remove('bg-green-500', 'bg-red-500', 'bg-gray-500');
        elements.despesasTotais.parentElement.classList.add(
            metrics.despesas > 0 ? 'bg-red-500' : 'bg-gray-500'
        );
    }
    
    if (elements.saldo) {
        elements.saldo.textContent = formatCurrency(metrics.saldo);
        elements.saldo.parentElement.classList.remove('bg-blue-500', 'bg-red-500', 'bg-green-500');
        elements.saldo.parentElement.classList.add(
            metrics.saldo > 0 ? 'bg-green-500' : metrics.saldo < 0 ? 'bg-red-500' : 'bg-blue-500'
        );
    }
    
    if (elements.margemBruta) {
        elements.margemBruta.textContent = formatPercentage(metrics.margemBruta);
        elements.margemBruta.parentElement.classList.remove('bg-purple-500', 'bg-red-500', 'bg-green-500');
        elements.margemBruta.parentElement.classList.add(
            metrics.margemBruta > 20 ? 'bg-green-500' : metrics.margemBruta > 10 ? 'bg-purple-500' : 'bg-red-500'
        );
    }
    
    if (elements.roi) {
        elements.roi.textContent = formatPercentage(metrics.roi);
        elements.roi.parentElement.classList.remove('bg-yellow-500', 'bg-red-500', 'bg-green-500');
        elements.roi.parentElement.classList.add(
            metrics.roi > 15 ? 'bg-green-500' : metrics.roi > 5 ? 'bg-yellow-500' : 'bg-red-500'
        );
    }
    
    if (elements.ticketMedio) {
        elements.ticketMedio.textContent = formatCurrency(metrics.ticketMedio);
    }
}

// Função para gerar dados de exemplo (para demonstração)
async function generateSampleData() {
    try {
        const transactionsRef = getUserCollection('transactions');
        
        const sampleTransactions = [
            {
                date: '2024-01-15',
                description: 'Venda de Produtos',
                value: 15000,
                type: 'receita',
                category: 'vendas',
                subcategory: 'vendas_produtos',
                bank: 'banco1',
                budgetType: 'real'
            },
            {
                date: '2024-01-20',
                description: 'Salários',
                value: 8000,
                type: 'despesa',
                category: 'folha_pagamento',
                subcategory: 'salarios',
                bank: 'banco1',
                budgetType: 'real'
            },
            {
                date: '2024-02-10',
                description: 'Consultoria',
                value: 5000,
                type: 'receita',
                category: 'servicos',
                subcategory: 'consultoria',
                bank: 'banco2',
                budgetType: 'real'
            },
            {
                date: '2024-02-15',
                description: 'Aluguel da Sede',
                value: 3000,
                type: 'despesa',
                category: 'alugueis',
                subcategory: 'aluguel_sede',
                bank: 'banco1',
                budgetType: 'real'
            }
        ];
        
        for (const transaction of sampleTransactions) {
            await addDoc(transactionsRef, {
                ...transaction,
                createdAt: Timestamp.now()
            });
        }
        
        console.log('Dados de exemplo criados');
    } catch (error) {
        console.error('Erro ao criar dados de exemplo:', error);
    }
}

// Função para carregar dados do Firebase
async function loadData() {
    try {
        // Carregar transações
        const transactionsRef = getUserCollection('transactions');
        const transactionsSnapshot = await getDocs(transactionsRef);
        transactionsData = transactionsSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
        
        // Carregar bancos
        const banksRef = getUserCollection('banks');
        const banksSnapshot = await getDocs(banksRef);
        banksData = banksSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
        
        // Atualizar interface
        updateDashboardCards();
        updateBankFilters();
        
        console.log('Dados carregados:', { 
            transactions: transactionsData.length, 
            banks: banksData.length 
        });
        
    } catch (error) {
        console.error('Erro ao carregar dados:', error);
    }
}

// Função para atualizar filtros de banco
function updateBankFilters() {
    const bankSelects = [elements.geralBankSelect];
    
    bankSelects.forEach(select => {
        if (select) {
            // Limpar opções existentes (exceto "Todos os Bancos")
            while (select.children.length > 1) {
                select.removeChild(select.lastChild);
            }
            
            // Adicionar bancos
            banksData.forEach(bank => {
                const option = document.createElement('option');
                option.value = bank.id;
                option.textContent = bank.name;
                select.appendChild(option);
            });
        }
    });
}

// Função para configurar listeners de eventos
function setupEventListeners() {
    // Filtros do dashboard geral
    if (elements.geralMonthSelect) {
        elements.geralMonthSelect.addEventListener('change', (e) => {
            currentFilters.month = e.target.value;
            updateDashboardCards();
        });
    }
    
    if (elements.geralYearSelect) {
        elements.geralYearSelect.addEventListener('change', (e) => {
            currentFilters.year = e.target.value;
            updateDashboardCards();
        });
    }
    
    if (elements.geralBankSelect) {
        elements.geralBankSelect.addEventListener('change', (e) => {
            currentFilters.bank = e.target.value;
            updateDashboardCards();
        });
    }
    
    if (elements.geralTypeSelect) {
        elements.geralTypeSelect.addEventListener('change', (e) => {
            currentFilters.type = e.target.value;
            updateDashboardCards();
        });
    }
    
    // Navegação entre seções
    const navLinks = document.querySelectorAll('.nav-link');
    const mainContents = document.querySelectorAll('.main-content');
    
    console.log('Configurando navegação:', navLinks.length, 'links encontrados');
    
    navLinks.forEach(link => {
        link.addEventListener('click', (event) => {
            event.preventDefault();
            const targetId = link.dataset.target;
            
            console.log('Navegando para:', targetId);
            
            // Esconder todas as seções
            mainContents.forEach(section => {
                section.classList.add('hidden');
            });
            
            // Mostrar seção selecionada
            const targetSection = document.getElementById(targetId);
            if (targetSection) {
                targetSection.classList.remove('hidden');
                console.log('Seção mostrada:', targetId);
            } else {
                console.error('Seção não encontrada:', targetId);
            }
            
            // Atualizar navegação ativa
            navLinks.forEach(navLink => navLink.classList.remove('active'));
            link.classList.add('active');
        });
    });
    
    // Mostrar seção geral por padrão
    const geralSection = document.getElementById('geral-section');
    if (geralSection) {
        geralSection.classList.remove('hidden');
        console.log('Seção geral mostrada por padrão');
    }
}

// Função de inicialização da aplicação
async function initializeApplication() {
    try {
        // Inicializar Firebase
        currentUser = await initFirebase();
        
        // Atualizar informações do usuário na interface
        if (elements.userId) {
            elements.userId.textContent = currentUser.uid.substring(0, 8) + '...';
        }
        if (elements.appId) {
            elements.appId.textContent = 'BPO-NEXTO';
        }
        
        // Configurar listeners
        setupEventListeners();
        
        // Carregar dados
        await loadData();
        
        // Se não há dados, gerar dados de exemplo
        if (transactionsData.length === 0) {
            await generateSampleData();
            await loadData();
        }
        
        console.log('Aplicação inicializada com sucesso');
        
    } catch (error) {
        console.error('Erro na inicialização da aplicação:', error);
        
        // Fallback: configurar listeners mesmo sem Firebase
        setupEventListeners();
        
        // Mostrar dados de exemplo estáticos
        if (elements.receitasTotais) elements.receitasTotais.textContent = 'R$ 20.000,00';
        if (elements.despesasTotais) elements.despesasTotais.textContent = 'R$ 11.000,00';
        if (elements.saldo) elements.saldo.textContent = 'R$ 9.000,00';
        if (elements.margemBruta) elements.margemBruta.textContent = '25.0%';
        if (elements.roi) elements.roi.textContent = '18.2%';
        if (elements.ticketMedio) elements.ticketMedio.textContent = 'R$ 6.667,00';
    }
}

// Inicializar quando o DOM estiver carregado
document.addEventListener('DOMContentLoaded', initializeApplication);

// Exportar funções para uso em outros módulos
export {
    loadData,
    updateDashboardCards,
    formatCurrency,
    formatPercentage
};

