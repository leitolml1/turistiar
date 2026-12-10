import { defineFunction } from '@aws-amplify/backend';

export const generateTripFunction = defineFunction({
  name: 'generate-trip',
  entry: './handler.ts',
  // Node 20 llegó a fin de soporte en Lambda (abril 2026)
  runtime: 22,
  // Bedrock + búsqueda de imágenes en paralelo (Promise.all)
  timeoutSeconds: 30,
  memoryMB: 512,
  environment: {
    // Nova 2 Lite se invoca en us-east-1 mediante su inference profile
    // (el model ID pelado no es válido en esa región). Se puede sobreescribir
    // con BEDROCK_MODEL_ID, por ejemplo 'us.anthropic.claude-3-5-haiku-20241022-v1:0'.
    BEDROCK_MODEL_ID:
      process.env.BEDROCK_MODEL_ID || 'us.amazon.nova-2-lite-v1:0',
    // PLACE_INDEX_NAME se agrega desde backend.ts solo si existe (opcional).
  },
});
