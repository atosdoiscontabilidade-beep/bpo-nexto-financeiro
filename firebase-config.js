// firebase-config.js
// Configuração e inicialização do Firebase

import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { 
    getAuth, 
    signInAnonymously, 
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signOut 
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { 
    getFirestore, 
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
    orderBy,
    Timestamp 
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// Configuração do Firebase fornecida pelo usuário
const firebaseConfig = {
    apiKey: "AIzaSyBibsObBkYSJJSwk-KEvHOrZw7DBfx0Sps",
    authDomain: "bpo-nexto.firebaseapp.com",
    projectId: "bpo-nexto",
    storageBucket: "bpo-nexto.firebasestorage.app",
    messagingSenderId: "1306457616",
    appId: "1:1306457616:web:331dc424fcbaa954ebbc95",
    measurementId: "G-RT6MMPVL6C"
};

// Inicialização do Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

let currentUser = null;

// Estrutura de dados para categorias (3 níveis)
const defaultCategories = {
    receitas: {
        name: "RECEITAS",
        type: "receita",
        level: 1,
        subcategories: {
            vendas: {
                name: "Vendas",
                level: 2,
                subcategories: {
                    vendas_produtos: { name: "Vendas de Produtos", level: 3 },
                    vendas_servicos: { name: "Vendas de Serviços", level: 3 }
                }
            },
            servicos: {
                name: "Serviços",
                level: 2,
                subcategories: {
                    consultoria: { name: "Consultoria", level: 3 },
                    manutencao: { name: "Manutenção", level: 3 }
                }
            }
        }
    },
    custos: {
        name: "CUSTOS",
        type: "custo",
        level: 1,
        subcategories: {
            compras: {
                name: "Compras",
                level: 2,
                subcategories: {
                    materias_primas: { name: "Matérias Primas", level: 3 },
                    mercadorias: { name: "Mercadorias", level: 3 }
                }
            }
        }
    },
    despesas: {
        name: "DESPESAS",
        type: "despesa",
        level: 1,
        subcategories: {
            folha_pagamento: {
                name: "Folha de Pagamento",
                level: 2,
                subcategories: {
                    salarios: { name: "Salários", level: 3 },
                    beneficios: { name: "Benefícios", level: 3 }
                }
            },
            alugueis: {
                name: "Aluguéis",
                level: 2,
                subcategories: {
                    aluguel_sede: { name: "Aluguel da Sede", level: 3 },
                    aluguel_equipamentos: { name: "Aluguel de Equipamentos", level: 3 }
                }
            },
            impostos: {
                name: "Impostos",
                level: 2,
                subcategories: {
                    impostos_federais: { name: "Impostos Federais", level: 3 },
                    impostos_estaduais: { name: "Impostos Estaduais", level: 3 },
                    impostos_municipais: { name: "Impostos Municipais", level: 3 }
                }
            }
        }
    }
};

// Função para obter referência de coleção do usuário
function getUserCollection(collectionName) {
    if (!currentUser) {
        throw new Error('Usuário não autenticado');
    }
    return collection(db, `users/${currentUser.uid}/${collectionName}`);
}

// Função para inicializar categorias padrão
async function initializeDefaultCategories() {
    try {
        const categoriesRef = getUserCollection('categories');
        await setDoc(doc(categoriesRef, 'default'), defaultCategories);
        console.log('Categorias padrão inicializadas');
    } catch (error) {
        console.error('Erro ao inicializar categorias:', error);
    }
}

// Função para inicializar bancos padrão
async function initializeDefaultBanks() {
    try {
        const banksRef = getUserCollection('banks');
        const defaultBanks = [
            { id: 'banco1', name: 'Banco do Brasil', account: '001' },
            { id: 'banco2', name: 'Caixa Econômica', account: '104' },
            { id: 'banco3', name: 'Itaú', account: '341' }
        ];
        
        for (const bank of defaultBanks) {
            await setDoc(doc(banksRef, bank.id), bank);
        }
        console.log('Bancos padrão inicializados');
    } catch (error) {
        console.error('Erro ao inicializar bancos:', error);
    }
}

// Função de autenticação (para futuro uso)
/*
async function loginUser(email, password) {
    try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        currentUser = userCredential.user;
        return currentUser;
    } catch (error) {
        console.error('Erro no login:', error);
        throw error;
    }
}

async function registerUser(email, password) {
    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        currentUser = userCredential.user;
        await initializeDefaultCategories();
        await initializeDefaultBanks();
        return currentUser;
    } catch (error) {
        console.error('Erro no registro:', error);
        throw error;
    }
}

async function logoutUser() {
    try {
        await signOut(auth);
        currentUser = null;
    } catch (error) {
        console.error('Erro no logout:', error);
        throw error;
    }
}
*/

// Função para login anônimo (uso atual)
async function initializeApp() {
    try {
        const userCredential = await signInAnonymously(auth);
        currentUser = userCredential.user;
        
        // Inicializar dados padrão se necessário
        await initializeDefaultCategories();
        await initializeDefaultBanks();
        
        return currentUser;
    } catch (error) {
        console.error('Erro na inicialização:', error);
        throw error;
    }
}

// Exportar funções e objetos necessários
export {
    db,
    auth,
    currentUser,
    getUserCollection,
    initializeApp,
    Timestamp,
    // loginUser,
    // registerUser,
    // logoutUser
};

