import { Router } from "express";
import validateId from "../middleware/validateId.js";
import {
  createGame,
  submitAnswer,
  submitLearn,
  submitResult,
  undoAnswer,
} from "../controllers/gameController.js";

const router = Router();

router.post("/", createGame);
router.param("id", validateId);
router.post("/:id/answers", submitAnswer);
router.delete("/:id/answers/last", undoAnswer);
router.post("/:id/result", submitResult);
router.post("/:id/learn", submitLearn);

export default router;
