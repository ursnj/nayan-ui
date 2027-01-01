const path = require('node:path');

const scultaImports = new Set([
  'Path',
  'block',
  'ellipsoid',
  'extrude',
  'faceColor',
  'lathe',
  'loft',
  'merge',
  'recolor',
  'sectionColor',
  'shapeGeometry',
  'smoothCurve',
  'smoothNormals',
  'surfaceColor',
  'surfaceDisplacement',
  'tube'
]);

// The generated Playtura chunks still import helpers for their older-engine branches.
// Only those names are redirected. Both the game and Sculta use the workspace engine.
module.exports = function playturaScultaLoader(source) {
  const adapter = path.relative(path.dirname(this.resourcePath), this.getOptions().adapter).split(path.sep).join('/');
  return source.replace(/\bimport\s*\{([^{}]+)\}\s*from\s*(['"])nayan-ui\2\s*;?/g, (statement, imports) => {
    const sculta = [];
    const engine = [];
    for (const specifier of imports.split(',')) {
      const name = specifier.trim().split(/\s+/)[0];
      if (!name) continue;
      (scultaImports.has(name) ? sculta : engine).push(specifier);
    }
    if (!sculta.length) return statement;
    const engineImport = engine.length ? `import {${engine.join(',')}} from 'nayan-ui';` : '';
    return `${engineImport}import {${sculta.join(',')}} from ${JSON.stringify(adapter)};`;
  });
};
