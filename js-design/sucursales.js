import { getSucursales, getAgentesBySucursal, deleteSucursal } from "../js/authService.js";

// Variables globales
let allSucursales = [];
let agentesPorSucursal = new Map();
let currentToken = null;

// Elementos DOM
const loadingState = document.getElementById('loadingState');
const mainContent = document.getElementById('mainContent');
const totalSucursalesSpan = document.getElementById('totalSucursales');
const sucursalesNormalSpan = document.getElementById('sucursalesNormal');
const sucursalesAdvertenciaSpan = document.getElementById('sucursalesAdvertencia');
const sucursalesCriticoSpan = document.getElementById('sucursalesCritico');
const sucursalesGrid = document.getElementById('sucursalesGrid');
const emptyState = document.getElementById('emptyState');
const searchInput = document.getElementById('searchInput');
const statusFilter = document.getElementById('statusFilter');
const refreshBtn = document.getElementById('refreshBtn');
const createSucursalBtn = document.getElementById('createSucursalBtn');

// Modal
const modal = document.getElementById('confirmModal');
let pendingSucursalId = null;
let pendingSucursalName = null;

// Toast
const toast = document.getElementById('toast');

// ============================================================
// FUNCIONES DE UTILIDAD
// ============================================================

function showToast(message, type = 'success') {
    toast.className = `toast ${type}`;
    toast.querySelector('#toastMessage').textContent = message;
    toast.style.display = 'block';
    
    setTimeout(() => {
        toast.style.display = 'none';
    }, 3000);
}

function showModal(sucursalId, sucursalName) {
    pendingSucursalId = sucursalId;
    pendingSucursalName = sucursalName;
    const modalMessage = document.getElementById('modalMessage');
    modalMessage.textContent = `¿Estás seguro de eliminar la sucursal "${sucursalName}"?`;
    
    modal.style.display = 'flex';
}

function closeModal() {
    modal.style.display = 'none';
    pendingSucursalId = null;
    pendingSucursalName = null;
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
}

// ============================================================
// CARGA DE DATOS
// ============================================================

async function loadAgentesForSucursal(sucursalId, token) {
    try {
        const result = await getAgentesBySucursal(sucursalId, token);
        let agentes = [];
        
        if (result && result.data && result.data.data) {
            agentes = Array.isArray(result.data.data) ? result.data.data : [];
        } else if (result && result.data && Array.isArray(result.data)) {
            agentes = result.data;
        } else if (Array.isArray(result)) {
            agentes = result;
        }
        
        agentesPorSucursal.set(sucursalId, agentes);
        return agentes;
    } catch (error) {
        console.error(`Error cargando agentes para sucursal ${sucursalId}:`, error);
        agentesPorSucursal.set(sucursalId, []);
        return [];
    }
}

async function loadAllData() {
    try {
        const result = await getSucursales(currentToken);
        allSucursales = result.data || result;
        
        if (!Array.isArray(allSucursales)) {
            allSucursales = [];
        }
        
        // Cargar agentes para cada sucursal
        await Promise.all(
            allSucursales.map(sucursal => 
                loadAgentesForSucursal(sucursal.sucursalId, currentToken)
            )
        );
        
        // Actualizar KPIs
        updateKPIs();
        
        // Renderizar tarjetas
        renderSucursalesCards();
        
        return allSucursales;
        
    } catch (error) {
        console.error('Error cargando datos:', error);
        showToast('Error al cargar las sucursales', 'error');
        return [];
    }
}

function updateKPIs() {
    const total = allSucursales.length;
    const normal = allSucursales.filter(s => s.status === 'Normal').length;
    const advertencia = allSucursales.filter(s => s.status === 'Advertencia').length;
    const critico = allSucursales.filter(s => s.status === 'Critico').length;
    
    totalSucursalesSpan.textContent = total;
    sucursalesNormalSpan.textContent = normal;
    sucursalesAdvertenciaSpan.textContent = advertencia;
    sucursalesCriticoSpan.textContent = critico;
}

// ============================================================
// MÉTRICAS SIMULADAS (para la UI)
// ============================================================

