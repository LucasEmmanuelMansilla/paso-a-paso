/**
 * Habilita crypto.getRandomValues, ReadableStream y fetch con streaming.
 * Debe importarse en index.js antes de cualquier código de la app.
 */
import 'react-native-get-random-values';
import { polyfill as polyfillEncoding } from 'react-native-polyfill-globals/src/encoding';
import { polyfill as polyfillFetch } from 'react-native-polyfill-globals/src/fetch';
import { ReadableStream } from 'web-streams-polyfill';

function polyfillGlobal(name, getValue) {
  Object.defineProperty(global, name, {
    configurable: true,
    enumerable: true,
    get: getValue,
    set(value) {
      Object.defineProperty(global, name, {
        configurable: true,
        enumerable: true,
        writable: true,
        value,
      });
    },
  });
}

polyfillEncoding();
polyfillGlobal('ReadableStream', () => ReadableStream);
polyfillFetch();
