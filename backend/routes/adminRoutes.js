import { Router } from 'express';
import requireAdmin from '../middleware/requireAdmin.js';
import validateId from '../middleware/validateId.js';
import loginLimit from '../middleware/loginLimit.js';
import { login } from '../controllers/authController.js';
import { getStats } from '../controllers/statsController.js';
import { listSubmissions, reviewSubmission } from '../controllers/submissionController.js';
import crudController from '../controllers/crudController.js';
import Character from '../schema/Character.js';
import Question from '../schema/Question.js';

const router = Router();

router.post('/login', loginLimit, login);

router.use(requireAdmin); // every route below needs a token
router.param('id', validateId);

router.get('/stats', getStats);
router.get('/submissions', listSubmissions);
router.patch('/submissions/:id', reviewSubmission);

const resources = {
  characters: crudController(
    Character,
    ['name', 'imageUrl', 'imageSource', 'answers'],
    async (input) => {
      const questions = await Question.find({}, '_id');
      const defaultAnswers = Object.fromEntries(
        questions.map((question) => [question.id, 0.5]),
      );
      return {
        ...input,
        answers: { ...defaultAnswers, ...input.answers },
      };
    },
  ),
  questions: crudController(Question, ['text', 'active']),
};
for (const [name, c] of Object.entries(resources)) {
  router.get(`/${name}`, c.list);
  router.post(`/${name}`, c.create);
  router.patch(`/${name}/:id`, c.update);
  router.delete(`/${name}/:id`, c.remove);
}

export default router;