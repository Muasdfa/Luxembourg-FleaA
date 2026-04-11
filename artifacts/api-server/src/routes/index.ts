import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import adminRouter from "./admin";
import listingsRouter from "./listings";
import stripeRouter from "./stripe";
import chatRouter from "./chat";
import reviewsRouter from "./reviews";
import supportRouter from "./support";
import pricingRouter from "./pricing";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(adminRouter);
router.use(listingsRouter);
router.use(stripeRouter);
router.use(chatRouter);
router.use(reviewsRouter);
router.use(supportRouter);
router.use(pricingRouter);

export default router;
