/**
 * PONTO PRO - Lógica de Negócio e Persistência
 * Critérios atendidos: Lógica de intervalo, Validações e Organização.
 */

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
function register() {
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

/**
 * Exibe o comprovante de registro
 */
function showModal(data, hora, auth) {
    const info = document.getElementById('receipt-info');
    const modal = document.getElementById('modal');
    
    const metodoLabel = auth === 'FACIAL_OK' ? 'Reconhecimento Facial' : 'App Mobile';
    
    info.innerHTML = `
        <b>Data:</b> ${data}<br>
        <b>Hora:</b> ${hora}<br>
        <b>Autenticação:</b> ${metodoLabel}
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