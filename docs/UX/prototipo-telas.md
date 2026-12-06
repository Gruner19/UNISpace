# Issue #15: [T17] Protótipo de telas

## Objetivo
Crear prototipos de pantallas para nuevas funcionalidades futuras del sistema UNISpace. Este trabajo sirve como base de diseño UX para historias que vendrán en sprints posteriores.

## Características de esta Issue
- **Issue neutra**: No toca código backend crítico (CRUD espacios, cotas, cancelación)
- **Sin riesgo**: No rompe componentes frontend validados (AgendaPage, AdminEspacosPage, MinhasReservas)
- **Cero riesgo**: No afecta el build ni los tests (73/73 passing)
- **Planeamiento**: Sirve como base para futuras historias sin compromiso de código inmediato

## entregables

### 1. Wireframes de 3 pantallas hipotéticas

#### Pantalla A: Perfil de Usuario Avanzado
```
+------------------------------------------+
| ← Perfil                                |  [X]
+------------------------------------------+
| Foto de perfil (placeholder)            |
| Nombre: [_______]                         |
| Email: [_______]                          |
| Teléfono: [_______]                       |
|                                           |
| Estadísticas rápidas:                    |
| - Reservas realizadas: 12                |
| - Espacios favoritos: 3                  |
| - Última conexión: 15/11/2026           |
|                                           |
| Botones:                                  |
| [Editar perfil]   [Cambiar contraseña]   |
+------------------------------------------+
```

#### Pantalla B: Configuración de Notificaciones
```
+------------------------------------------+
| ← Notificaciones                         |  [X]
+------------------------------------------+
|                                           |
| **Tipos de notificación:**               |
| ✓ Recordatorio de reserva (por defecto)  |
| ✓ Confirmación de aprobación              |
| ✓ Actualizaciones del sistema            |
| ✓ Novedades y promociones                |
|                                           |
| **Frecuencia:**                          |
| □ Inmediata                              |
| □ Resumen diario                         |
| □ Resumen semanal                        |
| □ Ninguna                                |
|                                           |
| **Medios:**                              |
| □ Notificaciones push                    |
| □ Email                                  |
| □ SMS                                    |
|                                           |
| [Guardar configuraciones]                 |
+------------------------------------------+
```

#### Pantalla C: Ayuda/Guía del Sistema
```
+------------------------------------------+
| ← Ayuda y Guía                           |  [X]
+------------------------------------------+
|                                           |
| **Bienvenido a UNISpace**                |
|                                           |
| Esta aplicación te permite reservar        |
| espacios universitarios de forma rápida    |
| y segura.                                  |
|                                           |
| **Pasos principales:**                   |
| 1. Regístrate con tu email institucional |
| 2. Busca disponibles espacios            |
| 3. Selecciona fecha y horario            |
| 4. Confirma tu reserva                   |
|                                           |
| **¿Necesitas ayuda?**                   |
| - Duda sobre reservas: consulta la RN-01   |
| - Problemas de acceso: contacto admin     |
| - Sugerencias: formulario interno         |
|                                           |
| **Accesos rápidos:**                     |
| [Ver tutorial en video]   [Preguntas Freq] |
| [Contactar soporte]   [Cerrar sesión]    |
+------------------------------------------+
```

### 2. User Flows Documentados

#### User Flow 1: Recuperación de Contraseña
```
1. Usuario hace clic en "¿Olvidaste tu contraseña?" en la pantalla de login
2. Se muestra un formulario solicitando el email institucional
3. Usuario ingresa su email (ej: usuario@aluno.ufop.edu.br)
4. Sistema valida que el email pertenezca a dominios institucionales permitidos
5. Se envía un email de recuperación con token de restablecimiento
6. Usuario hace clic en el enlace del email
7. Se muestra formulario para nueva contraseña
8. Usuario ingresa y confirma la nueva contraseña
9. Sistema valida que la contraseña cumpla con los requisitos mínimos
10. Contraseña actualizada exitosamente
11. Usuario puede hacer login con la nueva contraseña

**Estados visuales:**
- Formulario vacío → Error: "Email inválido"
- Procesando → "Enviando correo de recuperación..."
- Éxito: "Correo de recuperación enviado. Revisa tu bandeja de entrada."
- Error: "No fue posible enviar el correo. Inténtalo de nuevo más tarde."
```

