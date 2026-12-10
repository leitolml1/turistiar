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
2. En AWS Amplify: **Create new app > GitHub**, elegir el repo y la rama `main`.
3. Dejar que Amplify cree el service role (`AmplifyBackendDeployFullAccess`).
4. Build image: **Node 22** (Amplify usa `amplify.yml` de la raíz).
5. **Save and deploy**.

`amplify.yml` ejecuta `ampx pipeline-deploy` (backend Gen 2) y `npm run build:frontend`
(SPA en `frotnend/dist`). `amplify_outputs.json` se genera durante el build y no se
versiona. Para cambiar el modelo sin tocar código, define `BEDROCK_MODEL_ID` en
**Environment variables** de la app y redeploy.

## Tests y tipos

```bash
npm test               # Lambda generate-trip (normalización, enriquecimiento, handler)
npm run test:frontend  # utilidades de presupuesto/mapa y almacenamiento local
npm run typecheck      # backend
npm --workspace=frotnend run typecheck  # frontend
```
