import { Router } from "express";
import health from "./health.route";
import stats from "./stats.route";
import admin from "./admin.route";
import dsa from "./dsa.route";
import jobLinks from "./jobLinks.route";

const router = Router();
router.use(dsa);
router.use(jobLinks);
router.use(health);
router.use(stats);
router.use(admin);

export default router;
