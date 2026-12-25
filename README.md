# Complejo Deportivo — cierres por campo

Sistema para anotar, al final del trabajo, cuánto ingresó en **Yape** y en **efectivo** en
cada uno de los 4 campos, y cuánto debe en total cada academia.

- **Web de administrador:** solo en la laptop. Ahí se crean los usuarios.
- **App Android:** registra y consulta, con o sin internet.
- **App para iPhone:** la misma app, instalada desde Safari: <https://complejo-deportivo-31494.web.app>

## Abrir el sistema

| Archivo | Para qué |
|---|---|
| `demo.bat` | Probar con datos inventados. Entra con `admin` y `demo1234`. Al cerrar la ventana se borra todo |
| `iniciar.bat` | Usar el sistema con los datos reales (necesita la clave de Firebase) |
| `preparar.bat` | Instalar todo en una PC nueva, o después de descargar cambios |

En una PC nueva hace falta instalar antes [Node.js 26](https://nodejs.org). Para `demo.bat`
y la app también Android Studio.

## Cómo se guardan los datos

Los celulares y la laptop se comunican por **Firebase** (Google), así que la app funciona con
cualquier internet aunque la laptop esté apagada. Un registro se sube al confirmarlo. Sin
internet queda guardado en el equipo y se envía al volver la conexión. Si dos personas
anotaron montos distintos para el mismo campo y día, ninguno se pisa: se elige con cuál quedarse.

## Estructura

| Carpeta | Qué contiene |
|---|---|
| `paquetes/dominio` | Cálculos y reglas: dinero, fechas, cierres, otros ingresos, academias y resúmenes |
| `paquetes/datos` | Lectura y envío a Firebase, y la cola de registros pendientes |
| `apps/servidor-local` | Solo corre en la laptop: usuarios y respaldos |
| `firebase` | Reglas que deciden quién puede leer y escribir |
| `apps/web` | La web del administrador, con la pantalla de usuarios |
| `apps/movil` | La app de Android y iPhone. `apps/movil/android` es la carpeta que se abre en Android Studio |
| `paquetes/pantallas` | Inicio, Registrar, Cuentas, Academias e Historial: las comparten la web y la app |
| `paquetes/ui` | Componentes visuales compartidos por la web y la app |

## Comandos

```sh
npm install         # la primera vez
npm run verificar   # revisa tipos, estilo y pruebas a la vez
npm run crear-admin -- <usuario> "<nombre>"   # crea el primer administrador
npm run publicar-reglas   # sube firebase/firestore.rules; hazlo cada vez que las cambies
npm run app               # arma la app: entrega/ComplejoDeportivo-<versión>.apk
npm run publicar-iphone   # publica la app para iPhone
npm run app:pruebas       # app aparte que solo habla con el simulador
npm run restaurar -- "<respaldo.json>"        # recupera un respaldo en una base vacía
```

`verificar` usa el simulador de Firebase, que necesita Java 25; toma el que trae Android Studio.

## Archivos privados

Están en `%LOCALAPPDATA%\ComplejoDeportivo\`, fuera de OneDrive y de Git:

- `clave-firebase.json`: da control total de los datos. No la compartas.
- `firma-app.keystore` y `firma-app.properties`: la firma de la app. Si se pierden, no se podrá
  actualizar la app sin desinstalarla de cada celular. **Guarda una copia de los dos en un USB.**
- `respaldos\`: las últimas 30 copias. Incluyen los datos, pero no las contraseñas.

## Sacar una versión nueva de la app

1. Sube el número de `version` en `apps/movil/package.json` (por ejemplo, de `1.0.0` a `1.0.1`).
2. Ejecuta `npm run app`.
3. Envía el archivo de `entrega/` a cada celular y ábrelo. Se instala encima, sin perder datos.

Funciona en Android 8 o más nuevo.

### En iPhone

Ejecuta `npm run publicar-iphone`. Los iPhone que ya tienen la app reciben el cambio al abrirla con
internet y muestran un aviso para actualizar. Se publica en Firebase Hosting, gratis; la web de
administrador nunca se publica.

Para instalarla: abrir el enlace en **Safari**, tocar **Compartir**, **Agregar a inicio** y entrar
desde el ícono. Necesita iOS 16.4 o más nuevo.

## Dónde cambiar cada regla

| Quiero cambiar… | Archivo |
|---|---|
| La hora hasta la que un cierre cuenta como "ayer" | `paquetes/dominio/src/fechas.ts` → `HORA_FIN_DE_JORNADA` |
| El monto máximo permitido | `paquetes/dominio/src/dinero.ts` → `MONTO_MAXIMO` |
| Qué pasa si dos personas anotan lo mismo | `paquetes/dominio/src/operacion.ts` → `decidirEnvio` |
| Los colores | `paquetes/ui/src/estilos.css` |
| El orden de los campos en el plano | `paquetes/ui/src/componentes/PlanoCampos.tsx` |
| Quién puede leer o cambiar cada dato | `firebase/firestore.rules` |
| Las cuentas para los dueños y la comparación de meses | `paquetes/dominio/src/metricas.ts` |

El total de un día es la suma de los 4 campos y los **otros ingresos** (alquileres, pagos de academias
y lo demás que no viene de un campo), que se anotan con una observación en Registrar.

Si un ingreso es el pago de una academia, se elige cuál y su deuda baja en la misma operación;
al corregirlo o quitarlo, la deuda se recalcula (`descontarPago` en `paquetes/dominio/src/otros.ts`).
En Academias, una deuda nueva se suma a lo que ya debía.

El dinero siempre se guarda en céntimos enteros: S/ 12.50 es `1250`.
