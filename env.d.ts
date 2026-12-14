/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/vue" />

declare const __APP_VERSION__: string

declare module 'hls.js/light' {
  export { default } from 'hls.js'
}
