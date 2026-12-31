const pick = (body = {}, keys) =>
  Object.fromEntries(
    keys.filter((k) => body[k] !== undefined).map((k) => [k, body[k]]),
  );

export default function crudController(Model, fields, prepareCreate = (input) => input) {
  return {
    async list(req, res) {
      const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
      res.json(
        await Model.find()
          .sort("-createdAt")
          .skip((page - 1) * 20)
          .limit(20),
      );
    },
    async create(req, res) {
      const input = pick(req.body, fields);
      res.status(201).json(await Model.create(await prepareCreate(input, req)));
    },
    async update(req, res) {
      const doc = await Model.findByIdAndUpdate(
        req.params.id,
        pick(req.body, fields),
        {
          new: true,
          runValidators: true,
        },
      );
      doc ? res.json(doc) : res.status(404).json({ error: "Not found" });
    },
    async remove(req, res) {
      const doc = await Model.findByIdAndDelete(req.params.id);
      doc
        ? res.status(204).end()
        : res.status(404).json({ error: "Not found" });
    },
  };
}
