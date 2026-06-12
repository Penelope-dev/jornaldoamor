import { 
    buscarDeclaracoes, adicionarDeclaracao, atualizarDeclaracao,
    removerDeclaracao, removerTodasDeclaracoes, exportarDeclaracoes, importarDeclaracoes,
    buscarCitas, adicionarCita, removerCita,
    salvarVoto, buscarVotos,
    salvarEmail
} from './crud.js';

// ==================== VARIÁVEIS ====================
let idEditando = null;
let todasDeclaracoes = [];
let todasCitas = [];
const DATA_INICIO = new Date('2024-01-01');

// ==================== INICIALIZAÇÃO ====================
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 Iniciando Jornal do Amor...');
    
    carregarDeclaracoes();
    carregarCitas();
    atualizarData();
    atualizarContador();
    setInterval(atualizarContador, 1000);
    carregarVotos();
    
    document.getElementById('declarationForm').addEventListener('submit', handleSubmit);
    document.getElementById('cancelDeclareBtn').addEventListener('click', cancelarEdicao);
    document.getElementById('clearDeclarationsBtn').addEventListener('click', confirmarLimparTudo);
    document.getElementById('newQuoteBtn').addEventListener('click', () => carregarFraseAleatoria());
    document.getElementById('addQuoteBtn').addEventListener('click', abrirModalCitas);
    document.getElementById('voteBtn').addEventListener('click', handleVotar);
    document.getElementById('subscribeBtn').addEventListener('click', handleNewsletter);
    document.getElementById('exportBtn').addEventListener('click', () => exportarDeclaracoes(todasDeclaracoes));
    document.getElementById('importBtn').addEventListener('click', () => document.getElementById('importFile').click());
    document.getElementById('importFile').addEventListener('change', handleImportar);
    document.getElementById('manageQuotesBtn').addEventListener('click', abrirModalCitas);
    document.getElementById('saveNewQuoteBtn').addEventListener('click', salvarNovaCita);
    
    atualizarStatus();
});

// ==================== DECLARAÇÕES ====================
function carregarDeclaracoes() {
    buscarDeclaracoes((lista) => {
        todasDeclaracoes = lista;
        renderizarDeclaracoes();
    });
}

function renderizarDeclaracoes() {
    const container = document.getElementById('declarationsContainer');
    const contador = document.getElementById('declarationsCount');
    
    if (todasDeclaracoes.length === 0) {
        container.innerHTML = '<div class="empty-state"><i class="fas fa-heart"></i><p>Seja o primeiro a declarar seu amor!</p></div>';
        contador.textContent = '0';
        return;
    }
    
    contador.textContent = todasDeclaracoes.length;
    const emojis = { romance: '💕', poesia: '📝', carta: '✉️' };
    
    container.innerHTML = todasDeclaracoes.map(dec => `
        <div class="declaration-card">
            <div class="declaration-header">
                <div><strong>${escapeHtml(dec.nome)}</strong> → ${escapeHtml(dec.para)}</div>
                <span class="declaration-type">${emojis[dec.tipo] || '💕'} ${dec.tipo}</span>
            </div>
            <div class="declaration-text">"${escapeHtml(dec.mensagem)}"</div>
            <div class="declaration-meta">
                <div><i class="fas fa-map-marker-alt"></i> ${escapeHtml(dec.local)}</div>
                <div>
                    <button class="btn-edit-declare" onclick="window.editar('${dec.firebaseKey}')"><i class="fas fa-edit"></i></button>
                    <button class="btn-delete-declare" onclick="window.excluir('${dec.firebaseKey}')"><i class="fas fa-trash"></i></button>
                </div>
            </div>
        </div>
    `).join('');
}

window.editar = (id) => {
    const dec = todasDeclaracoes.find(d => d.firebaseKey === id);
    if (!dec) return;
    
    idEditando = id;
    document.getElementById('authorName').value = dec.nome;
    document.getElementById('lovedOne').value = dec.para;
    document.getElementById('declarationText').value = dec.mensagem;
    document.getElementById('declarationType').value = dec.tipo;
    document.getElementById('declarationLocation').value = dec.local;
    
    document.querySelector('.btn-submit').innerHTML = 'Atualizar';
    document.querySelector('.declaration-form').scrollIntoView({ behavior: 'smooth' });
};

