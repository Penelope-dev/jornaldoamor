import { 
    db, declaracoesRef, votosRef, newsletterRef, quotesRef,
    ref, onValue, push, set, remove, update, serverTimestamp 
} from './firebaseConfig.js';

// ==================== DECLARAÇÕES ====================
export async function adicionarDeclaracao(declaracao) {
    try {
        const novaRef = push(declaracoesRef);
        const data = {
            id: novaRef.key,
            nome: declaracao.nome,
            para: declaracao.para,
            mensagem: declaracao.mensagem,
            tipo: declaracao.tipo,
            local: declaracao.local || 'Não informado',
            dataCriacao: new Date().toISOString(),
            timestamp: serverTimestamp()
        };
        await set(novaRef, data);
        return data;
    } catch (error) {
        console.error('Erro:', error);
        throw error;
    }
}

export function buscarDeclaracoes(callback) {
    onValue(declaracoesRef, (snapshot) => {
        const dados = snapshot.val();
        const lista = [];
        if (dados) {
            Object.keys(dados).forEach(key => {
                lista.push({ ...dados[key], firebaseKey: key });
            });
            lista.sort((a, b) => new Date(b.dataCriacao) - new Date(a.dataCriacao));
        }
        callback(lista);
    });
}

export async function atualizarDeclaracao(id, dados) {
    try {
        const declaracaoRef = ref(db, `declaracoes/${id}`);
        await update(declaracaoRef, {
            ...dados,
            dataAtualizacao: new Date().toISOString()
        });
        return true;
    } catch (error) {
        console.error('Erro:', error);
        throw error;
    }
}

export async function removerDeclaracao(id) {
    try {
        await remove(ref(db, `declaracoes/${id}`));
        return true;
    } catch (error) {
        console.error('Erro:', error);
        throw error;
    }
}

export async function removerTodasDeclaracoes() {
    try {
        await set(declaracoesRef, null);
        return true;
    } catch (error) {
        console.error('Erro:', error);
        throw error;
    }
}

// ==================== CITAÇÕES ====================
export function buscarCitas(callback) {
    onValue(quotesRef, (snapshot) => {
        const dados = snapshot.val();
        const lista = [];
        if (dados) {
            Object.keys(dados).forEach(key => {
                lista.push({ ...dados[key], firebaseKey: key });
            });
        }
        callback(lista);
    });
}

export async function adicionarCita(cita) {
    try {
        const novaRef = push(quotesRef);
        await set(novaRef, {
            texto: cita.texto,
            autor: cita.autor || 'Anônimo',
            dataCriacao: new Date().toISOString(),
            timestamp: serverTimestamp()
        });
        return true;
    } catch (error) {
        console.error('Erro:', error);
        throw error;
    }
}

export async function removerCita(id) {
    try {
        await remove(ref(db, `citas/${id}`));
        return true;
    } catch (error) {
        console.error('Erro:', error);
        throw error;
    }
}

// ==================== VOTOS ====================
export async function salvarVoto(opcao) {
    try {
        const votoRef = ref(db, `votos/${opcao}`);
        const snapshot = await new Promise((resolve) => {
            onValue(votoRef, resolve, { onlyOnce: true });
        });
        const valorAtual = snapshot.val() || 0;
        await set(votoRef, valorAtual + 1);
        return true;
    } catch (error) {
        console.error('Erro:', error);
        throw error;
    }
}

export function buscarVotos(callback) {
    onValue(votosRef, (snapshot) => {
        callback(snapshot.val() || {});
    });
}

// ==================== NEWSLETTER ====================
export async function salvarEmail(email) {
    try {
        const novaRef = push(newsletterRef);
        await set(novaRef, {
            email: email,
            dataInscricao: new Date().toISOString(),
            timestamp: serverTimestamp()
        });
        return true;
    } catch (error) {
        console.error('Erro:', error);
        throw error;
    }
}

// ==================== EXPORT/IMPORT ====================
export function exportarDeclaracoes(declaracoes) {
    const dados = JSON.stringify(declaracoes, null, 2);
    const blob = new Blob([dados], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `declaracoes_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
}

export async function importarDeclaracoes(arquivo) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                const dados = JSON.parse(e.target.result);
                let sucessos = 0;
                for (const item of dados) {
                    if (item.nome && item.mensagem) {
                        await adicionarDeclaracao({
                            nome: item.nome,
                            para: item.para || 'Amor',
                            mensagem: item.mensagem,
                            tipo: item.tipo || 'romance',
                            local: item.local || 'Não informado'
                        });
                        sucessos++;
                    }
                }
                resolve({ sucessos, total: dados.length });
            } catch (error) {
                reject(error);
            }
        };
        reader.readAsText(arquivo);
    });
}