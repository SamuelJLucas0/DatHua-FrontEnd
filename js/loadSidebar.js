let sidebarLoaded = false; // Bandera para evitar carga múltiple

async function loadSidebar() {

    // Evitar cargar el sidebar múltiples veces
    if (sidebarLoaded) {
        console.log("Sidebar already loaded, skipping...");
        return;
    }

    const sidebarContainer = document.getElementById("sidebar-container");

    if (!sidebarContainer) {
        console.error("Sidebar container not found");
        return;
    }

    try {
        const response = await fetch("../components/sidebar.html");
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const html = await response.text();
        sidebarContainer.innerHTML = html;

        // Verificar si el CSS ya está añadido
        if (!document.querySelector('link[href="../components/sidebar.css"]')) {
            const css = document.createElement("link");
            css.rel = "stylesheet";
            css.href = "../components/sidebar.css";
            document.head.appendChild(css);
        }

        // Verificar si el script ya está añadido
        if (!document.querySelector('script[src="../components/sidebar.js"]')) {
            const script = document.createElement("script");
            script.src = "../components/sidebar.js";
            script.onload = () => {
                if (window.initializeSidebar) {
                    window.initializeSidebar();
                }
                if (window.loadUserFromToken) {
                    window.loadUserFromToken();
                }
            };
            document.body.appendChild(script);
        } else {
            // Si el script ya existe, solo inicializar
            if (window.initializeSidebar) {
                window.initializeSidebar();
            }
            if (window.loadUserFromToken) {
                window.loadUserFromToken();
            }
        }

        sidebarLoaded = true; // Marcar como cargado

    } catch (error) {
        console.error("Error loading sidebar:", error);
    }
}

// Ejecutar solo una vez cuando el DOM esté listo
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadSidebar);
} else {
    loadSidebar();
}