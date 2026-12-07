// This example's TypeScript module resolution does not read package "exports",
// so point the 'longpipe/audio' entry at its type declarations.
declare module 'longpipe/audio' {
  export * from 'longpipe/dist/audio';
}
