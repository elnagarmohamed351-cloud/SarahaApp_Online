

export const findOne = async ({
    model,
    filter = {},
    select = '',
    options = {},
    approach="mongoose"
}={}) => {
    return await model.findOne(filter).select(select)
}


export const create = async ({
  model,
  data = {},
  options = { validateBeforeSave: true },
  approach = "mongoose",
} = {}) => {
  const docs = Array.isArray(data)
    ? await model.create(data, options)
    : await model.create([data], options);

  return Array.isArray(data) ? docs : docs[0];
};



export const findById = async ({
  id,
  options,
  select,
  model
}) => {
  const doc = model.findById(id).select(select || "");
  if (options?.populate) {
    doc.populate(options.populate);
  }
  if (options?.lean) {
    doc.lean(options.lean);
  }
  return await doc.exec();
}


export const find = async ({
  filter,
  options,
  select,
  model
} = {}) => {
  const doc = model.find(filter || {}).select(select || "");
  if (options?.populate) {
    doc.populate(options.populate);
  }
  if (options?.skip) {
    doc.skip(options.skip);
  }

  if (options?.limit) {
    doc.limit(options.limit);
  }

  if (options?.lean) {
    doc.lean(options.lean);
  }
  return await doc.exec();
}

export const insertMany = async ({
  data,
  model

}) => {
  return (await model.insertMany(data))
}

export const updateOne = async ({
  filter,
  update,
  options,
  model

} = {}) => {
  return await model.updateOne(
    filter || {},
    { ...update, $inc: { __v: 1 } },
    options
  );
}

export const findOneAndUpdate = async ({
  filter,
  update,
  options,
  model

} = {}) => {
  
  return await model.findOneAndUpdate(
    filter || {},
    { ...update, $inc: { __v: 1 } },
    {
      new: true,
      runValidators: true,

      ...options,
    }
  );
}

export const findByIdAndUpdate = async ({
  id,
  update,
  options = { new: true },
  model

}) => {
  return await model.findByIdAndUpdate(
    id,
    { ...update, $inc: { __v: 1 } },
    options
  );
}

export const deleteOne = async ({
  filter,
  model

}) => {
  return await model.deleteOne(filter || {});
}

export const deleteMany = async ({
  filter,
  model

}) => {
  return await model.deleteMany(filter || {});
}

export const findOneAndDelete = async ({
  filter,
  model

} = {}) => {
  return await model.findOneAndDelete(
    filter || {},
  );
}