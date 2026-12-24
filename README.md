# Complejo Deportivo — cierres por campo

Sistema para anotar, al final del trabajo, cuánto ingresó en **Yape** y en **efectivo** en
cada uno de los 4 campos, y cuánto debe en total cada academia.

- **Web de administrador:** solo en la laptop. Ahí se crean los usuarios.
- **App Android:** registra y consulta, con o sin internet.

> **En construcción.** Están listas la lógica del negocio (fase 1) y los datos (fase 2),
> probadas con un simulador. Todavía no hay web ni app para abrir.

## Cómo se guardan los datos

Los celulares y la laptop se comunican por **Firebase** (Google), así que la app funciona con
cualquier internet aunque la laptop esté apagada. Un registro se sube al confirmarlo. Sin
internet queda guardado en el equipo y se envía al volver la conexión. Si dos personas
anotaron montos distintos para el mismo campo y día, ninguno se pisa: se elige con cuál quedarse.

## Estructura

| Carpeta | Qué contiene |
|---|---|
| `paquetes/dominio` | Cálculos y reglas: dinero, fechas, cierres, academias y resúmenes |
| `paquetes/datos` | Lectura y envío a Firebase, y la cola de registros pendientes |
| `apps/servidor-local` | Solo corre en la laptop: usuarios y respaldos |
| `firebase` | Reglas que deciden quién puede leer y escribir |
| `paquetes/ui` | Componentes visuales compartidos por la web y la app |

## Comandos

```sh
npm install         # la primera vez
npm run verificar   # revisa tipos, estilo y pruebas a la vez
npm run crear-admin -- <usuario> "<nombre>"   # crea el primer administrador
npm run restaurar -- "<respaldo.json>"        # recupera un respaldo en una base vacía
```

`verificar` usa el simulador de Firebase, que necesita Java 25; toma el que trae Android Studio.

## Archivos privados

Están en `%LOCALAPPDATA%\ComplejoDeportivo\`, fuera de OneDrive y de Git:

- `clave-firebase.json`: da control total de los datos. No la compartas.
- `respaldos\`: las últimas 30 copias. Incluyen los datos, pero no las contraseñas.

## Dónde cambiar cada regla

| Quiero cambiar… | Archivo |
|---|---|
| La hora hasta la que un cierre cuenta como "ayer" | `paquetes/dominio/src/fechas.ts` → `HORA_FIN_DE_JORNADA` |
| El monto máximo permitido | `paquetes/dominio/src/dinero.ts` → `MONTO_MAXIMO` |
| Qué pasa si dos personas anotan lo mismo | `paquetes/dominio/src/operacion.ts` → `decidirEnvio` |
| Quién puede leer o cambiar cada dato | `firebase/firestore.rules` |
| Cómo se compara un mes con otro | `paquetes/dominio/src/resumen.ts` → `resumirMes` |

El dinero siempre se guarda en céntimos enteros: S/ 12.50 es `1250`.
