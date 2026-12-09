import { defineAuth } from '@aws-amplify/backend';

/**
 * Autenticación de TempoTrip.
 *
 * - Login estándar con correo electrónico (Cognito User Pool).
 * - El acceso de invitados (`allow.guest()` en data/resource.ts) funciona porque
 *   Amplify Gen 2 crea el Identity Pool con identidades no autenticadas habilitadas
 *   por defecto, así que cualquier usuario o juez puede generar y leer itinerarios
 *   sin registrarse.
 */
export const auth = defineAuth({
  loginWith: {
    email: true,
  },
});
