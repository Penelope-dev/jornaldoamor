import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase, ref, onValue, push, set, remove, update, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

const firebaseConfig = {
    apiKey: "AIzaSyAXtUWEMlmduYPePnQ8Gvn0vBWp8Cegwrw",
    authDomain: "jornalamor.firebaseapp.com",
    projectId: "jornalamor",
    storageBucket: "jornalamor.firebasestorage.app",
    messagingSenderId: "645036272422",
    appId: "1:645036272422:web:821741ae41159aba746fe7",
    databaseURL: "https://jornalamor-default-rtdb.firebaseio.com/"
};

const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);

// Referências
export const declaracoesRef = ref(db, 'declaracoes');
export const votosRef = ref(db, 'votos');
export const newsletterRef = ref(db, 'newsletter');
export const quotesRef = ref(db, 'citas');

// Exportar funções
export { ref, onValue, push, set, remove, update, serverTimestamp };