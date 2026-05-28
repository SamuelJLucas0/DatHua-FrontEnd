import { getSucursales, getAgentesBySucursal, deleteAgente } from "../js/authService.js";

// Variables globales
let allAgentes = [];
let sucursalesMap = new Map();
let currentToken = null;

// Elementos DOM
const loadingState = document.getElementById('loadingState');
const mainContent = document.getElementById('mainContent');
const totalAgentesSpan = document.getElementById('totalAgentes');
const agentesActivosSpan = document.getElementById('agentesActivos');
const agentesAdvertenciaSpan = document.getElementById('agentesAdvertencia');
const agentesInactivosSpan = document.getElementById('agentesInactivos');
const agentesListDiv = document.getElementById('agentesList');
const emptyStateDiv = document.getElementById('emptyState');
const searchInput = document.getElementById('searchInput');
const statusFilter = document.getElementById('statusFilter');
const sucursalFilter = document.getElementById('sucursalFilter');
const refreshBtn = document.getElementById('refreshBtn');
const createAgentBtn = document.getElementById('createAgentBtn');

// Modal
const modal = document.getElementById('confirmModal');
let pendingAgenteId = null;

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

function showModal(agenteId, agenteName) {
    pendingAgenteId = agenteId;
    const modalMessage = document.getElementById('modalMessage');
    modalMessage.textContent = `¿Estás seguro de eliminar el agente "${agenteName}"?`;
    
    modal.style.display = 'flex';
}

function closeModal() {
    modal.style.display = 'none';
    pendingAgenteId = null;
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
    return date.toLocaleDateString('es-MX', { day: '2-digit', month: 'short' });
}

// ============================================================
// CARGA DE DATOS
// ============================================================

async function loadSucursales() {
    try {
        const result = await getSucursales(currentToken);
        const sucursales = result.data || result;
        
        sucursalesMap.clear();
        if (Array.isArray(sucursales)) {
            sucursales.forEach(s => {
                sucursalesMap.set(s.sucursalId, {
                    name: s.name,
                    location: s.location
                });
            });
        }
        
        // Llenar filtro de sucursales
        const filterSelect = document.getElementById('sucursalFilter');
        filterSelect.innerHTML = '<option value="all">Todas las sucursales</option>';
        
        sucursalesMap.forEach((value, id) => {
            filterSelect.innerHTML += `<option value="${id}">${escapeHtml(value.name)}</option>`;
        });
        
        return sucursales;
    } catch (error) {
        console.error('Error cargando sucursales:', error);
        return [];
    }
}

async function loadAllAgentes() {
    try {
        const sucursales = await loadSucursales();
        
        if (!Array.isArray(sucursales) || sucursales.length === 0) {
            allAgentes = [];
            return;
        }
        
        // Obtener agentes de cada sucursal
        const agentesPromises = sucursales.map(async (sucursal) => {
            try {
                const result = await getAgentesBySucursal(sucursal.sucursalId, currentToken);
                let agentes = [];
                
                if (result && result.data && result.data.data) {
                    agentes = Array.isArray(result.data.data) ? result.data.data : [];
                } else if (result && result.data && Array.isArray(result.data)) {
                    agentes = result.data;
                } else if (Array.isArray(result)) {
                    agentes = result;
                }
                
                // Agregar información de la sucursal a cada agente
                return agentes.map(agente => ({
                    ...agente,
                    sucursalNombre: sucursal.name,
                    sucursalLocation: sucursal.location
                }));
            } catch (error) {
                console.error(`Error cargando agentes de sucursal ${sucursal.sucursalId}:`, error);
                return [];
            }
        });
        
        const resultados = await Promise.all(agentesPromises);
        allAgentes = resultados.flat();
        
        // Actualizar KPIs
        updateKPIs();
        
        // Renderizar tabla
        renderAgentesTable();
        
        return allAgentes;
        
    } catch (error) {
        console.error('Error cargando agentes:', error);
        showToast('Error al cargar los agentes', 'error');
        return [];
    }
}

