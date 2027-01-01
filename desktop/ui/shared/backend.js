/** Every command is a function in src/main.rs. It answers with a promise, and a problem comes back as a sentence. */
export const invoke = window.__TAURI__.core.invoke;
