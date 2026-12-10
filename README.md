# TempoTrip (AWS Amplify Gen 2 + React)

Planificador de viajes con IA: convierte una petición en lenguaje natural en un
itinerario por días con horarios, clima, presupuesto, traslados y mapa.

## Requisitos

- Node.js 20+ y npm
- Cuenta AWS con acceso a Amazon Bedrock en la región configurada (solo para el backend real)

## Desarrollo local

```bash
npm install

# Frontend en modo demo/local (sin backend): http://localhost:5173
npm run dev:frontend

# Backend (crea amplify_outputs.json y conecta el frontend a AWS)
npx ampx sandbox
```

## Idiomas (ES / EN)

La interfaz está en español e inglés (selector `ES | EN` arriba a la derecha). La
elección se guarda en `localStorage`; la primera vez se usa el idioma del navegador.

- Textos de la UI: `frotnend/src/i18n/messages.ts` (el tipo `Messages` obliga a que
  ambos idiomas tengan las mismas claves).
- Demos: el español vive en `frotnend/src/data/demos.ts` y el inglés en
  `frotnend/src/data/demoLocale.ts` (por id de parada; un test avisa si falta alguna).
- Itinerarios generados: el frontend envía `language` a `generateTripPlan` y la Lambda
  escribe lugares, descripciones y errores en ese idioma. Un viaje ya generado queda en
  el idioma en que se creó.

Sin `amplify_outputs.json`, el frontend usa los itinerarios de demostración y el
historial en `localStorage`/`sessionStorage`. Con el archivo, genera y guarda
viajes contra AppSync/DynamoDB y cae al respaldo local si algo falla.

## Variables de entorno

| Variable | Uso | Por defecto |
| --- | --- | --- |
| `BEDROCK_MODEL_ID` | Modelo de Bedrock para generar itinerarios (inference profile) | `us.amazon.nova-2-lite-v1:0` |
| `PLACE_INDEX_NAME` | Place Index de Amazon Location Service para validar coordenadas (opcional) | sin geocodificación |
| `AWS_REGION` / `AWS_PROFILE` | Región y perfil de credenciales para `ampx sandbox` | región del perfil |

## Deploy en Amplify Hosting (Gen 2)

El despliegue se hace desde la consola de AWS Amplify, sin credenciales locales:

1. Subir el repo a GitHub.
2. En AWS Amplify: **Create new app > GitHub**, región **us-east-1**, elegir el repo
   y la rama (`main` o `master`).
3. Dejar que Amplify cree el service role (`AmplifyBackendDeployFullAccess`).
4. Build image: **Node 22** o superior (Amplify usa `amplify.yml` de la raíz).
5. **Save and deploy**.

`amplify.yml` ejecuta `ampx pipeline-deploy` (backend Gen 2) y `npm run build:frontend`
(SPA en `frotnend/dist`). `amplify_outputs.json` se genera durante el build y no se
versiona. Para cambiar el modelo sin tocar código, define `BEDROCK_MODEL_ID` en
**Environment variables** de la app y redeploy.

### Regla SPA (obligatoria para links compartidos)

Con React Router, abrir directo `/trip/:slug` requiere un rewrite. En
**Hosting > Rewrites and redirects** reemplazar las reglas por:

```json
[
  {
    "source": "</^[^.]+$|\\.(?!(css|gif|ico|jpg|js|png|txt|svg|woff|woff2|ttf|map|json|webp)$)([^.]+$)/>",
    "status": "200",
    "target": "/index.html",
    "condition": null
  }
]
```

Sin esta regla, "Compartir Itinerario" funciona al navegar dentro de la app pero
devuelve 404 al abrir la URL en otra pestaña o en incógnito.

### Control de costos

Como el acceso es guest-first, cualquiera con la URL puede invocar Bedrock. Crear una
alerta en **AWS Budgets** (p. ej. USD 5) con notificación por email antes de compartir
la demo públicamente.

## Tests y tipos

```bash
npm test               # Lambda generate-trip (normalización, enriquecimiento, handler)
npm run test:frontend  # utilidades de presupuesto/mapa, almacenamiento local y demos
npm run typecheck      # backend
npm --workspace=frotnend run typecheck  # frontend
```

## Créditos de imágenes

Las fotos de los itinerarios demo viven en `frotnend/public/demos/` y provienen de
Wikimedia Commons (se sirven localmente, sin depender de terceros):

- Buenos Aires: *CABA - Avenida 9 de Julio* (CC BY-SA)
- Tokio: *Cherry tree in blossom @ Ueno Park* (CC BY-SA)
- Lisboa: *Lisbon (36831596786)* (CC BY-SA)
