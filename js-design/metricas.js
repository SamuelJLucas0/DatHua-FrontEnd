import { getSucursales, getAgentesBySucursal } from "../js/authService.js";

// Variables globales
let sucursales = [];
let agentes = [];
let currentChart = null;
let currentToken = null;

// Datos estáticos de métricas (simulados)
const generateMetricsData = (sucursalesList, agentesList) => {
    const now = new Date();
    const hours = ['2:00', '3:00', '4:00', '5:00', '6:00', '7:00', '8:00', '9:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'];
    
    const metrics = [];
    
    // Generar datos para las últimas 6 horas (simplificado)
    for (let i = 0; i < hours.length; i++) {
        const hora = hours[i];
        const baseLatency = Math.sin(i * 0.3) * 30 + 45;
        const baseTraffic = Math.sin(i * 0.2) * 100 + 250;
        const baseLoss = Math.abs(Math.sin(i * 0.5)) * 5;
        const baseJitter = Math.sin(i * 0.4) * 10 + 15;
        
        metrics.push({
            timestamp: hora,
            latency: Math.floor(baseLatency + (Math.random() * 20 - 10)),
            traffic: Math.floor(baseTraffic + (Math.random() * 50 - 25)),
            loss: parseFloat((baseLoss + (Math.random() * 3 - 1.5)).toFixed(1)),
            jitter: Math.floor(baseJitter + (Math.random() * 8 - 4))
        });
    }
    
    return metrics;
};

// Datos por sucursal
const generateSucursalMetrics = (sucursal) => {
    const status = sucursal.status || 'Normal';
    let baseLatency, baseTraffic, baseLoss;
    
    switch(status) {
        case 'Critico':
            baseLatency = 180;
            baseTraffic = 80;
            baseLoss = 25;
            break;
        case 'Advertencia':
            baseLatency = 100;
            baseTraffic = 150;
            baseLoss = 12;
            break;
        default:
            baseLatency = 45;
            baseTraffic = 280;
            baseLoss = 2;
    }
    
    return {
        latency: Math.floor(baseLatency + (Math.random() * 30 - 15)),
        traffic: Math.floor(baseTraffic + (Math.random() * 40 - 20)),
        loss: parseFloat((baseLoss + (Math.random() * 5 - 2.5)).toFixed(1)),
        jitter: Math.floor(Math.random() * 20 + 5)
    };
};

// Datos por agente
const generateAgenteMetrics = (agente) => {
    const status = agente.status || 'Activo';
    let performance = 95;
    
    if (status === 'Advertencia') performance = 70;
    if (status === 'Inactivo') performance = 40;
    
    return {
        performance: performance,
        latency: Math.floor(Math.random() * 100 + 20),
        uptime: performance
    };
};

// Elementos DOM
const loadingState = document.getElementById('loadingState');
const mainContent = document.getElementById('mainContent');
const avgLatencySpan = document.getElementById('avgLatency');
const totalTrafficSpan = document.getElementById('totalTraffic');
const avgLossSpan = document.getElementById('avgLoss');
const availabilitySpan = document.getElementById('availability');
const sucursalFilter = document.getElementById('sucursalFilter');
const agenteFilter = document.getElementById('agenteFilter');
const metricType = document.getElementById('metricType');
const timeRangeSelect = document.getElementById('timeRangeSelect');
const lastUpdateSpan = document.getElementById('lastUpdate');
const refreshBtn = document.getElementById('refreshMetricsBtn');
const exportDataBtn = document.getElementById('exportDataBtn');
const sucursalesStatsDiv = document.getElementById('sucursalesStats');
const topAgentsDiv = document.getElementById('topAgents');
const metricsTableBody = document.getElementById('metricsTableBody');

// Toast
const toast = document.getElementById('toast');
let metricsData = null;
let currentMetrics = null;

