const COLUMNAS_DAVID = [
    'Deudor',
    'Acreedor',
    'Compra',
    'Cuota',
    'Valor',
    'DiaPago',
    'Entidad'
];

const formatoMoneda = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
});

function formatearCelda(columna, valor) {
    if (valor === null || valor === undefined) {
        return '';
    }

    if (columna === 'Valor') {
        if (typeof valor !== 'number' || !Number.isFinite(valor)) {
            throw new Error('La API devolvió un valor de moneda no numérico.');
        }

        return formatoMoneda.format(valor);
    }

    return String(valor);
}

export function renderDavidExtracto(filas, cuerpoTabla) {
    if (!Array.isArray(filas)) {
        throw new Error('El extracto de David debe ser una lista de filas.');
    }

    cuerpoTabla.replaceChildren();

    if (filas.length === 0) {
        const fila = document.createElement('tr');
        const celda = document.createElement('td');

        celda.colSpan = COLUMNAS_DAVID.length;
        celda.textContent = 'No hay movimientos para el período seleccionado.';
        fila.append(celda);
        cuerpoTabla.append(fila);
        return;
    }

    for (const movimiento of filas) {
        const fila = document.createElement('tr');

        for (const columna of COLUMNAS_DAVID) {
            const celda = document.createElement('td');
            celda.textContent = formatearCelda(columna, movimiento[columna]);
            fila.append(celda);
        }

        cuerpoTabla.append(fila);
    }
}