function generateMetrics(status) {
    // Generar métricas basadas en el estado
    let baseLatency = 40;
    let baseSent = 200;
    let baseReceived = 198;
    let baseLoss = 0.1;
    
    if (status === 'Advertencia') {
        baseLatency = Math.floor(Math.random() * 80) + 70;
        baseSent = Math.floor(Math.random() * 100) + 150;
        baseReceived = Math.floor(Math.random() * 80) + 120;
        baseLoss = (Math.random() * 15 + 5).toFixed(1);
    } else if (status === 'Critico') {
        baseLatency = Math.floor(Math.random() * 200) + 150;
        baseSent = Math.floor(Math.random() * 50) + 50;
        baseReceived = Math.floor(Math.random() * 30) + 20;
        baseLoss = (Math.random() * 40 + 20).toFixed(1);
    } else {
        baseLatency = Math.floor(Math.random() * 30) + 20;
        baseSent = Math.floor(Math.random() * 100) + 180;
        baseReceived = Math.floor(Math.random() * 100) + 175;
        baseLoss = (Math.random() * 2).toFixed(1);
    }
    
    return {
        latency: baseLatency,
        sent: baseSent,
        received: baseReceived,
        loss: baseLoss
    };
}

// ============================================================
// FILTRADO Y RENDERIZADO
// ============================================================

function filterSucursales() {
    const searchTerm = searchInput.value.toLowerCase();
    const status = statusFilter.value;
    
    let filtered = [...allSucursales];
    
    // Filtrar por búsqueda
    if (searchTerm) {
        filtered = filtered.filter(s => 
            s.name.toLowerCase().includes(searchTerm) ||
            (s.location && s.location.toLowerCase().includes(searchTerm))
        );
    }
    
    // Filtrar por estado
    if (status !== 'all') {
        filtered = filtered.filter(s => s.status === status);
    }
    
    return filtered;
}

