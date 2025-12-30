// CONFIGURACIÓN: Reemplaza con la URL de tu implementación de Google Apps Script
const API_URL = 'https://script.google.com/macros/s/AKfycbzIkeUdo47fV2MWIjLqdnDATHi3LNX3gL5ZfPZSsxny9M6w0kodJUktyLOho_OV11BMkw/exec';

// Referencias al DOM
const loginScreen = document.getElementById('login-screen');
const dashboardScreen = document.getElementById('dashboard-screen');
const loginForm = document.getElementById('login-form');
const routesContainer = document.getElementById('routes-container');

/**
 * INICIALIZACIÓN
 * Comprueba si el usuario ya está logueado al cargar la página
 */
document.addEventListener('DOMContentLoaded', () => {
    const idSocio = localStorage.getItem('id_socio');
    if (idSocio) {
        showDashboard();
    }
});

/**
 * LÓGICA DE AUTENTICACIÓN (POST)
 */
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    const payload = {
        action: 'login',
        email: email,
        password: password
    };

    try {
        // GAS requiere redirect: 'follow' para manejar el redireccionamiento 302
        const response = await fetch(API_URL, {
            method: 'POST',
            mode: 'no-cors', // Importante para evitar bloqueos CORS en POST con GAS
            body: JSON.stringify(payload)
        });

        /* 
           Nota técnica: Debido a que GAS no envía cabeceras CORS en POST con JSON,
           se realiza una segunda validación o se maneja el éxito asumiendo que si no hay error
           de red, intentamos recuperar los datos. 
           Mejor aproximación para producción con GAS:
        */
        
        const res = await fetch(`${API_URL}?action=loginCheck&email=${email}&pass=${password}`);
        const result = await res.json();

        if (result.status === 'success') {
            localStorage.setItem('id_socio', result.id_socio);
            localStorage.setItem('rol', result.rol);
            localStorage.setItem('nombre', result.nombre);
            showDashboard();
        } else {
            alert('Credenciales inválidas');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error de conexión con el Backend');
    }
});

/**
 * VISTAS Y RENDERIZADO
 */
async function showDashboard() {
    loginScreen.classList.add('hidden');
    dashboardScreen.classList.remove('hidden');
    await loadRoutes();
}

/**
 * LECTURA DE RUTAS (GET)
 */
async function loadRoutes() {
    routesContainer.innerHTML = '<p class="col-span-full text-center animate-pulse">Cargando rutas...</p>';

    try {
        const response = await fetch(`${API_URL}?action=getRoutes`, {
            method: 'GET',
            redirect: 'follow'
        });
        
        const routes = await response.json();
        renderRoutes(routes);
    } catch (error) {
        console.error('Error al cargar rutas:', error);
        routesContainer.innerHTML = '<p class="text-red-500">Error al conectar con la base de datos.</p>';
    }
}

function renderRoutes(routes) {
    if (routes.length === 0) {
        routesContainer.innerHTML = '<p class="col-span-full text-center">No hay rutas programadas.</p>';
        return;
    }

    routesContainer.innerHTML = routes.map(route => `
        <div class="bg-slate-900 p-6 rounded-xl border border-slate-800 card-route hover:shadow-lg hover:shadow-amber-500/10 transition-all">
            <div class="flex justify-between items-start mb-4">
                <h3 class="text-xl font-bold text-amber-500">${route.nombre_ruta}</h3>
                <span class="bg-slate-800 text-slate-300 text-xs px-2 py-1 rounded border border-slate-700">
                    ${formatDate(route.fecha)}
                </span>
            </div>
            <p class="text-slate-400 text-sm mb-4 line-clamp-2">${route.descripcion}</p>
            <div class="grid grid-cols-2 gap-4 text-xs font-mono text-slate-300">
                <div class="flex items-center">
                    <span class="mr-2">📍</span> ${route.destino}
                </div>
                <div class="flex items-center">
                    <span class="mr-2">🏁</span> ${route.distancia_km} KM
                </div>
            </div>
        </div>
    `).join('');
}

/**
 * UTILIDADES
 */
function logout() {
    localStorage.clear();
    location.reload();
}

function formatDate(dateString) {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString('es-ES', options);
}