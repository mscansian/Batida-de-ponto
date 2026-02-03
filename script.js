// Inicialização de dados (Tratamento de falha na carga inicial)
let registros = [];
try {
    registros = JSON.parse(localStorage.getItem('ponto_final_db')) || [];
} catch (e) {
    console.error("Erro ao carregar banco de dados local:", e);
    registros = [];
}

/**
 * Atualiza o relógio em tempo real na interface
 */
function clock() {
    const n = new Date();
    const dias = ['Domingo','Segunda-Feira','Terça-Feira','Quarta-Feira','Quinta-Feira','Sexta-Feira','Sábado'];

    const dayEl = document.getElementById('live-day');
    const timeEl = document.getElementById('live-time');
    const dateEl = document.getElementById('live-date');

    if (dayEl) dayEl.innerText = dias[n.getDay()];
    if (timeEl) {
        timeEl.innerHTML = `${String(n.getHours()).padStart(2,'0')}:${String(n.getMinutes()).padStart(2,'0')} <span id="live-sec">${String(n.getSeconds()).padStart(2,'0')}</span>`;
    }
    if (dateEl) dateEl.innerText = n.toLocaleDateString('pt-BR');
}

setInterval(clock, 1000);
clock();

/**
 * Alterna entre as abas de Registro e Histórico
 */
function switchTab(tab, btn) {
    const viewPonto = document.getElementById('view-ponto');
    const viewHist = document.getElementById('view-hist');

    viewPonto.style.display = tab === 'ponto' ? 'block' : 'none';
    viewHist.style.display = tab === 'ponto' ? 'none' : 'block';

    document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
    btn.classList.add('active');

    if(tab === 'historico') renderHist();
}

/**
 * Simula ativação da câmera
 */
function toggleCam() {
    const box = document.getElementById('cam-box');
    const isChecked = document.getElementById('facial-switch').checked;

    box.innerHTML = isChecked ?
        `<img src="imagemponto.jpg" style="width:100%;height:100%;object-fit:cover;" alt="Preview Câmera">` :
        `<div class="camera-placeholder">Câmera Desabilitada</div>`;
}

/**
 * Lógica Principal: Registro de Ponto com Validação de Regra de Negócio
 */

// BUG: Você tem duas funções com o mesmo nome "register". No caso o JavaScript só vai considerar
// a mais de baixo. Essa aqui ele ignora.
function register() {
    // Coloquei um erro aqui, mas que na pratica não muda nada pq nunca vai ser executado
    throw new Erro("Esse erro nunca vai acontecer pq essa função não é usada :)");

    const n = new Date();
    const agoraTimestamp = n.getTime();

    // --- REGRA DE NEGÓCIO: Intervalo mínimo de 1 minuto ---
    const ultimoTimestamp = localStorage.getItem('ultimo_registro_time');

    if (ultimoTimestamp) {
        const diferencaSegundos = (agoraTimestamp - parseInt(ultimoTimestamp)) / 1000;

        if (diferencaSegundos < 60) {
            const faltam = Math.ceil(60 - diferencaSegundos);
            // Mensagem amigável ao usuário (Critério de Validação)
            alert(`Ação bloqueada! Aguarde mais ${faltam} segundos para registrar um novo ponto.`);
            return;
        }
    }

    // Preparação dos dados
    const dataISO = n.toISOString().split('T')[0];
    const dataPT = n.toLocaleDateString('pt-BR');
    const hora = n.toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'});
    const isFacial = document.getElementById('facial-switch').checked;
    const auth = isFacial ? 'FACIAL_OK' : 'MOBILE_OK';

    try {
        // Atualiza a estrutura de dados
        let diaExistente = registros.find(r => r.dataISO === dataISO);
        if(diaExistente) {
            diaExistente.marcas.push({hora, auth});
        } else {
            registros.push({dataISO, dataPT, marcas: [{hora, auth}]});
        }

        // Persistência
        localStorage.setItem('ponto_final_db', JSON.stringify(registros));
        localStorage.setItem('ultimo_registro_time', agoraTimestamp.toString());

        // Feedback visual (Modal)
        showModal(dataPT, hora, auth);

    } catch (error) {
        alert("Erro ao salvar registro. O armazenamento local pode estar cheio.");
        console.error("Erro no LocalStorage:", error);
    }
}

