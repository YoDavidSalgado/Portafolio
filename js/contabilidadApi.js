const API_BASE_URL = 'http://127.0.0.1:4000'

async function readJsonResponse(response) {
    let result;

    try {
        result = await response.json();
    } catch {
        throw new Error(
            `La API devolvió una respuesta que no es JSON (HTTP ${response.status}).`
        );
    }

    if (!response.ok) {
        throw new Error(
            result.message || `La API respondió con error ${response.status}.`
        );
    }

    return result;
}

export async function getSession() {
    const response = await fetch(`${API_BASE_URL}/api/auth/session`, {
        credentials: 'include'
    });

    if (response.status === 401) {
        return null;
    }

    return readJsonResponse(response);
}

export async function loginWithGoogle(credential) {
    const response = await fetch(`${API_BASE_URL}/api/auth/google`, {
        method: 'POST',
        credentials: 'include',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ credential })
    });

    return readJsonResponse(response);
}

export async function logout() {
    const response = await fetch(`${API_BASE_URL}/api/auth/logout`, {
        method: 'POST',
        credentials: 'include'
    });

    return readJsonResponse(response);
}

export async function getDavidExtracto(mes, ano) {
    const params = new URLSearchParams({ mes, ano });
    const response = await fetch(
        `${API_BASE_URL}/api/kpis/resumen?${params}`,
        { credentials: 'include' }
    );

    const result = await readJsonResponse(response);

    if (!Array.isArray(result.data)) {
        throw new Error('La API no devolvió una lista de movimientos.');
    }

    return result;
}