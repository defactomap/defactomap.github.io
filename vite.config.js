// El nombre del archivo JS lleva «-2»: el despliegue del 13/12/2026 publicó vacío index-DPbAbKlG.js y los navegadores
// guardaron esa copia vacía; con otro nombre la piden de nuevo
export default { base: './', worker: { format: 'es' }, build: { target: 'es2022', chunkSizeWarningLimit: 1500, rollupOptions: { output: { entryFileNames: 'assets/[name]-[hash]-2.js' } } } }
