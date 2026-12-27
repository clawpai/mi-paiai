<div align="center">

# ⚙️ Guía de configuración e instalación (Español)

**🌐 Idiomas / Languages (7):**
[🇨🇳 简体中文](../../CONFIGURATION.md) ·
[🇺🇸 English](../en/CONFIGURATION.md) ·
[🇯🇵 日本語](../ja/CONFIGURATION.md) ·
[🇰🇷 한국어](../ko/CONFIGURATION.md) ·
[🇩🇪 Deutsch](../de/CONFIGURATION.md) ·
[🇫🇷 Français](../fr/CONFIGURATION.md) ·
**🇪🇸 Español**

[← Volver al README en español](../../../README.es.md) · [Ejemplo YAML](../../../config.example.yaml)

</div>

---

> [!TIP]
> **`mi-paiai` es 100 % gratuito y Open Source (licencia MIT).** Toda la configuración se realiza desde la consola web y al guardar se **recargan los workers en caliente sin reiniciar el contenedor Docker**.

## 1. Secciones de la consola web

| Sección | Función |
|---|---|
| 📊 **Resumen** | Estado general, indicadores por altavoz, resumen de configuración y últimos 5 registros |
| 🔊 **Altavoces** | Cuentas Xiaomi independientes, nombres de dispositivo (`did`), modelos, niveles de razonamiento y **reinicio individual** |
| 🤖 **Servicios IA** | 35+ proveedores preconfigurados o URL compatible con OpenAI, **prueba de conexión (latencia)**, importación `/models` y orden por voz |
| 💬 **Diálogo** | Prompt del sistema (personalidad) y palabras clave de activación (hasta 20) |
| 🔈 **Síntesis de voz (TTS)** | Preajustes por modelo y `TTS Command (SIID/AIID)` personalizable (`L05C=[5,3]`, `LX06=[5,1]`, `OH2P=[7,3]`, sobrescribible por altavoz), Volcano Engine TTS y **vista previa de audio en el navegador** |
| 📜 **Registros en vivo** | Filtro por altavoz/tipo, desplazamiento automático inteligente y limpieza con un clic |

---

## 2. Configurar servicio IA y orden de modelos

1. Abre **Servicios IA** y elige un proveedor (OpenAI, Claude, Gemini, DeepSeek, Grok, GLM, Qwen, OpenRouter, Ollama, LM Studio o Personalizado).
2. Introduce tu `API Base URL` (normalmente terminada en `/v1`) y tu `API Key` (las claves guardadas nunca se devuelven al navegador; dejarlo vacío conserva el valor guardado).
3. Pulsa **Probar conexión** para verificar latencia (`ms`) y cantidad de modelos.
4. Pulsa **Obtener modelos** para importar `/models` y ordena las posiciones de voz `1–20` con clic, `Ctrl/⌘+clic` o `↑ / ↓`.

---

## 3. Aislamiento multi-altavoz y nivel de razonamiento (`reasoning_effort`)

Hasta 10 altavoces se ejecutan en subprocesos Node.js y directorios independientes. Ante fallos inesperados, el gestor reintenta automáticamente con backoff exponencial (hasta 3 veces); también puedes reiniciar cada altavoz de forma individual.

| Opción | Parámetro | Nota |
|---|---|---|
| **Predeterminado** | *(omitido)* | Máxima compatibilidad (úsalo si recibes `HTTP 400`) |
| **Mínimo / Bajo / Medio / Alto** | `minimal` / `low` / `medium` / `high` | Controla la profundidad de razonamiento por altavoz |

---

## 4. Variables de entorno y seguridad

| Variable | Por defecto | Descripción |
|---|---|---|
| `PORT` | `36592` | Puerto de la consola web |
| `MIPAIAI_CONFIG_DIR` | `/app/config` | Directorio persistente para `default.yaml` (escritura atómica `0600`) |
| `AUTH_USERNAME_FILE` / `AUTH_PASSWORD_FILE` / `AUTH_SECRET_FILE` | — | Archivos secretos Docker recomendados (contraseña ≥ 12 car., secreto ≥ 32 car.) |
| `COOKIE_SECURE` | `false` | Ponlo en `true` detrás de un proxy inverso HTTPS (activa también HSTS) |
| `MIPAIAI_BLOCK_PRIVATE_UPSTREAM` | `false` | Ponlo en `true` para bloquear hosts IA privados/locales (los metadatos en la nube están siempre bloqueados) |

Endpoint de salud: `GET /healthz` → `{"ok":true,"version":"...","state":"..."}`
