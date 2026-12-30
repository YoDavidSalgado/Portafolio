import {
    getDavidExtracto,
    getSession,
    loginWithGoogle,
    logout
} from './contabilidadApi.js';
import { renderDavidExtracto } from './extractoTabla.js';

const LOCAL_ORIGINS = new Set([
        'http://127.0.0.1:5500',
        'http://127.0.0.1:4000'
    ]);

if (LOCAL_ORIGINS.has(window.location.origin)) {
    
    const profileLink = document.getElementById('profileLink');
    const accountingPanel = document.getElementById('contabilidadLocal');
    if (!profileLink || !accountingPanel) {
        throw new Error('Faltan elementos de acceso a Contabilidad en 403.html');
    }

    profileLink.classList.add('is-hidden');
    accountingPanel.hidden = false;

    const googleButton = document.getElementById('googleBtn');
    const status = document.getElementById('contabilidadStatus');
    if (!googleButton || !status) {
        throw new Error('Faltan los elementos del botón o estado de Google en 403.html');
    }

    const logoutButton = document.getElementById('logoutButton');
    const extractoForm = document.getElementById('extractoForm');
    const mesExtracto = document.getElementById('mesExtracto');
    const anoExtracto = document.getElementById('anoExtracto');
    const tablaContenedor = document.getElementById('extractoTablaContenedor');
    const extractoFilas = document.getElementById('extractoFilas');
    const generatePdfButton = document.getElementById('generatePdfButton');
    const pdfHeader = document.getElementById('pdfHeader');
    const pdfPeriod = document.getElementById('pdfPeriod');
    const pdfGenerateAt = document.getElementById('pdfGeneratedAt');
    if (
        !googleButton || 
        !status ||
        !logoutButton ||
        !extractoForm ||
        !mesExtracto ||
        !anoExtracto ||
        !tablaContenedor ||
        !extractoFilas ||
        !generatePdfButton ||
        !pdfHeader ||
        !pdfPeriod ||
        !pdfGenerateAt
    ) {
        throw new Error('Faltan elementos de Contabilidad en 403.html');
    }

    googleButton.classList.add('is-hidden');

    async function loadAccountingData(mes, ano) {
        const result = await getDavidExtracto(mes, ano);
        renderDavidExtracto(result.data, extractoFilas);

        tablaContenedor.hidden = false;
        generatePdfButton.hidden = false;
        status.textContent = `Extracto consultado para ${mes}/${ano}.`;
    }

    generatePdfButton.addEventListener('click', () => {
        const mesSeleccionado = 
            mesExtracto.options[mesExtracto.selectedIndex].textContent;

        pdfPeriod.textContent = `${mesSeleccionado} ${anoExtracto.value}`;
        pdfGenerateAt.textContent = new Intl.DateTimeFormat('es-CO', {
            dateStyle: 'long',
            timeStyle: 'medium',
            timeZone: 'America/Bogota'
        }).format(new Date());

        pdfHeader.hidden = false;
        window.print();
    });

    window.addEventListener('afterprint', () => {
        pdfHeader.hidden = true;
    });

    anoExtracto.max = String(new Date().getFullYear() + 1);

    extractoForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        status.textContent = 'Consultando el extracto...';

        try {
            await loadAccountingData(mesExtracto.value, anoExtracto.value);
        } catch (error) {
            console.error('Error al consultar el extracto:', error);
            status.textContent = 
                error instanceof Error ? error.message : 'No se pudo consultar el extracto.';
        }
    });

    async function restoreSession() {
        const sessionResult = await getSession();

        if (!sessionResult) {
            googleButton.classList.remove('is-hidden');
            return false;
        }

        if (!sessionResult.authenticated) {
            throw new Error('La API no confirmó una sesión activa.');
        }

        googleButton.classList.add('is-hidden');
        status.textContent = `Sesión activa para ${sessionResult.usuario}.`;
        extractoForm.hidden = false;
        logoutButton.hidden = false;

        return true;
    }

    status.textContent = 'Cargando inicio de sesión de Google...';

    const googleScript = document.createElement('script');
    googleScript.src = 'https://accounts.google.com/gsi/client';
    googleScript.async = true;

    googleScript.onload = async () => {
        if (!window.google?.accounts?.id) {
            status.textContent = 'No se pudo inicializar el inicio de sesión de Google.';
            return;
        }

        window.google.accounts.id.initialize({
            client_id: '1009721017953-tphlte3dpml4ulesrut0ch5q0hub87md.apps.googleusercontent.com',
            callback: async (response) => {
                if (!response.credential) {
                    status.textContent = 'Google no entregó una credencial.';
                    return;
                }

                status.textContent = 'Iniciando sesión en la API...';

                try {
                    const loginResult = await loginWithGoogle(response.credential);

                    extractoForm.hidden = false;
                    logoutButton.hidden = false;
                    googleButton.classList.add('is-hidden');
                    status.textContent = `Sesión creada para ${loginResult.usuario}.`;
                } catch (error) {
                    console.error('Error al iniciar sesión o consultar la API:', error);
                    status.textContent = 
                        error instanceof Error
                            ? error.message
                            : 'No se pudo completar la operación con la API local.';
                }
            }
        });
        
        window.google.accounts.id.renderButton(googleButton, {
            theme: 'outline',
            size: 'large',
            text: 'signin_with',
            shape: 'pill'
        });

        logoutButton.addEventListener('click', async () => {
            logoutButton.disabled = true;
            status.textContent = 'Cerrando sesión...';

            try {
                await logout();

                googleButton.classList.remove('is-hidden');
                logoutButton.hidden = true;
                extractoForm.hidden = true;
                tablaContenedor.hidden = true;
                generatePdfButton.hidden = true;
                pdfHeader.hidden = true;
                pdfPeriod.textContent = '';
                pdfGenerateAt.textContent = '';
                extractoFilas.replaceChildren();
                status.textContent = 'Sesión cerrada. Puedes iniciar sesión de nuevo.';
            } catch (error) {
                console.error('Error al cerrar sesión:', error);
                status.textContent =
                    error instanceof Error ? error.message : 'Error al cerrar la sesión.';
            } finally {
                logoutButton.disabled = false;
            }
        });
        
        try {
            const sessionRestored = await restoreSession();

            if (sessionRestored) {
                return;
            }
        } catch (error) {
            console.error('No se pudo restaurar la sesión:', error);
            status.textContent = 'No se pudo verificar la sesión con la API local.';
        }

        status.textContent = 'Inicia sesión con Google para continuar.';

    };

    googleScript.onerror = () => {
        status.textContent = 'No se pudo cargar Google. Revisa tu conexión a Internet.';
    };

    document.head.appendChild(googleScript);
}