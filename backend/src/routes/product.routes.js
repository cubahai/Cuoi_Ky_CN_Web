import { Router } from 'express';
import { ProductController } from '../controller/product.controller.js';
import { uploadProductImage } from '../middlewares/upload.middleware.js';
const router = Router();

router.get('/', ProductController.getAll);
router.post('/upload-image', uploadProductImage.single('image'), ProductController.uploadImage);
router.get('/best-selling', ProductController.getBestSelling);
router.get('/:id', ProductController.getById);
router.post('/', ProductController.create);
router.put('/:id', ProductController.update);
router.delete('/:id', ProductController.remove);

export default router;