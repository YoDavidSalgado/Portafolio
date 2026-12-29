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
    if (!googleButton || !status || !accountingData || !logoutButton) {
        throw new Error('Faltan elementos de Contabilidad en 403.html');
    }

    googleButton.classList.add('is-hidden');

    async function loadAccountingData() {
        const apiResponse = await fetch (`${API_BASE_URL}/api/kpis/resumen`, {
            credentials: 'include'
        });

        const result = await apiResponse.json();

        if (!apiResponse.ok) {
            throw new Error(
                result.message || `La API respondió con error ${apiResponse.status}.`
            );
        }

        status.textContent = `Consulta autorizada para ${result.usuario}.`;
        accountingData.textContent = JSON.stringify(result.data,null, 2);
        accountingData.hidden = false;
    }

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

        await loadAccountingData();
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

                    logoutButton.hidden = false;
                    googleButton.classList.add('is-hidden');
                    status.textContent = `Sesión creada para ${loginResult.usuario}.`;
                    await loadAccountingData();                 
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