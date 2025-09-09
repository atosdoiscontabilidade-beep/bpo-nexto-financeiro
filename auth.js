// auth.js
// Módulo de autenticação do sistema

import { getUserCollection } from './firebase-config.js';
import { 
    collection, 
    getDocs, 
    addDoc,
    query,
    where,
    Timestamp 
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// Estado do usuário atual
let currentUser = null;

// Função para verificar se o usuário está logado
function checkAuthState() {
    const userData = localStorage.getItem('user');
    if (userData) {
        currentUser = JSON.parse(userData);
        return true;
    }
    return false;
}

// Função para fazer login
async function login(email, password) {
    try {
        // Verificar credenciais admin hardcoded
        if (email === 'admin@bpo-nexto.com' && password === 'admin123') {
            const adminUser = {
                id: 'admin',
                email: email,
                role: 'admin',
                name: 'Administrador BPO',
                company: 'BPO Nexto'
            };
            
            localStorage.setItem('user', JSON.stringify(adminUser));
            currentUser = adminUser;
            return { success: true, user: adminUser };
        }
        
        // Verificar no Firebase (implementação futura)
        // Por enquanto, usar localStorage para demonstração
        const users = JSON.parse(localStorage.getItem('users') || '[]');
        const user = users.find(u => u.email === email && u.password === password);
        
        if (user) {
            const userData = {
                id: user.id,
                email: user.email,
                role: user.role,
                name: user.name,
                company: user.company
            };
            
            localStorage.setItem('user', JSON.stringify(userData));
            currentUser = userData;
            return { success: true, user: userData };
        }
        
        return { success: false, error: 'Credenciais inválidas' };
        
    } catch (error) {
        console.error('Erro no login:', error);
        return { success: false, error: 'Erro interno do servidor' };
    }
}

// Função para fazer logout
function logout() {
    localStorage.removeItem('user');
    currentUser = null;
    window.location.href = 'login.html';
}

// Função para registrar novo usuário (apenas admin)
async function registerUser(userData) {
    try {
        if (!currentUser || currentUser.role !== 'admin') {
            return { success: false, error: 'Acesso negado' };
        }
        
        // Verificar se email já existe
        const users = JSON.parse(localStorage.getItem('users') || '[]');
        if (users.find(u => u.email === userData.email)) {
            return { success: false, error: 'E-mail já cadastrado' };
        }
        
        // Adicionar novo usuário
        const newUser = {
            id: Date.now().toString(),
            ...userData,
            createdAt: new Date().toISOString()
        };
        
        users.push(newUser);
        localStorage.setItem('users', JSON.stringify(users));
        
        // Implementação futura: salvar no Firebase
        // await saveUserToFirebase(newUser);
        
        return { success: true, user: newUser };
        
    } catch (error) {
        console.error('Erro no registro:', error);
        return { success: false, error: 'Erro interno do servidor' };
    }
}

// Função para obter usuário atual
function getCurrentUser() {
    return currentUser;
}

// Função para verificar se é admin
function isAdmin() {
    return currentUser && currentUser.role === 'admin';
}

// Função para proteger rotas
function requireAuth() {
    if (!checkAuthState()) {
        window.location.href = 'login.html';
        return false;
    }
    return true;
}

// Função para proteger rotas de admin
function requireAdmin() {
    if (!requireAuth() || !isAdmin()) {
        alert('Acesso negado. Apenas administradores podem acessar esta funcionalidade.');
        return false;
    }
    return true;
}

// Função para obter dados do usuário para o Firebase
function getUserContext() {
    if (!currentUser) return null;
    
    return {
        userId: currentUser.id,
        userEmail: currentUser.email,
        userRole: currentUser.role,
        userCompany: currentUser.company
    };
}

// Função para salvar usuário no Firebase (implementação futura)
async function saveUserToFirebase(userData) {
    try {
        const usersRef = collection(db, 'users');
        await addDoc(usersRef, {
            ...userData,
            createdAt: Timestamp.now()
        });
        console.log('Usuário salvo no Firebase');
    } catch (error) {
        console.error('Erro ao salvar usuário no Firebase:', error);
        throw error;
    }
}

// Função para carregar usuários do Firebase (implementação futura)
async function loadUsersFromFirebase() {
    try {
        const usersRef = collection(db, 'users');
        const usersSnapshot = await getDocs(usersRef);
        const users = usersSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
        
        // Sincronizar com localStorage
        localStorage.setItem('users', JSON.stringify(users));
        return users;
        
    } catch (error) {
        console.error('Erro ao carregar usuários do Firebase:', error);
        return [];
    }
}

// Função para inicializar autenticação
function initAuth() {
    // Verificar estado de autenticação
    checkAuthState();
    
    // Configurar listeners para mudanças de autenticação
    window.addEventListener('storage', (e) => {
        if (e.key === 'user') {
            if (e.newValue) {
                currentUser = JSON.parse(e.newValue);
            } else {
                currentUser = null;
                window.location.href = 'login.html';
            }
        }
    });
}

// Função para atualizar interface baseada no usuário
function updateUserInterface() {
    const userInfo = document.getElementById('user-info');
    const logoutBtn = document.getElementById('logout-btn');
    const adminFeatures = document.querySelectorAll('.admin-only');
    
    if (currentUser && userInfo) {
        userInfo.innerHTML = `
            <div class="flex items-center space-x-3">
                <div class="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                    <i class="fas fa-user text-white text-sm"></i>
                </div>
                <div>
                    <p class="text-white text-sm font-medium">${currentUser.name}</p>
                    <p class="text-gray-300 text-xs">${currentUser.company}</p>
                </div>
            </div>
        `;
    }
    
    if (logoutBtn) {
        logoutBtn.addEventListener('click', logout);
    }
    
    // Mostrar/esconder funcionalidades de admin
    adminFeatures.forEach(element => {
        if (isAdmin()) {
            element.classList.remove('hidden');
        } else {
            element.classList.add('hidden');
        }
    });
}

// Exportar funções
export {
    checkAuthState,
    login,
    logout,
    registerUser,
    getCurrentUser,
    isAdmin,
    requireAuth,
    requireAdmin,
    getUserContext,
    initAuth,
    updateUserInterface
};

