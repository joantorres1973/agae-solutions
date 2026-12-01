<?php
/**
 * Configuración de Gemini AI para AGAE SOLUTIONS.
 * ⚠️ Pega tu API Key de Google AI Studio en 'api_key', o configúrala desde el botón "Configurar IA" en la plataforma.
 * Este archivo está protegido contra acceso directo desde el navegador.
 */
if (!defined('AGAE_IA')) {
    http_response_code(404);
    exit;
}

return [
    'api_key' => 'PEGA_AQUI_TU_GEMINI_API_KEY',
    'model' => 'gemini-3.8-flash',
];
