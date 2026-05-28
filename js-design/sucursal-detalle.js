import { 
    getSucursalById, 
    getAgentesBySucursal, 
    deleteAgente, 
    deleteSucursal 
} from "../js/authService.js";

// Variables globales
let sucursalActual = null;
let agentesActuales = [];
let chart = null;
let currentToken = null;

// Obtener ID de la URL
const urlParams = new URLSearchParams(window.location.search);
const sucursalId = urlParams.get('sucursalId');

// Elementos DOM
const loadingState = document.getElementById('loadingState');
const mainContent = document.getElementById('mainContent');
const sucursalNameSpan = document.getElementById('sucursalName');
const statusBadge = document.getElementById('statusBadge');
const infoName = document.getElementById('infoName');
const infoLocation = document.getElementById('infoLocation');
const infoDescription = document.getElementById('infoDescription');
const infoCreated = document.getElementById('infoCreated');
const currentLatency = document.getElementById('currentLatency');
const currentSent = document.getElementById('currentSent');
const currentReceived = document.getElementById('currentReceived');
const currentLoss = document.getElementById('currentLoss');
const agentsListDiv = document.getElementById('agentsList');
const metricsTableBody = document.getElementById('metricsTableBody');

// Modal
const modal = document.getElementById('confirmModal');
let pendingAction = null;
let pendingAgenteId = null;

// ============================================================
// FUNCIONES PRINCIPALES
// ============================================================

async function loadData() {
    if (!sucursalId) {
        alert('No se especificó una sucursal');
        window.location.href = 'home_page.html';
        return;
    }

    currentToken = localStorage.getItem('token');
    if (!currentToken) {
        alert('Sesión no encontrada');
        window.location.href = '../login.html';
        return;
    }

    try {
        // Cargar sucursal
        const sucursalRes = await getSucursalById(sucursalId, currentToken);
        if (sucursalRes.status !== 200) {
            alert('Error al cargar la sucursal');
            return;
        }
        
        // Manejar diferentes formatos de respuesta
        sucursalActual = sucursalRes.data.data || sucursalRes.data;
        
        // Cargar agentes
        const agentesRes = await getAgentesBySucursal(sucursalId, currentToken);
        if (agentesRes.data && agentesRes.data.data) {
            agentesActuales = Array.isArray(agentesRes.data.data) ? agentesRes.data.data : [];
        } else if (Array.isArray(agentesRes.data)) {
            agentesActuales = agentesRes.data;
        } else {
            agentesActuales = [];
        }
        
        // Renderizar todo
        renderSucursalInfo();
        renderAgents();
        renderMetricsTable();
        renderLatencyChart();
        
        // Mostrar contenido
        loadingState.style.display = 'none';
        mainContent.style.display = 'block';
        
    } catch (error) {
        console.error('Error cargando datos:', error);
        alert('Error al cargar los datos');
        loadingState.style.display = 'none';
    }
}

function renderSucursalInfo() {
    if (!sucursalActual) return;
    
    sucursalNameSpan.textContent = sucursalActual.name;
    infoName.textContent = sucursalActual.name;
    infoLocation.textContent = sucursalActual.location || 'No especificada';
    infoDescription.textContent = sucursalActual.description || 'Sin descripción';
    infoCreated.textContent = new Date(sucursalActual.createdAt).toLocaleDateString();
    
    // Actualizar badge de estado
    const status = sucursalActual.status || 'Normal';
    statusBadge.className = `status-badge-large ${status.toLowerCase()}`;
    statusBadge.innerHTML = `
        <i class="fas ${status === 'Normal' ? 'fa-check-circle' : (status === 'Advertencia' ? 'fa-exclamation-triangle' : 'fa-circle-exclamation')}"></i>
        <span>${status}</span>
    `;
    
    // Métricas actuales (simuladas)
    const latencia = Math.floor(Math.random() * 100) + 20;
    const enviados = Math.floor(Math.random() * 300) + 100;
    const recibidos = Math.floor(Math.random() * 300) + 100;
    const perdida = ((Math.abs(enviados - recibidos) / enviados) * 100).toFixed(1);
    
    currentLatency.textContent = `${latencia}ms`;
    currentSent.textContent = `${enviados} k/s`;
    currentReceived.textContent = `${recibidos} k/s`;
    currentLoss.textContent = `${perdida}%`;
}

