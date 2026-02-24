import { Router } from 'express';
import AdminRouter from './adminAuth';
import ContactusRouter from './contact';
import InsightsRouter from './insights';
import UploadRouter from './uploads';
import AboutRouter from './about';



const router = Router();

router.use('/admin-auth', AdminRouter)
router.use('/contact', ContactusRouter);
router.use('/insights', InsightsRouter);
router.use('/uploads', UploadRouter);
router.use('/about-sections', AboutRouter);



export default router;