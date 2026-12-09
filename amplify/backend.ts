import { defineBackend } from '@aws-amplify/backend';
import { Effect, PolicyStatement } from 'aws-cdk-lib/aws-iam';
import { auth } from './auth/resource';
import { data } from './data/resource';
import { generateTripFunction } from './functions/generate-trip/resource';

const backend = defineBackend({
  auth,
  data,
  generateTripFunction,
});

const tripLambda = backend.generateTripFunction.resources.lambda;

// Amazon Bedrock: modelos base + inference profiles (los modelos Claude y
// algunos Nova en ciertas regiones se invocan vía perfil de inferencia).
tripLambda.addToRolePolicy(
  new PolicyStatement({
    effect: Effect.ALLOW,
    actions: ['bedrock:InvokeModel'],
    resources: [
      'arn:aws:bedrock:*::foundation-model/*',
      'arn:aws:bedrock:*:*:inference-profile/*',
    ],
  }),
);

// Amazon Location Service (opcional): geocodificación con un Place Index.
tripLambda.addToRolePolicy(
  new PolicyStatement({
    effect: Effect.ALLOW,
    actions: ['geo:SearchPlaceIndexForText'],
    resources: ['arn:aws:geo:*:*:place-index/*'],
  }),
);

// Si defines PLACE_INDEX_NAME al desplegar (p. ej. en la consola de Amplify
// o en el shell antes de `npx ampx sandbox`), la Lambda valida coordenadas con
// Location Service; si no, usa las coordenadas que devuelve Bedrock.
const placeIndexName = process.env.PLACE_INDEX_NAME;
if (placeIndexName) {
  backend.generateTripFunction.addEnvironment('PLACE_INDEX_NAME', placeIndexName);
}
