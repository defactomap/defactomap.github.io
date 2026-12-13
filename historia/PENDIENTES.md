# Pendientes de la línea temporal

Se hacen por orden; al acabar uno se marca [x] y se publica. Los que necesitan permiso del usuario (descargas) se saltan y se le preguntan.

- [x] Colores en gris de los parlamentos históricos (AKP, gaullistas, SLD, CCF/NDP, democristianos belgas…): poner a mano en scripts/historia-datos.mjs el color del partido según su artículo de Wikipedia.
- [x] Parlamentos de los países que ParlGov no cubre (EE. UU., América Latina, África, Asia): sacarlos de los artículos de elecciones de Wikipedia, empezando por los años recientes.
- [x] Nombres de partidos en el idioma original en lugar del inglés de ParlGov (columna name de party.csv).
- [x] Colonias: que la ficha y el color indiquen su metrópoli (India británica, Congo belga…), con CShapes y Wikipedia.
- [x] Huecos del mapa en ciertos años (Arabia antes de 1932, Groenlandia…).
- [ ] Guerras antes de 1946 (Correlates of War): PEDIR PERMISO para descargar.
- [x] Línea temporal en las otras pestañas (Conflictos y Demografía hechas).
- [x] Huecos de jefatura del Estado que quedan en historia/auditoria.md (Panamá, Ecuador, El Salvador, República Dominicana, Alemania 1946-1949…): añadirlos a scripts/historia-lideres-manual.json con fechas de Wikipedia.
- [ ] Revisar «Dos personas a la vez en el mismo cargo» de historia/auditoria.md: corregir los que sean errores (excluir cargos en scripts/historia-excluir.json o ajustar fechas).
- [ ] Huecos de jefatura del Gobierno de historia/auditoria.md, solo en países que sí tenían primer ministro (los periodos sin el cargo van a «sinGobierno» de scripts/historia-lideres-manual.json).
- [ ] Parlamentos caducados a los 6 años (historia/auditoria.md): si fue golpe u ocupación, anotar la fecha en «disueltos» de scripts/historia-parlamentos-manual.json; si fue prórroga real, en «prorrogas»; si faltan elecciones (Kenia 1969, 1979, 1983; Malasia 1995…), buscarlas en Wikipedia. Después: node scripts/historia-parlamentos-fin.mjs
- [ ] Vietnam del Sur: sus jefes de Estado y de Gobierno (CARGOS_PIEZA en src/historia.js está vacío).
