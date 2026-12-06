# Integración de Figma MCP en UNISpace

## Resumen

Este documento describe cómo configurar y usar el servidor MCP (Model Context Protocol) de Figma con OpenCode para el proyecto UNISpace. El MCP de Figma permite a los agentes de IA interactuar directamente con archivos de Figma para:

- Leer diseños, componentes, variables y tokens de diseño
- Generar código que coincida exactamente con los diseños
- Crear y actualizar contenido en Figma (Design, FigJam, Slides)
- Usar el sistema de diseño de UNISpace directamente desde el código

## Configuración Actual

El proyecto ya incluye una configuración MCP en `opencode.json`:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "figma": {
        "type": "remote",
        "url": "https://mcp.figma.com/mcp",
        "enabled": true
      }
    }
  }
}
```

## Pasos de Configuración

### 1. Autenticación con Figma

Ejecuta el siguiente comando para autenticarte:

```bash
opencode mcp auth figma
```

Esto abrirá una ventana del navegador para que inicies sesión en Figma y autorices el acceso a OpenCode.

### 2. Verificar la Conexión

Después de autenticarte, verifica que la conexión funciona:

```bash
opencode mcp list
```

Deberías ver `figma connected` en lugar de `figma needs authentication`.

### 3. Probar la Conexión

Puedes probar la conexión preguntando al agente:

```
Use the Figma MCP server's whoami tool.
```

Debería responder con tu información de cuenta de Figma.

## Uso en UNISpace

### Obtener Contexto de Diseño

1. En Figma, haz clic derecho en un frame o capa → **Copy link to selection**
2. En OpenCode, pega el enlace y pide al agente que analice el diseño:

```
Use the Figma MCP server to describe the layout, components, and colors in this frame: [link to selection]. Don't change the file or generate code.
```

### Generar Código desde Diseños

```
Implement this Figma design as a React component using our design system: [link to selection]
```

### Trabajar con el Sistema de Diseño de UNISpace

Si el equipo tiene un archivo de sistema de diseño en Figma:

```
Use the Figma MCP server to list all components in our design system file: [link to design system file]
```

### Crear Diagramas en FigJam

```
Create a flowchart for the user authentication flow in FigJam using the Figma MCP generate_diagram tool.
```

## Flujo de Trabajo Recomendado

### Para Desarrolladores Frontend

1. **Antes de implementar una pantalla**: Obtén el contexto del diseño desde Figma
2. **Durante la implementación**: Usa los componentes y tokens exactos del sistema de diseño
3. **Después de implementar**: Compara la implementación con el diseño original

### Para Diseñadores

1. **Documentar componentes**: Usa el MCP para generar documentación de componentes
2. **Validar implementación**: Pide al agente que compare el código con el diseño
3. **Actualizar sistema de diseño**: Crea nuevos componentes directamente desde el código

## Ejemplos Específicos para UNISpace

### Analizar la Pantalla de Reservas

```
Analyze the reservations screen design from Figma and list all the components, states, and interactions needed: [link to reservations screen]
```

### Generar Componente de Tarjeta de Espacio

```
Create a SpaceCard React component based on this Figma design, using our existing UI components and design tokens: [link to space card design]
```

### Verificar Consistencia de Diseño

```
Check if the current implementation of the reservation form matches the Figma design. List any discrepancies: [link to reservation form design]
```

## Solución de Problemas

### Error de Autenticación (403)

Si `opencode mcp auth figma` falla con error 403:

1. Asegúrate de estar usando OpenCode v2.4.5 o superior
2. El servidor remoto de Figma requiere que el cliente esté en la lista permitida
3. OpenCode V2 tiene un plugin oficial que maneja esto automáticamente

### Instalar Plugin Oficial (Recomendado)

```bash
opencode plugin add 'git+https://github.com/anomalyco/opencode.git#path:packages/plugins/figma'
```

Luego reinicia OpenCode y usa `/mcps` para seleccionar y conectar `figma`.

### Servidor Desktop (Alternativa)

Si el servidor remoto no funciona, usa el servidor desktop:

1. Abre la app de Figma Desktop
2. Abre un archivo de Design
3. Activa **Dev Mode** (Shift+D)
4. En el panel lateral, haz clic en **Enable desktop MCP server**
5. Actualiza `opencode.json`:

```json
{
  "mcp": {
    "servers": {
      "figma-desktop": {
        "type": "remote",
        "url": "http://127.0.0.1:3845/mcp",
        "enabled": true
      }
    }
  }
}
```

## Recursos Adicionales

- [Documentación oficial de Figma MCP](https://developers.figma.com/docs/figma-mcp-server/)
- [Configuración del servidor remoto](https://developers.figma.com/docs/figma-mcp-server/remote-server-installation/)
- [Herramientas y prompts disponibles](https://developers.figma.com/docs/figma-mcp-server/tools-and-prompts/)
- [Skills de Figma para MCP](https://developers.figma.com/docs/figma-mcp-server/skills/)

## Notas para el Equipo

- La autenticación es por usuario; cada miembro del equipo debe ejecutar `opencode mcp auth figma`
- El servidor remoto no requiere la app de Figma Desktop
- Para escribir en el canvas (crear/editar diseños), se necesita un plan Professional+ y asiento Full/Dev
- Los planes Starter y asientos View/Collab tienen límite de 20 llamadas de herramientas por mes