function updateKPIs() {
    const total = allAgentes.length;
    const activos = allAgentes.filter(a => a.status === 'Activo').length;
    const advertencia = allAgentes.filter(a => a.status === 'Advertencia').length;
    const inactivos = allAgentes.filter(a => a.status === 'Inactivo').length;
    
    totalAgentesSpan.textContent = total;
    agentesActivosSpan.textContent = activos;
    agentesAdvertenciaSpan.textContent = advertencia;
    agentesInactivosSpan.textContent = inactivos;
}

// ============================================================
// FILTRADO Y RENDERIZADO
// ============================================================

function filterAgentes() {
    const searchTerm = searchInput.value.toLowerCase();
    const status = statusFilter.value;
    const sucursalId = sucursalFilter.value;
    
    let filtered = [...allAgentes];
    
    // Filtrar por búsqueda
    if (searchTerm) {
        filtered = filtered.filter(a => 
            a.name.toLowerCase().includes(searchTerm) ||
            (a.ipAddress && a.ipAddress.toLowerCase().includes(searchTerm))
        );
    }
    
    // Filtrar por estado
    if (status !== 'all') {
        filtered = filtered.filter(a => a.status === status);
    }
    
    // Filtrar por sucursal
    if (sucursalId !== 'all') {
        filtered = filtered.filter(a => a.sucursalId === parseInt(sucursalId));
    }
    
    return filtered;
}

