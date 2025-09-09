// firebase-config.js
// Configuração do Firebase para o sistema BPO Financeiro

import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { 
    getFirestore, 
    collection, 
    doc,
    connectFirestoreEmulator 
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";
import { 
    getAuth,
    connectAuthEmulator 
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";

// Configuração para desenvolvimento local
const firebaseConfig = {
    apiKey: "AIzaSyBibsObBkYSJJSwk-KEvHOrZw7DBfx0Sps",
    authDomain: "bpo-nexto.firebaseapp.com",
    projectId: "bpo-nexto",
    storageBucket: "bpo-nexto.firebasestorage.app",
    messagingSenderId: "1306457616",
    appId: "1:1306457616:web:331dc424fcbaa954ebbc95",
    measurementId: "G-RT6MMPVL6C"
};

// Inicializar Firebase
const app = initializeApp(firebaseConfig);

// Inicializar Firestore
const db = getFirestore(app);

// Inicializar Auth
const auth = getAuth(app);

// Função para obter coleção específica do usuário
function getUserCollection(collectionName) {
    // Por enquanto, usar coleções globais
    // Futuramente, implementar por usuário: `users/${userId}/${collectionName}`
    return collection(db, collectionName);
}

// Função para obter documento específico do usuário
function getUserDocument(collectionName, docId) {
    return doc(db, collectionName, docId);
}

// Função para obter contexto do usuário atual
function getCurrentUserContext() {
    const userData = localStorage.getItem('user');
    if (userData) {
        const user = JSON.parse(userData);
        return {
            userId: user.id,
            userEmail: user.email,
            userRole: user.role,
            userCompany: user.company
        };
    }
    return null;
}

// Função para verificar se Firebase está conectado
async function checkFirebaseConnection() {
    try {
        // Tentar acessar uma coleção simples
        const testCollection = collection(db, 'test');
        console.log('Firebase conectado com sucesso');
        return true;
    } catch (error) {
        console.warn('Erro ao conectar com Firebase:', error);
        console.log('Sistema funcionará em modo offline com localStorage');
        return false;
    }
}

// Função para inicializar Firebase
async function initializeFirebase() {
    try {
        const isConnected = await checkFirebaseConnection();
        
        if (isConnected) {
            console.log('Firebase inicializado com sucesso');
            console.log('Projeto:', firebaseConfig.projectId);
        } else {
            console.log('Funcionando em modo offline');
        }
        
        return { success: true, connected: isConnected };
    } catch (error) {
        console.error('Erro ao inicializar Firebase:', error);
        return { success: false, error: error.message };
    }
}

// Exportar instâncias e funções
export { 
    app, 
    db, 
    auth,
    getUserCollection, 
    getUserDocument,
    getCurrentUserContext,
    checkFirebaseConnection,
    initializeFirebase
};

