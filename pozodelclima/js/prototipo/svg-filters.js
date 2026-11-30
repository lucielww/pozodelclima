// Compatibilidad del laboratorio: los filtros viven en js/climate/.
export {
  initClimaFilters as initPrototypeFilters,
  pruneClimaFilters as prunePrototypeFilters,
  displacementFilter,
} from '../climate/svg-filters.js';
