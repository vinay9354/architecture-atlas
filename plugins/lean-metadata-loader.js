/** Used by lean-metadata.ts. A loader has to be plain JavaScript. */
module.exports = function leanMetadataLoader(source) {
  const data = JSON.parse(source);
  for (const doc of Object.values(data.version?.docs ?? {})) delete doc.description;
  return JSON.stringify(data);
};