function renderAgents() {
    if (!agentesActuales.length) {
        agentsListDiv.innerHTML = `
            <div class="no-agents" style="grid-column: 1/-1; text-align: center; padding: 40px;">
                <i class="fas fa-microchip" style="font-size: 3rem; color: var(--text-secondary);"></i>
                <p>No hay agentes configurados en esta sucursal</p>
                <button id="addFirstAgentBtn" class="btn-primary-small" style="margin-top: 15px;">
                    <i class="fas fa-plus"></i> Agregar primer agente
                </button>
            </div>
        `;
        
        const addFirstBtn = document.getElementById('addFirstAgentBtn');
        if (addFirstBtn) {
            addFirstBtn.addEventListener('click', () => {
                window.location.href = `editar-sucursal.html?sucursalId=${sucursalId}&addAgent=true`;
            });
        }
        return;
    }
    
    agentsListDiv.innerHTML = agentesActuales.map(agente => `
        <div class="agent-card-detail" data-agente-id="${agente.agenteId}">
            <div class="agent-header-detail">
                <div class="agent-name-detail">
                    <div class="agent-status-detail ${agente.status?.toLowerCase() || 'activo'}"></div>
                    <h4>${escapeHtml(agente.name)}</h4>
                </div>
                <div class="agent-actions">
                    <button class="btn-icon edit" onclick="window.location.href='editar-agente.html?agenteId=${agente.agenteId}&sucursalId=${sucursalId}'">
                        <i class="fas fa-pencil-alt"></i>
                    </button>
                    <button class="btn-icon delete" data-agente-id="${agente.agenteId}">
                        <i class="fas fa-trash-alt"></i>
                    </button>
                </div>
            </div>
            <div class="agent-info-detail">
                <p><i class="fas fa-network-wired"></i> IP: ${agente.ipAddress || 'N/A'}</p>
                ${agente.description ? `<p><i class="fas fa-align-left"></i> ${escapeHtml(agente.description)}</p>` : ''}
                <p><i class="fas fa-calendar"></i> Creado: ${new Date(agente.createdAt).toLocaleDateString()}</p>
            </div>
        </div>
    `).join('');
    
    // Agregar event listeners a los botones de eliminar
    document.querySelectorAll('.btn-icon.delete').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const agenteId = parseInt(btn.dataset.agenteId);
            showDeleteAgentConfirmation(agenteId);
        });
    });
}

function renderMetricsTable() {
    // Datos simulados de métricas recientes
    const metricsData = [
        { hora: '8:00', latencia: 44, enviados: 197, recibidos: 196, perdida: 0.1, estado: 'Normal' },
        { hora: '7:00', latencia: 43, enviados: 198, recibidos: 198, perdida: 0.05, estado: 'Normal' },
        { hora: '6:00', latencia: 45, enviados: 197, recibidos: 197, perdida: 0.1, estado: 'Normal' },
        { hora: '5:00', latencia: 46, enviados: 200, recibidos: 200, perdida: 0.15, estado: 'Normal' },
        { hora: '4:00', latencia: 48, enviados: 198, recibidos: 198, perdida: 0.1, estado: 'Normal' },
        { hora: '3:00', latencia: 44, enviados: 196, recibidos: 196, perdida: 0.05, estado: 'Normal' },
        { hora: '2:00', latencia: 42, enviados: 195, recibidos: 195, perdida: 0.1, estado: 'Normal' },
    ];
    
    metricsTableBody.innerHTML = metricsData.map(m => `
        <tr>
            <td>${m.hora}</td>
            <td>${m.latencia} ms</td>
            <td>${m.enviados}</td>
            <td>${m.recibidos}</td>
            <td>${m.perdida}%</td>
            <td class="status-${m.estado.toLowerCase()}">${m.estado}</td>
        </tr>
    `).join('');
}