function renderSucursalesCards() {
    const filtered = filterSucursales();
    
    if (filtered.length === 0) {
        sucursalesGrid.style.display = 'none';
        emptyState.style.display = 'block';
        return;
    }
    
    sucursalesGrid.style.display = 'flex';
    emptyState.style.display = 'none';
    
    sucursalesGrid.innerHTML = filtered.map(sucursal => {
        const agentes = agentesPorSucursal.get(sucursal.sucursalId) || [];
        const agentesPreview = agentes.slice(0, 3);
        const tieneMasAgentes = agentes.length > 3;
        const metrics = generateMetrics(sucursal.status);
        
        const statusClass = sucursal.status?.toLowerCase() || 'normal';
        const statusIcon = sucursal.status === 'Normal' ? 'fa-check-circle' : 
                          (sucursal.status === 'Advertencia' ? 'fa-exclamation-triangle' : 'fa-circle-exclamation');
        
        return `
            <div class="sucursal-card" data-sucursal-id="${sucursal.sucursalId}">
                <div class="sucursal-header">
                    <h3>
                        <i class="fas fa-building"></i>
                        ${escapeHtml(sucursal.name)}
                    </h3>
                    <div class="location-badge">
                        <i class="fas fa-location-dot"></i>
                        <span>${escapeHtml(sucursal.location) || 'Ubicación no especificada'}</span>
                    </div>
                </div>
                
                <div class="sucursal-metrics">
                    <div class="metric-item ${statusClass}">
                        <div class="metric-label">
                            <i class="fas fa-chart-line"></i> LATENCIA
                        </div>
                        <div class="metric-value">${metrics.latency}</div>
                        <div class="metric-unit">ms</div>
                    </div>
                    
                    <div class="metric-item">
                        <div class="metric-label">
                            <i class="fas fa-upload"></i> ENVIADOS
                        </div>
                        <div class="metric-value">${metrics.sent}</div>
                        <div class="metric-unit">k/s</div>
                    </div>
                    
                    <div class="metric-item">
                        <div class="metric-label">
                            <i class="fas fa-download"></i> RECIBIDOS
                        </div>
                        <div class="metric-value">${metrics.received}</div>
                        <div class="metric-unit">k/s</div>
                    </div>
                    
                    <div class="metric-item">
                        <div class="metric-label">
                            <i class="fas fa-exclamation-triangle"></i> PÉRDIDA
                        </div>
                        <div class="metric-value">${metrics.loss}%</div>
                    </div>
                </div>
                
                <div class="sucursal-agents-section">
                    <div class="agents-section-header">
                        <h4>
                            <i class="fas fa-microchip"></i> 
                            Agentes de monitoreo (${agentes.length})
                        </h4>
                    </div>
                    <div class="agents-list-horizontal">
                        ${agentesPreview.map(agente => `
                            <div class="agent-pill">
                                <div class="agent-status-dot ${agente.status?.toLowerCase() || 'inactivo'}"></div>
                                <span>${escapeHtml(agente.name)}</span>
                                <small style="color: var(--text-secondary);">${agente.ipAddress || 'N/A'}</small>
                            </div>
                        `).join('')}
                        ${tieneMasAgentes ? `
                            <span class="more-agents">
                                +${agentes.length - 3} más
                            </span>
                        ` : ''}
                        ${agentes.length === 0 ? `
                            <span class="more-agents" style="color: var(--text-secondary);">
                                <i class="fas fa-info-circle"></i> Sin agentes
                            </span>
                        ` : ''}
                    </div>
                </div>
                
                <div class="sucursal-footer">
                    <div class="sucursal-stats">
                        <div class="stat-badge">
                            <i class="fas ${statusIcon} ${statusClass}"></i>
                            <span>Estado: ${sucursal.status || 'Normal'}</span>
                        </div>
                        <div class="stat-badge">
                            <i class="fas fa-calendar"></i>
                            <span>Creado: ${formatDate(sucursal.createdAt)}</span>
                        </div>
                    </div>
                    <div class="card-actions">
                        <button class="btn-card btn-view" data-action="view" data-id="${sucursal.sucursalId}">
                            <i class="fas fa-eye"></i> Ver detalles
                        </button>
                        <button class="btn-card btn-edit" data-action="edit" data-id="${sucursal.sucursalId}">
                            <i class="fas fa-pencil-alt"></i> Editar
                        </button>
                        <button class="btn-card btn-delete-card" data-action="delete" data-id="${sucursal.sucursalId}" data-name="${escapeHtml(sucursal.name)}">
                            <i class="fas fa-trash-alt"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
    
    // Agregar event listeners a los botones
    document.querySelectorAll('.btn-view').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = btn.dataset.id;
            window.location.href = `sucursal-detalle.html?sucursalId=${id}`;
        });
    });
    
    document.querySelectorAll('.btn-edit').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = btn.dataset.id;
            window.location.href = `editar-sucursal.html?sucursalId=${id}`;
        });
    });
    
    document.querySelectorAll('.btn-delete-card').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = parseInt(btn.dataset.id);
            const name = btn.dataset.name;
            showModal(id, name);
        });
    });
}

// ============================================================
// ELIMINAR SUCURSAL
// ============================================================

async function confirmDeleteSucursal() {
    if (!pendingSucursalId) return;
    
    // Mostrar loading en el botón del modal
    const confirmBtn = document.getElementById('modalConfirmBtn');
    const originalText = confirmBtn.innerHTML;
    confirmBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Eliminando...';
    confirmBtn.disabled = true;
    
    try {
        const result = await deleteSucursal(pendingSucursalId, currentToken);
        
        if (result.status === 200 || result.status === 204) {
            showToast(`✅ Sucursal "${pendingSucursalName}" eliminada exitosamente`, 'success');
            await loadAllData();
        } else {
            const errorMsg = result.data?.message || 'Error al eliminar la sucursal';
            showToast(`❌ ${errorMsg}`, 'error');
        }
    } catch (error) {
        console.error(error);
        showToast('❌ Error al eliminar la sucursal', 'error');
    } finally {
        confirmBtn.innerHTML = originalText;
        confirmBtn.disabled = false;
        closeModal();
    }
}

// ============================================================
// EVENT LISTENERS
// ============================================================

searchInput.addEventListener('input', () => {
    renderSucursalesCards();
});

statusFilter.addEventListener('change', () => {
    renderSucursalesCards();
});

refreshBtn.addEventListener('click', async () => {
    refreshBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
    await loadAllData();
    refreshBtn.innerHTML = '<i class="fas fa-sync-alt"></i>';
    showToast('Datos actualizados', 'success');
});

createSucursalBtn.addEventListener('click', () => {
    window.location.href = 'create-sucursal.html';
});

// Modal event listeners
document.querySelector('.modal-close')?.addEventListener('click', closeModal);
document.getElementById('modalCancelBtn')?.addEventListener('click', closeModal);
document.getElementById('modalConfirmBtn')?.addEventListener('click', confirmDeleteSucursal);

// Cerrar modal haciendo clic fuera
modal?.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
});

// ============================================================
// INICIALIZACIÓN
// ============================================================

async function init() {
    currentToken = localStorage.getItem('token');
    
    if (!currentToken) {
        showToast('Sesión no encontrada', 'error');
        setTimeout(() => {
            window.location.href = '../login.html';
        }, 2000);
        return;
    }
    
    try {
        await loadAllData();
        
        loadingState.style.display = 'none';
        mainContent.style.display = 'block';
        
    } catch (error) {
        console.error('Error inicializando:', error);
        showToast('Error al cargar los datos', 'error');
        loadingState.style.display = 'none';
        mainContent.style.display = 'block';
    }
}

init();
console.log('Sucursales Page Loaded');