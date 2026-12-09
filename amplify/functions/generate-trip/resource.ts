import { defineFunction } from '@aws-amplify/backend';

export const generateTripFunction = defineFunction({
  name: 'generate-trip',
  entry: './handler.ts',
  runtime: 20,
  // Bedrock + búsqueda de imágenes en paralelo (Promise.all)
  timeoutSeconds: 30,
  memoryMB: 512,
  environment: {
    // Modelo rápido y económico. Alternativa con Claude (usa el ID del
    // inference profile de tu región), por ejemplo:
    //   'us.anthropic.claude-3-5-haiku-20241022-v1:0'
    BEDROCK_MODEL_ID: process.env.BEDROCK_MODEL_ID || 'amazon.nova-lite-v1:0',
    // PLACE_INDEX_NAME se agrega desde backend.ts solo si existe (opcional).
  },
});
