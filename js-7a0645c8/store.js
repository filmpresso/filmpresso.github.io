// Ekranların kullandığı tek kapı. Sunucu adresi varsa gerçek sunucu, yoksa yalnızca cihazda çalışan deneme sürümü açılır.
import { SERVER } from './config.js';

export * from './state.js';
export const { api, begin, DEMO, DEMO_CODE, GOOGLE, look, prepare } = SERVER ? await import('./live.js') : await import('./demo.js');