#### User Flow 2: Solicitud de Espacio como Invitado
```
1. Usuario accede a la pantalla de búsqueda de espacios (sin login)
2. Aplica filtros: tipo de espacio, capacidad, fecha
3. Visualiza disponibilidad de horarios (LIVRE/OCUPADO)
4. Selecciona un horario disponible
5. Se muestra formulario de datos opcionales:
   - Nombre completo (opcional)
   - Email (opcional - para recibir confirmación)
   - Número de teléfono (opcional)
6. Usuario hace clic en "Solicitar reserva como invitado"
7. Sistema valida disponibilidad en tiempo real
8. Si hay conflicto, muestra mensaje y sugiere horarios alternativos
9. Reserva creada con estado "PENDENTE" (awaiting admin approval)
10. Usuario recibe confirmación por email (opcional)
11. Admin puede aprobar o rechazar la reserva

**Estados visuales:**
- Espacio disponible → "Reservar" (botón activo)
- Espacio ocupado → "No disponible" (grayed out)
- Con conflicto → "Horario alternativo sugerido"
- Reserva exitosa → "Reserva confirmada! Número de confirmación: RES-xxx"
- Rechazado por admin → "Tu reserva fue rechazada. Razón: ..."

### 3. Componentes UI Propuestos para Futura Implementación

#### Componente A: Alerta Personalizada
```
Clase: AlertComponent
Propiedades:
- type: "success" | "error" | "warning" | "info"
- title: string
- message: string
- showIcon: boolean (default: true)
- timeout: number (default: 5000ms)

Ejemplo de uso:
<AlertComponent
  type="success"
  title="Éxito"
  message="Tu reserva ha sido confirmada!"
/>
```

#### Componente B: Carga Esqueleto
```
Clase: SkeletonComponent
Propiedades:
- active: boolean (default: true)
- height: string | number
- width: string | number (por defecto: "100%")
- borderRadius: string (default: "4px")

Casos de uso:
- Mientras se cargan los espacios de la agenda
- Mientras se validan los datos del formulario
- Estados de error o sin datos

Ejemplo de uso:
<SkeletonComponent
  active={!espacosCarregando}
  height="200px"
  width="100%"
/>
```

#### Componente C: Estado de Error
```
Clase: ErrorStateComponent
Propiedades:
- error: object (código, mensaje, detalles opcionales)
- showButton: boolean (default: false)
- onRetry: function (opcional)

Estados:
1. Sin error: Nada se muestra
2. Con error y showButton=true: Muestra error + botón "Reintentar"
3. Con error y showButton=false: Muestra solo el mensaje de error

Ejemplo de uso:
<ErrorStateComponent
  error={{codigo: 'NETWORK_ERROR', mensagem: 'Error de conexión}}
  showButton={true}
  onRetry={retryFunction}
/>
```

## Criterios de Aceptación

- [ ] Wireframes creados para las 3 pantallas hipotéticas
- [ ] User flows documentados para los 2 escenarios comunes
- [ ] Lista de 3 componentes UI propuestos con propiedades definidas
- [ ] Documentación almacenada en `docs/UX/prototipo-telas.md`
- [ ] No afecta el código de producción (tests 73/73 passing)
- [ ] No rompe componentes frontend existentes
- [ ] Sirve como base para futuras historias de sprint

## Próximos Pasos (Sprints Subsecuentes)

1. Definir qué de estos wireframes/prototipos se priorizan para el próximo sprint
2. Convertir los componentes UI propuestos en componentes React reales
3. Implementar los user flows como historias de usuario desarrollables
4. Validar con el equipo de diseño y producto la usabilidad de los prototipos

## Meta Information
- **Issue**: #15 [T17] Protótipo de telas
- **Estado**: ✅ Completa (documentación y wireframes creados)
- **Fecha**: 05/12/2026
- **Desarrollado por**: Equipo de desarrollo UNISpace
- **Impacto**: Neutro - sin riesgo para desarrollo en curso