window.excluir = async (id) => {
    if (confirm('Excluir esta declaração?')) {
        await removerDeclaracao(id);
        if (idEditando === id) cancelarEdicao();
        carregarDeclaracoes();
    }
};

async function handleSubmit(e) {
    e.preventDefault();
    
    const dados = {
        nome: document.getElementById('authorName').value.trim(),
        para: document.getElementById('lovedOne').value.trim(),
        mensagem: document.getElementById('declarationText').value.trim(),
        tipo: document.getElementById('declarationType').value,
        local: document.getElementById('declarationLocation').value.trim() || 'Não informado'
    };
    
    if (!dados.nome || !dados.para || !dados.mensagem || !dados.tipo) {
        showNotification('Preencha todos os campos!', 'error');
        return;
    }
    
    if (idEditando) {
        await atualizarDeclaracao(idEditando, dados);
        cancelarEdicao();
    } else {
        await adicionarDeclaracao(dados);
        document.getElementById('declarationForm').reset();
    }
    carregarDeclaracoes();
}

function cancelarEdicao() {
    idEditando = null;
    document.getElementById('declarationForm').reset();
    document.querySelector('.btn-submit').innerHTML = 'Publicar';
}

async function confirmarLimparTudo() {
    if (todasDeclaracoes.length === 0) return showNotification('Nada para limpar', 'info');
    if (confirm(`Remover ${todasDeclaracoes.length} declarações?`)) {
        await removerTodasDeclaracoes();
        cancelarEdicao();
        carregarDeclaracoes();
    }
}

async function handleImportar(e) {
    const arquivo = e.target.files[0];
    if (!arquivo) return;
    const resultado = await importarDeclaracoes(arquivo);
    showNotification(`${resultado.sucessos}/${resultado.total} importadas`, 'success');
    carregarDeclaracoes();
    e.target.value = '';
}

// ==================== CITAÇÕES ====================
function carregarCitas() {
    buscarCitas((citas) => {
        todasCitas = citas;
        renderizarListaCitas();
        carregarFraseAleatoria();
    });
}

function renderizarListaCitas() {
    const container = document.getElementById('quotesList');
    if (!container) return;
    
    if (todasCitas.length === 0) {
        container.innerHTML = '<div class="empty-state-small">Nenhuma citação</div>';
        return;
    }
    
    const ultimas = todasCitas.slice(-5).reverse();
    container.innerHTML = ultimas.map(c => `
        <div class="quote-item">
            <i class="fas fa-quote-left"></i>
            <p>"${escapeHtml(c.texto)}"</p>
            <small>— ${escapeHtml(c.autor)}</small>
        </div>
    `).join('');
}

function renderizarGerenciarCitas() {
    const container = document.getElementById('quotesManagementList');
    if (!container) return;
    
    if (todasCitas.length === 0) {
        container.innerHTML = '<div class="empty-state">Nenhuma citação</div>';
        return;
    }
    
    container.innerHTML = todasCitas.map(c => `
        <div class="manage-quote-item">
            <div class="manage-quote-text">
                <p>"${escapeHtml(c.texto)}"</p>
                <small>— ${escapeHtml(c.autor)}</small>
            </div>
            <button class="btn-delete-quote" onclick="window.excluirCita('${c.firebaseKey}')"><i class="fas fa-trash"></i></button>
        </div>
    `).join('');
}

function carregarFraseAleatoria() {
    if (todasCitas.length === 0) {
        document.getElementById('dailyQuote').innerHTML = 'Adicione citações! 💕';
        return;
    }
    const random = Math.floor(Math.random() * todasCitas.length);
    const c = todasCitas[random];
    document.getElementById('dailyQuote').innerHTML = `"${escapeHtml(c.texto)}"<br><small>— ${escapeHtml(c.autor)}</small>`;
}