function renderLatencyChart() {
    const ctx = document.getElementById('latencyChart').getContext('2d');
    
    // Destruir gráfica existente si hay
    if (chart) {
        chart.destroy();
    }
    
    chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['2:00', '3:00', '4:00', '5:00', '6:00', '7:00', '8:00'],
            datasets: [{
                label: 'Latencia (ms)',
                data: [42, 44, 48, 46, 45, 43, 44],
                borderColor: '#ff6b35',
                backgroundColor: 'rgba(255, 107, 53, 0.1)',
                tension: 0.4,
                fill: true,
                pointBackgroundColor: '#ff6b35',
                pointBorderColor: 'white',
                pointRadius: 5,
                pointHoverRadius: 7
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'top',
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return `Latencia: ${context.raw}ms`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Latencia (ms)'
                    }
                },
                x: {
                    title: {
                        display: true,
                        text: 'Hora'
                    }
                }
            }
        }
    });
}

// ============================================================
// FUNCIONES DE ELIMINACIÓN
// ============================================================

function showDeleteAgentConfirmation(agenteId) {
    pendingAction = 'deleteAgent';
    pendingAgenteId = agenteId;
    
    const modalMessage = document.getElementById('modalMessage');
    modalMessage.textContent = '¿Estás seguro de eliminar este agente? Esta acción no se puede deshacer.';
    
    modal.style.display = 'flex';
}

async function confirmDeleteAgent() {
    if (!pendingAgenteId) return;
    
    try {
        const result = await deleteAgente(pendingAgenteId, currentToken);
        
        if (result.status === 200) {
            alert('✅ Agente eliminado exitosamente');
            await loadData(); // Recargar datos
        } else {
            alert('❌ Error al eliminar el agente');
        }
    } catch (error) {
        console.error(error);
        alert('Error al eliminar el agente');
    } finally {
        closeModal();
    }
}

function showDeleteSucursalConfirmation() {
    pendingAction = 'deleteSucursal';
    
    const modalMessage = document.getElementById('modalMessage');
    modalMessage.textContent = `¿Estás seguro de eliminar la sucursal "${sucursalActual?.name}"? Esto también eliminará TODOS sus agentes asociados. Esta acción no se puede deshacer.`;
    
    modal.style.display = 'flex';
}

async function confirmDeleteSucursal() {
    try {
        const result = await deleteSucursal(sucursalId, currentToken);
        
        if (result.status === 200) {
            alert('✅ Sucursal eliminada exitosamente');
            window.location.href = 'home_page.html';
        } else {
            alert('❌ Error al eliminar la sucursal');
        }
    } catch (error) {
        console.error(error);
        alert('Error al eliminar la sucursal');
    } finally {
        closeModal();
    }
}

function closeModal() {
    modal.style.display = 'none';
    pendingAction = null;
    pendingAgenteId = null;
}

// ============================================================
// UTILIDADES
// ============================================================

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ============================================================
// EVENT LISTENERS
// ============================================================

document.getElementById('editSucursalBtn')?.addEventListener('click', () => {
    window.location.href = `editar-sucursal.html?sucursalId=${sucursalId}`;
});

document.getElementById('deleteSucursalBtn')?.addEventListener('click', showDeleteSucursalConfirmation);

document.getElementById('addAgentBtn')?.addEventListener('click', () => {
    window.location.href = `editar-agente.html?sucursalId=${sucursalId}&new=true`;
});

// Modal close handlers
document.querySelector('.modal-close')?.addEventListener('click', closeModal);
document.getElementById('modalCancelBtn')?.addEventListener('click', closeModal);
document.getElementById('modalConfirmBtn')?.addEventListener('click', async () => {
    if (pendingAction === 'deleteAgent') {
        await confirmDeleteAgent();
    } else if (pendingAction === 'deleteSucursal') {
        await confirmDeleteSucursal();
    }
});

// Cerrar modal haciendo clic fuera
modal?.addEventListener('click', (e) => {
    if (e.target === modal) {
        closeModal();
    }
});

// ============================================================
// INICIALIZACIÓN
// ============================================================

loadData();
console.log('Sucursal Detalle Page Loaded');