// PASSO 1: O botão "Registrar Ponto" apenas decide o que fazer
function register() {
    const isFacial = document.getElementById('facial-switch').checked;

    if (isFacial) {
        // Se facial está ON, apenas mostra o modal de confirmação
        document.getElementById('modal-confirmacao').style.display = 'flex';
    } else {
        // Se facial está OFF, chama a função que salva direto
        finalizarRegistro();
    }
}

// PASSO 2: Esta função é a única que realmente salva no banco (LocalStorage)
// BUG: Mesmo problema da outra função. Você tem duas funções com o mesmo nome "finalizarRegistro". O JavaScript
// só vai considerar a mais de baixo. Essa aqui ele ignora.
function finalizarRegistro() {
    // Coloquei um erro aqui só para mostrar que ela não está sendo executada.
    throw new Erro("Esse erro nunca vai acontecer pq essa função não é usada :)");

    const n = new Date();
    const agoraTimestamp = n.getTime();

    // Validação de 1 minuto (Regra de Negócio)
    const ultimoTimestamp = localStorage.getItem('ultimo_registro_time');
    if (ultimoTimestamp && (agoraTimestamp - parseInt(ultimoTimestamp)) / 1000 < 60) {
        alert("Aguarde 1 minuto entre registros.");
        fecharModais();
        return;
    }

    // Dados do Registro
    const dataISO = n.toISOString().split('T')[0];
    const dataPT = n.toLocaleDateString('pt-BR');
    const hora = n.toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'});
    const isFacial = document.getElementById('facial-switch').checked;
    const auth = isFacial ? 'FACIAL_OK' : 'MOBILE_OK';

    // Salva no Array e no LocalStorage
    let diaExistente = registros.find(r => r.dataISO === dataISO);
    if(diaExistente) {
        diaExistente.marcas.push({hora, auth});
    } else {
        registros.push({dataISO, dataPT, marcas: [{hora, auth}]});
    }

    localStorage.setItem('ponto_final_db', JSON.stringify(registros));
    localStorage.setItem('ultimo_registro_time', agoraTimestamp.toString());

    // Fecha tudo e mostra o comprovante com a FOTO
    fecharModais();
    showModalComprovante(dataPT, hora, auth, isFacial);
}

// PASSO 3: O comprovante final agora recebe a foto
function showModalComprovante(data, hora, auth, isFacial) {
    const info = document.getElementById('receipt-info');
    const modal = document.getElementById('modal');

    // Injeta a foto se for facial
    const fotoHTML = isFacial
        ? `<img src="imagemponto.jpg" style="width:100px; border-radius:8px; margin-bottom:10px; border:2px solid #22c55e;">`
        : '';

    info.innerHTML = `
        ${fotoHTML}
        <div style="text-align:left;">
            <b>Data:</b> ${data}<br>
            <b>Hora:</b> ${hora}<br>
            <b>Autenticação:</b> ${auth === 'FACIAL_OK' ? 'Facial' : 'Manual'}
        </div>
    `;
    modal.style.display = 'flex';
}

// Função auxiliar para limpar a tela
function fecharModais() {
    document.getElementById('modal-confirmacao').style.display = 'none';
    document.getElementById('modal').style.display = 'none';
}

// O nome dessa função poderia ser mais claro. O que ela faz não é "tentar novamente", mas sim
// fechar o modal de confirmação.
//
// Lembra que o nome das funções devem ser claros sem precisar de contexto extra. Você chamar de
// "tentar novamente" não explica para quem tá lendo (tentar o que? o que seria tentar novamente?,
// quando eu uso ela?). Um nome melhor poderia ser "fecharModalConfirmacao" ou algo do tipo.
function tentarNovamente() {
    document.getElementById('modal-confirmacao').style.display = 'none';
    // O usuário volta para a tela inicial para tentar de novo
}

/**
 * Função que efetivamente salva o ponto no banco
 */