window.excluirCita = async (id) => {
    if (confirm('Excluir esta citação?')) {
        await removerCita(id);
        carregarCitas();
        renderizarGerenciarCitas();
    }
};

function abrirModalCitas() {
    document.getElementById('quotesModal').style.display = 'flex';
    renderizarGerenciarCitas();
}

window.closeQuotesModal = () => {
    document.getElementById('quotesModal').style.display = 'none';
};

async function salvarNovaCita() {
    const texto = document.getElementById('newQuoteText').value.trim();
    const autor = document.getElementById('newQuoteAuthor').value.trim();
    
    if (!texto) {
        showNotification('Digite a citação!', 'error');
        return;
    }
    
    await adicionarCita({ texto, autor: autor || 'Anônimo' });
    carregarCitas();
    document.getElementById('newQuoteText').value = '';
    document.getElementById('newQuoteAuthor').value = '';
    renderizarGerenciarCitas();
    showNotification('Citação adicionada!', 'success');
}

// ==================== VOTOS ====================
async function handleVotar() {
    const selecionado = document.querySelector('input[name="poll"]:checked');
    if (!selecionado) return showNotification('Selecione uma opção!', 'error');
    await salvarVoto(selecionado.value);
    showNotification('Voto registrado!', 'success');
    carregarVotos();
}

function carregarVotos() {
    buscarVotos((votos) => mostrarResultados(votos));
}

function mostrarResultados(votos) {
    const total = Object.values(votos).reduce((a, b) => a + b, 0);
    const div = document.getElementById('pollResults');
    if (total === 0) { div.style.display = 'none'; return; }
    
    div.style.display = 'block';
    div.innerHTML = '<h4>RESULTADOS:</h4>';
    const opcoes = ['Tudo na minha vida', 'Um presente diário', 'A razão do meu sorriso', 'Uma jornada incrível'];
    
    for (const op of opcoes) {
        const votosOp = votos[op] || 0;
        const perc = (votosOp / total * 100).toFixed(1);
        div.innerHTML += `<div class="result-item"><div class="result-label">${op}</div><div class="result-bar" style="width: ${perc}%;">${perc}% (${votosOp})</div></div>`;
    }
}

// ==================== NEWSLETTER ====================
async function handleNewsletter() {
    const email = document.getElementById('newsletterEmail').value.trim();
    if (!email || !email.includes('@')) return showNotification('E-mail inválido!', 'error');
    await salvarEmail(email);
    showNotification(`Assinado: ${email}`, 'success');
    document.getElementById('newsletterEmail').value = '';
}

// ==================== UTILIDADES ====================
function atualizarData() {
    const agora = new Date();
    document.getElementById('currentDate').textContent = agora.toLocaleDateString('pt-BR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }).toUpperCase();
}

function atualizarContador() {
    const agora = new Date();
    const diff = agora - DATA_INICIO;
    document.getElementById('days').textContent = Math.floor(diff / 86400000);
    document.getElementById('hours').textContent = Math.floor((diff % 86400000) / 3600000).toString().padStart(2, '0');
    document.getElementById('minutes').textContent = Math.floor((diff % 3600000) / 60000).toString().padStart(2, '0');
    document.getElementById('seconds').textContent = Math.floor((diff % 60000) / 1000).toString().padStart(2, '0');
}

function atualizarStatus() {
    const status = document.getElementById('connectionStatus');
    status.innerHTML = '<i class="fas fa-circle" style="color: #28a745;"></i> Conectado';
}

function escapeHtml(t) { if (!t) return ''; const div = document.createElement('div'); div.textContent = t; return div.innerHTML; }

function showNotification(msg) {
    const modal = document.getElementById('notificationModal');
    document.getElementById('notificationMessage').textContent = msg;
    modal.style.display = 'flex';
    setTimeout(() => { modal.style.display = 'none'; }, 3000);
}

window.showNotification = showNotification;
window.closeNotificationModal = () => document.getElementById('notificationModal').style.display = 'none';