export default function errorHandler(err, req, res, next) {
  if (err.code === 11000)
    return res.status(409).json({ error: "Already exists" });
  if (["ValidationError", "CastError"].includes(err.name)) {
    return res.status(400).json({ error: err.message });
  }
  if (err.status && err.status < 500)
    return res.status(err.status).json({ error: "Bad request" });
  console.error(err);
  res.status(500).json({ error: "Server error" });
}