function finalizarRegistro() {
    // Um pattern bom é sempre separar a lógica de negócio da lógica de armazenamento.
    // O que eu quero dizer com isso é que ao inveés de você mexer com localStorage aqui,
    // você cria algumas funções como "salvarPonto(data)" e "carregarUltimoPonto()" que encapsulam
    // toda a lógica de armazenamento. Assim, se no futuro você quiser mudar o localStorage
    // para um banco real, você só precisa mudar essas funções e não todo o código.
    //
    // Ali em baixo (depois dessa função, coloquei como essas funções poderiam ser feitas).

    const n = new Date();
    const agoraTimestamp = n.getTime();

    // Validação de intervalo (1 minuto)
    const ultimoTimestamp = localStorage.getItem('ultimo_registro_time');
    if (ultimoTimestamp && (agoraTimestamp - parseInt(ultimoTimestamp)) / 1000 < 60) {
        alert(`Aguarde para registrar novamente.`);
        fecharModais();
        return;
    }

    const dataISO = n.toISOString().split('T')[0];
    const dataPT = n.toLocaleDateString('pt-BR');
    const hora = n.toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'});
    const isFacial = document.getElementById('facial-switch').checked;
    const auth = isFacial ? 'FACIAL_OK' : 'MOBILE_OK';

    // Persistência
    let diaExistente = registros.find(r => r.dataISO === dataISO);
    if(diaExistente) {
        diaExistente.marcas.push({hora, auth});
    } else {
        registros.push({dataISO, dataPT, marcas: [{hora, auth}]});
    }

    localStorage.setItem('ponto_final_db', JSON.stringify(registros));
    localStorage.setItem('ultimo_registro_time', agoraTimestamp.toString());

    // Fecha o modal de confirmação e abre o comprovante final
    fecharModais();
    showModal(dataPT, hora, auth, isFacial);
}

/**
 * Volta para a "câmera" para simular nova foto
 */
function tentarNovamente() {
    document.getElementById('modal-confirmacao').style.display = 'none';
    alert("Câmera reiniciada. Posicione-se para a nova foto.");
}

function fecharModais() {
    document.getElementById('modal-confirmacao').style.display = 'none';
    document.getElementById('modal').style.display = 'none';
}

/**
 * Comprovante Final com a mesma foto
 */
function showModal(data, hora, auth, isFacial) {
    const info = document.getElementById('receipt-info');
    const modal = document.getElementById('modal');

    // A foto exibida aqui é EXATAMENTE a mesma da confirmação
    const fotoHTML = isFacial
        ? `<div style="text-align:center; margin-bottom:10px;">
             <img src="imagemponto.jpg" style="width:150px; border-radius:10px; border:2px solid #22c55e;">
           </div>`
        : '';

    info.innerHTML = `
        ${fotoHTML}
        <b>Data:</b> ${data}<br>
        <b>Hora:</b> ${hora}<br>
        <b>Autenticação:</b> ${auth === 'FACIAL_OK' ? 'Reconhecimento Facial' : 'App Mobile'}
    `;
    modal.style.display = 'flex';
}

/**
 * Renderiza a tabela de histórico com filtros
 */
function renderHist() {
    const container = document.getElementById('table-content');
    const start = document.getElementById('f-inicio').value;
    const end = document.getElementById('f-fim').value;

    let filtrados = registros.filter(r => {
        if (!start && !end) return true;
        return (!start || r.dataISO >= start) && (!end || r.dataISO <= end);
    });

    if (filtrados.length === 0) {
        container.innerHTML = `<p style="text-align:center; color:#94a3b8; padding:30px;">Nenhum registro encontrado para este período.</p>`;
        return;
    }

    // Ordenação decrescente (mais recente primeiro)
    filtrados.sort((a,b) => b.dataISO.localeCompare(a.dataISO));

    let html = `
        <table class="history-table">
            <thead>
                <tr>
                    <th>Data</th>
                    <th>Marcações / Autenticação</th>
                </tr>
            </thead>
            <tbody>
    `;

    filtrados.forEach(r => {
        html += `<tr><td><b>${r.dataPT}</b></td><td>`;
        r.marcas.forEach(m => {
            const icon = m.auth === 'FACIAL_OK' ? 'fa-user-check icon-facial' : 'fa-mobile-screen-button icon-mobile';
            const title = m.auth === 'FACIAL_OK' ? 'Facial' : 'Manual';
            html += `
                <div class="marca-badge" title="${title}">
                    <span>${m.hora}</span>
                    <i class="fa-solid ${icon}"></i>
                </div>`;
        });
        html += `</td></tr>`;
    });

    container.innerHTML = html + `</tbody></table>`;
}