function renderAgentesTable() {
    const filtered = filterAgentes();
    
    if (filtered.length === 0) {
        agentesListDiv.style.display = 'none';
        emptyStateDiv.style.display = 'block';
        return;
    }
    
    agentesListDiv.style.display = 'block';
    emptyStateDiv.style.display = 'none';
    
    agentesListDiv.innerHTML = filtered.map(agente => {
        const statusClass = agente.status?.toLowerCase() || 'inactivo';
        const statusIcon = agente.status === 'Activo' ? 'fa-circle-check' : 
                          (agente.status === 'Advertencia' ? 'fa-triangle-exclamation' : 'fa-circle');
        
        return `
            <div class="table-row" data-agente-id="${agente.agenteId}">
                <div class="col-status">
                    <div class="status-indicator ${statusClass}"></div>
                    <span class="status-text ${statusClass}">${agente.status || 'Inactivo'}</span>
                </div>
                <div class="col-name">
                    <i class="fas fa-microchip"></i>
                    ${escapeHtml(agente.name)}
                </div>
                <div class="col-ip">${agente.ipAddress || 'N/A'}</div>
                <div class="col-sucursal">
                    <i class="fas fa-building"></i>
                    ${escapeHtml(agente.sucursalNombre || 'N/A')}
                </div>
                <div class="col-location">
                    <i class="fas fa-location-dot"></i>
                    ${escapeHtml(agente.sucursalLocation || 'No especificada')}
                </div>
                <div class="col-created">${formatDate(agente.createdAt)}</div>
                <div class="col-actions">
                    <button class="action-btn view" onclick="window.location.href='sucursal-detalle.html?sucursalId=${agente.sucursalId}'" title="Ver sucursal">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="action-btn edit" onclick="window.location.href='editar-agente.html?agenteId=${agente.agenteId}'" title="Editar">
                        <i class="fas fa-pencil-alt"></i>
                    </button>
                    <button class="action-btn delete" data-agente-id="${agente.agenteId}" data-agente-name="${escapeHtml(agente.name)}" title="Eliminar">
                        <i class="fas fa-trash-alt"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');
    
    // Agregar event listeners a botones de eliminar
    document.querySelectorAll('.action-btn.delete').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const agenteId = parseInt(btn.dataset.agenteId);
            const agenteName = btn.dataset.agenteName;
            showModal(agenteId, agenteName);
        });
    });
}

// ============================================================
// ELIMINAR AGENTE
// ============================================================

async function confirmDeleteAgente() {
    if (!pendingAgenteId) return;
    
    try {
        const result = await deleteAgente(pendingAgenteId, currentToken);
        
        if (result.status === 200 || result.status === 204) {
            showToast('✅ Agente eliminado exitosamente', 'success');
            await loadAllAgentes();
        } else {
            const errorMsg = result.data?.message || 'Error al eliminar el agente';
            showToast(`❌ ${errorMsg}`, 'error');
        }
    } catch (error) {
        console.error(error);
        showToast('❌ Error al eliminar el agente', 'error');
    } finally {
        closeModal();
    }
}

// ============================================================
// EVENT LISTENERS
// ============================================================

searchInput.addEventListener('input', () => {
    renderAgentesTable();
});

statusFilter.addEventListener('change', () => {
    renderAgentesTable();
});

sucursalFilter.addEventListener('change', () => {
    renderAgentesTable();
});

refreshBtn.addEventListener('click', async () => {
    refreshBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
    await loadAllAgentes();
    refreshBtn.innerHTML = '<i class="fas fa-sync-alt"></i>';
    showToast('Datos actualizados', 'success');
});

createAgentBtn.addEventListener('click', () => {
    // Si hay sucursales, mostrar modal para elegir sucursal
    if (sucursalesMap.size === 0) {
        showToast('Primero debes crear una sucursal', 'error');
        return;
    }
    
    if (sucursalesMap.size === 1) {
        const [sucursalId] = sucursalesMap.keys();
        window.location.href = `editar-agente.html?new=true&sucursalId=${sucursalId}`;
    } else {
        // Crear selector de sucursal
        const sucursalesList = Array.from(sucursalesMap.entries()).map(([id, data]) => 
            `<option value="${id}">${escapeHtml(data.name)}</option>`
        ).join('');
        
        const modalContent = `
            <div class="modal-content" style="max-width: 400px;">
                <div class="modal-header">
                    <h3><i class="fas fa-plus"></i> Seleccionar sucursal</h3>
                    <button class="modal-close" id="selectSucursalClose">&times;</button>
                </div>
                <div class="modal-body">
                    <p>¿En qué sucursal deseas agregar el nuevo agente?</p>
                    <select id="selectSucursal" style="width: 100%; padding: 12px; margin-top: 15px; border-radius: 8px; border: 1px solid var(--border);">
                        ${sucursalesList}
                    </select>
                </div>
                <div class="modal-footer">
                    <button id="selectSucursalCancel" class="btn-secondary">Cancelar</button>
                    <button id="selectSucursalConfirm" class="btn-primary">Continuar</button>
                </div>
            </div>
        `;
        
        const tempModal = document.createElement('div');
        tempModal.className = 'modal';
        tempModal.style.display = 'flex';
        tempModal.innerHTML = modalContent;
        document.body.appendChild(tempModal);
        
        const closeSelector = () => tempModal.remove();
        
        tempModal.querySelector('#selectSucursalClose').onclick = closeSelector;
        tempModal.querySelector('#selectSucursalCancel').onclick = closeSelector;
        tempModal.querySelector('#selectSucursalConfirm').onclick = () => {
            const selectedId = tempModal.querySelector('#selectSucursal').value;
            window.location.href = `editar-agente.html?new=true&sucursalId=${selectedId}`;
        };
        tempModal.onclick = (e) => { if (e.target === tempModal) closeSelector(); };
    }
});

// Modal event listeners
document.querySelector('.modal-close')?.addEventListener('click', closeModal);
document.getElementById('modalCancelBtn')?.addEventListener('click', closeModal);
document.getElementById('modalConfirmBtn')?.addEventListener('click', confirmDeleteAgente);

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
        await loadAllAgentes();
        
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
console.log('Agentes Page Loaded');