function showToast(message, type = 'success') {
    toast.className = `toast ${type}`;
    toast.querySelector('#toastMessage').textContent = message;
    toast.style.display = 'block';
    setTimeout(() => {
        toast.style.display = 'none';
    }, 3000);
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function updateLastUpdate() {
    const now = new Date();
    lastUpdateSpan.textContent = `Última actualización: ${now.toLocaleTimeString()}`;
}

async function loadSucursalesAndAgentes() {
    currentToken = localStorage.getItem('token');
    
    if (!currentToken) {
        showToast('Sesión no encontrada', 'error');
        setTimeout(() => {
            window.location.href = '../login.html';
        }, 2000);
        return;
    }
    
    try {
        const res = await getSucursales(currentToken);
        sucursales = res.data || res;
        
        if (!Array.isArray(sucursales)) {
            sucursales = [];
        }
        
        // Cargar agentes por sucursal
        agentes = [];
        for (const sucursal of sucursales) {
            const agentesRes = await getAgentesBySucursal(sucursal.sucursalId, currentToken);
            let agentesList = [];
            
            if (agentesRes && agentesRes.data && agentesRes.data.data) {
                agentesList = agentesRes.data.data;
            } else if (agentesRes && agentesRes.data && Array.isArray(agentesRes.data)) {
                agentesList = agentesRes.data;
            }
            
            agentesList.forEach(agente => {
                agentes.push({
                    ...agente,
                    sucursalNombre: sucursal.name,
                    sucursalId: sucursal.sucursalId
                });
            });
        }
        
        // Llenar filtros
        sucursalFilter.innerHTML = '<option value="all">Todas las sucursales</option>';
        sucursales.forEach(s => {
            sucursalFilter.innerHTML += `<option value="${s.sucursalId}">${escapeHtml(s.name)}</option>`;
        });
        
        sucursalFilter.addEventListener('change', updateAgenteFilter);
        
        return true;
        
    } catch (error) {
        console.error('Error cargando datos:', error);
        showToast('Error al cargar datos', 'error');
        return false;
    }
}

function updateAgenteFilter() {
    const sucursalId = parseInt(sucursalFilter.value);
    
    if (sucursalId === 'all') {
        agenteFilter.disabled = false;
        agenteFilter.innerHTML = '<option value="all">Todos los agentes</option>';
        agentes.forEach(agente => {
            agenteFilter.innerHTML += `<option value="${agente.agenteId}">${escapeHtml(agente.name)} (${escapeHtml(agente.sucursalNombre)})</option>`;
        });
    } else {
        const filteredAgentes = agentes.filter(a => a.sucursalId === sucursalId);
        if (filteredAgentes.length === 0) {
            agenteFilter.disabled = true;
            agenteFilter.innerHTML = '<option value="all">No hay agentes</option>';
        } else {
            agenteFilter.disabled = false;
            agenteFilter.innerHTML = '<option value="all">Todos los agentes</option>';
            filteredAgentes.forEach(agente => {
                agenteFilter.innerHTML += `<option value="${agente.agenteId}">${escapeHtml(agente.name)}</option>`;
            });
        }
    }
    
    updateMetrics();
}

function generateMetrics() {
    const metrics = generateMetricsData(sucursales, agentes);
    const totalMetrics = metrics.length;
    
    // Calcular promedios
    const avgLatency = metrics.reduce((sum, m) => sum + m.latency, 0) / totalMetrics;
    const avgTraffic = metrics.reduce((sum, m) => sum + m.traffic, 0) / totalMetrics;
    const avgLoss = metrics.reduce((sum, m) => sum + m.loss, 0) / totalMetrics;
    
    // Disponibilidad simulada (100% - pérdida promedio)
    const availability = 100 - avgLoss;
    
    return {
        timeline: metrics.map(m => m.timestamp),
        latency: metrics.map(m => m.latency),
        traffic: metrics.map(m => m.traffic),
        loss: metrics.map(m => m.loss),
        jitter: metrics.map(m => m.jitter),
        avgLatency: avgLatency.toFixed(0),
        avgTraffic: avgTraffic.toFixed(0),
        avgLoss: avgLoss.toFixed(1),
        availability: availability.toFixed(1)
    };
}

function updateKPIs() {
    if (!currentMetrics) return;
    
    avgLatencySpan.textContent = currentMetrics.avgLatency;
    totalTrafficSpan.textContent = currentMetrics.avgTraffic;
    avgLossSpan.textContent = currentMetrics.avgLoss;
    availabilitySpan.textContent = currentMetrics.availability;
}

function updateChart() {
    const ctx = document.getElementById('mainChart').getContext('2d');
    const selectedMetric = metricType.value;
    
    if (currentChart) {
        currentChart.destroy();
    }
    
    let data, label, unit, color;
    
    switch(selectedMetric) {
        case 'latency':
            data = currentMetrics.latency;
            label = 'Latencia';
            unit = 'ms';
            color = '#ff6b35';
            break;
        case 'traffic':
            data = currentMetrics.traffic;
            label = 'Tráfico';
            unit = 'MB/s';
            color = '#2563eb';
            break;
        case 'loss':
            data = currentMetrics.loss;
            label = 'Pérdida de paquetes';
            unit = '%';
            color = '#ef4444';
            break;
        case 'jitter':
            data = currentMetrics.jitter;
            label = 'Jitter';
            unit = 'ms';
            color = '#10b981';
            break;
        default:
            data = currentMetrics.latency;
            label = 'Latencia';
            unit = 'ms';
            color = '#ff6b35';
    }
    
    currentChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: currentMetrics.timeline,
            datasets: [{
                label: `${label} (${unit})`,
                data: data,
                borderColor: color,
                backgroundColor: `${color}20`,
                fill: true,
                tension: 0.4,
                pointBackgroundColor: color,
                pointBorderColor: 'white',
                pointRadius: 4,
                pointHoverRadius: 6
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
                            return `${label}: ${context.raw} ${unit}`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: `${label} (${unit})`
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

function updateSucursalesStats() {
    if (!sucursales.length) return;
    
    sucursalesStatsDiv.innerHTML = sucursales.map(sucursal => {
        const metrics = generateSucursalMetrics(sucursal);
        const statusClass = sucursal.status?.toLowerCase() || 'normal';
        
        return `
            <div class="stat-card">
                <div class="stat-card-header">
                    <h4>
                        <div class="status-indicator-card ${statusClass}"></div>
                        ${escapeHtml(sucursal.name)}
                    </h4>
                    <span class="stat-badge">${sucursal.status || 'Normal'}</span>
                </div>
                <div class="stat-metrics">
                    <div class="stat-metric">
                        <div class="stat-metric-label">Latencia</div>
                        <div class="stat-metric-value">${metrics.latency}</div>
                        <div class="stat-metric-unit">ms</div>
                    </div>
                    <div class="stat-metric">
                        <div class="stat-metric-label">Tráfico</div>
                        <div class="stat-metric-value">${metrics.traffic}</div>
                        <div class="stat-metric-unit">MB/s</div>
                    </div>
                    <div class="stat-metric">
                        <div class="stat-metric-label">Pérdida</div>
                        <div class="stat-metric-value">${metrics.loss}</div>
                        <div class="stat-metric-unit">%</div>
                    </div>
                    <div class="stat-metric">
                        <div class="stat-metric-label">Jitter</div>
                        <div class="stat-metric-value">${metrics.jitter}</div>
                        <div class="stat-metric-unit">ms</div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function updateTopAgentes() {
    if (!agentes.length) return;
    
    const agentesWithMetrics = agentes.map(agente => ({
        ...agente,
        metrics: generateAgenteMetrics(agente)
    }));
    
    const sortedAgentes = [...agentesWithMetrics].sort((a, b) => b.metrics.performance - a.metrics.performance);
    const top3 = sortedAgentes.slice(0, 3);
    
    const rankClasses = ['gold', 'silver', 'bronze'];
    
    topAgentsDiv.innerHTML = top3.map((agente, index) => `
        <div class="top-agent-item">
            <div class="agent-rank ${rankClasses[index]}">${index + 1}</div>
            <div class="agent-info">
                <div class="agent-name-rank">${escapeHtml(agente.name)}</div>
                <div class="agent-sucursal-rank">${escapeHtml(agente.sucursalNombre)}</div>
            </div>
            <div class="agent-stats-rank">
                <div class="agent-stat-rank">
                    <div class="label">Rendimiento</div>
                    <div class="value">${agente.metrics.performance}%</div>
                </div>
                <div class="agent-stat-rank">
                    <div class="label">Latencia</div>
                    <div class="value">${agente.metrics.latency}ms</div>
                </div>
                <div class="agent-stat-rank">
                    <div class="label">Uptime</div>
                    <div class="value">${agente.metrics.uptime}%</div>
                </div>
            </div>
        </div>
    `).join('');
    
    if (top3.length === 0) {
        topAgentsDiv.innerHTML = '<div class="empty-message">No hay agentes registrados</div>';
    }
}

function updateMetricsTable() {
    if (!sucursales.length) return;
    
    const tableData = [];
    const now = new Date();
    
    for (let i = 0; i < 15; i++) {
        const date = new Date(now);
        date.setHours(now.getHours() - i);
        const sucursal = sucursales[i % sucursales.length];
        const agentesSucursal = agentes.filter(a => a.sucursalId === sucursal.sucursalId);
        const agente = agentesSucursal.length > 0 ? agentesSucursal[0] : null;
        const metrics = generateSucursalMetrics(sucursal);
        
        let estado = 'Normal';
        let estadoClass = 'normal';
        
        if (metrics.loss > 20 || metrics.latency > 150) {
            estado = 'Crítico';
            estadoClass = 'critico';
        } else if (metrics.loss > 10 || metrics.latency > 100) {
            estado = 'Advertencia';
            estadoClass = 'advertencia';
        }
        
        tableData.push({
            fecha: date.toLocaleTimeString(),
            sucursal: sucursal.name,
            agente: agente ? agente.name : 'Sin agente',
            latency: metrics.latency,
            traffic: metrics.traffic,
            loss: metrics.loss,
            jitter: metrics.jitter,
            estado: estado,
            estadoClass: estadoClass
        });
    }
    
    metricsTableBody.innerHTML = tableData.map(row => `
        <tr>
            <td>${row.fecha}</td>
            <td>${escapeHtml(row.sucursal)}</td>
            <td>${escapeHtml(row.agente)}</td>
            <td>${row.latency}</td>
            <td>${row.traffic}</td>
            <td>${row.loss}%</td>
            <td>${row.jitter}</td>
            <td><span class="status-badge-table ${row.estadoClass}">${row.estado}</span></td>
        </table>
    `).join('');
}

function updateMetrics() {
    currentMetrics = generateMetrics();
    updateKPIs();
    updateChart();
    updateSucursalesStats();
    updateTopAgentes();
    updateMetricsTable();
    updateLastUpdate();
}

async function init() {
    const success = await loadSucursalesAndAgentes();
    
    if (!success) {
        loadingState.style.display = 'none';
        return;
    }
    
    updateMetrics();
    
    loadingState.style.display = 'none';
    mainContent.style.display = 'block';
    
    // Event listeners
    metricType.addEventListener('change', () => updateChart());
    timeRangeSelect.addEventListener('change', () => {
        showToast('Rango de tiempo actualizado', 'success');
        updateMetrics();
    });
    refreshBtn.addEventListener('click', () => {
        updateMetrics();
        showToast('Datos actualizados', 'success');
    });
    exportDataBtn.addEventListener('click', () => {
        const modal = document.getElementById('exportModal');
        modal.style.display = 'flex';
        
        document.querySelector('#exportModal .modal-close').onclick = () => modal.style.display = 'none';
        document.getElementById('exportCSV').onclick = () => exportData('csv');
        document.getElementById('exportJSON').onclick = () => exportData('json');
        modal.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };
    });
}

function exportData(format) {
    const data = {
        sucursales: sucursales.map(s => ({ ...s, metrics: generateSucursalMetrics(s) })),
        agentes: agentes.map(a => ({ ...a, metrics: generateAgenteMetrics(a) })),
        timestamp: new Date().toISOString()
    };
    
    if (format === 'csv') {
        let csv = 'Sucursal,Estado,Latencia(ms),Tráfico(MB/s),Pérdida(%),Jitter(ms)\n';
        sucursales.forEach(s => {
            const m = generateSucursalMetrics(s);
            csv += `${s.name},${s.status},${m.latency},${m.traffic},${m.loss},${m.jitter}\n`;
        });
        
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `metricas_${new Date().toISOString()}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    } else {
        const json = JSON.stringify(data, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `metricas_${new Date().toISOString()}.json`;
        a.click();
        URL.revokeObjectURL(url);
    }
    
    document.getElementById('exportModal').style.display = 'none';
    showToast(`Datos exportados en formato ${format.toUpperCase()}`, 'success');
}

init();
console.log('Métricas Page Loaded');