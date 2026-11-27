import { nativeClock } from './native/modules';
import { loadJson, persistJson, storageKeys } from './persistence';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Identificador anónimo de esta instalación. Sirve para borrar las
 * conversaciones guardadas en el servidor (RF-08). Se genera al azar en
 * nativo: no es el Android ID ni el identificador de publicidad. Con
 * `allowBackup="false"` se pierde al desinstalar.
 */
export async function getInstallationId(): Promise<string> {
  const saved = loadJson<string | null>(storageKeys.installationId, null);
  if (typeof saved === 'string' && UUID_PATTERN.test(saved)) {
    return saved;
  }
  const created = await nativeClock.randomId();
  if (!created || !UUID_PATTERN.test(created)) {
    throw new Error('No se pudo crear el identificador de la instalación');
  }
  persistJson(storageKeys.installationId, created);
  return created;
}
