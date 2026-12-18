/**
 * Shared Mongoose schema options to enable timestamps and strip internal fields
 * (and any sensitive fields listed) during JSON/object serialization.
 */
function createSchemaOptions(hiddenFields = []) {
  const cleanTransform = (_doc, ret) => {
    delete ret.__v;
    for (const field of hiddenFields) {
      delete ret[field];
    }
    return ret;
  };

  return {
    timestamps: true,
    toJSON: { transform: cleanTransform },
    toObject: { transform: cleanTransform },
  };
}

module.exports = {
  createSchemaOptions,
};

