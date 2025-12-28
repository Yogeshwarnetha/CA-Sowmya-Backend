import { Router } from 'express';
import AdminRouter from './adminAuth';
import CategoriesRouter from './categories';
import SubCategoriesRouter from './subcategories';
import ContactusRouter from './contact';
import ProductsRouter from './product';
import QuoteRequestRouter from './quoterequest';


const router = Router();

router.use('/admin', AdminRouter)
router.use('/categories', CategoriesRouter);
router.use('/subcategories', SubCategoriesRouter);
router.use('/contact', ContactusRouter);
router.use('/products', ProductsRouter);
router.use('/quote-requests', QuoteRequestRouter);


export default router;