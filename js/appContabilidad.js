const LOCAL_ORIGINS = new Set([
        'http://127.0.0.1:5500',
        'http://127.0.0.1:4000'
    ]);

const API_BASE_URL = 'http://127.0.0.1:4000';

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

    const accountingData = document.getElementById('contabilidadData');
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
        !accountingData || 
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

    const currencyFormatter = new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    });

    async function loadAccountingData(mes, ano) {
        const params = new URLSearchParams({mes, ano});
        const apiResponse = await fetch (`${API_BASE_URL}/api/kpis/resumen?${params}`, {
            credentials: 'include'
        });

        const result = await apiResponse.json();

        if (!apiResponse.ok) {
            throw new Error(
                result.message || `La API respondió con error ${apiResponse.status}.`
            );
        }

        if (!Array.isArray(result.data)) {
            throw new Error('La respuesta de la API no contiene una lista de movimientos.');
        }

        const columnas = [
            'Deudor',
            'Acreedor',
            'Compra',
            'Cuota',
            'Valor',
            'DiaPago',
            'Entidad'
        ];

        extractoFilas.replaceChildren();

        if (result.data.length === 0) {
            const fila = document.createElement('tr');
            const celda = document.createElement('td');

            celda.colSpan = columnas.length;
            celda.textContent = 'No hay movimientos para el periodo seleccionado.';
            fila.append(celda);
            extractoFilas.append(fila);
        } else {
            for (const movimiento of result.data) {
                const fila = document.createElement('tr');

                for (const columna of columnas) {
                    const celda = document.createElement('td');
                    const valor = movimiento[columna];

                    if (valor === null || valor === undefined) {
                        celda.textContent = '';
                    } else if (columna === 'Valor') {
                        const valorNumerico = Number(valor);

                        if (!Number.isFinite(valorNumerico)) {
                            throw new Error('La API devolvió un valor de moneda no númerico.');
                        }

                        celda.textContent = currencyFormatter.format(valorNumerico);
                    } else {
                        celda.textContent = String(valor);
                    }

                    fila.append(celda);
                }

                extractoFilas.append(fila);
            }
        }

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
        const sessionResponse = await fetch(`${API_BASE_URL}/api/auth/session`, {
            credentials: 'include'
        });

        if (sessionResponse.status === 401) {
            googleButton.classList.remove('is-hidden');
            return false;
        }

        const sessionResult = await sessionResponse.json();

        if (!sessionResponse.ok) {
            throw new Error(
                sessionResult.message || 'No se pudo verificar la sesión.'
            );
        }

        googleButton.classList.add('is-hidden');
        status.textContent = `Sesión activa para ${sessionResult.usuario}.`;

        extractoForm.hidden = false;
        logoutButton.hidden = false;
        status.textContent = `Sesión activa para ${sessionResult.usuario}.`;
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
                    const loginResponse = await fetch(`${API_BASE_URL}/api/auth/google`, {
                        method: 'POST',
                        credentials: 'include',
                        headers: {
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({ credential: response.credential })
                    });

                    const loginResult = await loginResponse.json();

                    if (!loginResponse.ok) {
                        status.textContent =
                            loginResult.message || `Error de inicio de sesión (${loginResponse.status}).`;
                        return;
                    }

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
                const response = await fetch(`${API_BASE_URL}/api/auth/logout`, {
                    method: 'POST',
                    credentials: 'include'
                });

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(result.message || 'No se pudo cerrar la sesión.');
                }

                googleButton.classList.remove('is-hidden');
                logoutButton.hidden = true;
                accountingData.textContent = '';
                accountingData.hidden = true;
                extractoForm.hidden = true;
                tablaContenedor.hidden = true;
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