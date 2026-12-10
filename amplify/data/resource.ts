import { type ClientSchema, a, defineData } from '@aws-amplify/backend';
import { generateTripFunction } from '../functions/generate-trip/resource';

const schema = a.schema({
  /**
   * Itinerario persistido. Se lee por slug desde /trip/[slug]:
   *   client.models.Trip.listTripBySlug({ slug })
   */
  Trip: a
    .model({
      slug: a.string().required(),
      clientId: a.string().required(),
      userPrompt: a.string().required(),
      destination: a.string().required(),
      country: a.string().required(),
      // ej. "Mediados de Invierno · 8°C–15°C · Anochece 18:05"
      seasonContext: a.string().required(),
      targetBudgetUsd: a.float().required(),
      estimatedTotalUsd: a.float().required(),
      currencyCode: a.string().default('USD'),
      // Array estructurado de días y paradas horarias (lectura en una sola query)
      daysJson: a.json().required(),
      packingTips: a.string().array(),
      isPublic: a.boolean().default(true),
    })
    .secondaryIndexes((index) => [
      index('slug').queryField('listTripBySlug'),
      index('clientId').queryField('listTripsByClientId'),
    ])
    .authorization((allow) => [
      // Guest-first: el cliente guarda de forma anónima con el Identity Pool,
      // así que los viajes no tienen owner. Invitados y usuarios con sesión
      // pueden leer y crear sin cambiar de authMode.
      allow.guest().to(['read', 'create']),
      allow.authenticated('identityPool').to(['read', 'create']),
    ]),

  /**
   * Genera (sin persistir) un itinerario completo a partir de lenguaje natural.
   * Devuelve el plan como JSON (string): el cliente hace JSON.parse y luego
   * decide si lo guarda con Trip.create o solo lo renderiza.
   */
  generateTripPlan: a
    .query()
    .arguments({
      prompt: a.string().required(),
      daysCount: a.integer(),
      budgetUsd: a.float(),
      // 'es' | 'en': idioma de los textos del itinerario y de los errores
      language: a.string(),
    })
    .returns(a.json().required())
    .handler(a.handler.function(generateTripFunction))
    .authorization((allow) => [
      allow.guest(),
      allow.authenticated('identityPool'),
    ]),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    // Guest-first: invitados y usuarios con sesión usan credenciales IAM del
    // Identity Pool. Para acciones de dueño (allow.owner) el cliente debe
    // pasar { authMode: 'userPool' }.
    defaultAuthorizationMode: 'identityPool',
  },
});
