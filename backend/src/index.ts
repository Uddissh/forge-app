import 'express-async-errors';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cron from 'node-cron';
import dotenv from 'dotenv';

dotenv.config();

import { authMiddleware } from './middleware/auth';
import { errorHandler } from './middleware/errorHandler';
import orgsRouter from './routes/organizations';
import teamsRouter from './routes/teams';
import projectsRouter from './routes/projects';
import tasksRouter from './routes/tasks';
import bomRouter from './routes/bom';
import versionsRouter from './routes/codeVersions';
import reviewsRouter from './routes/aiReviews';
import briefingsRouter from './routes/briefings';
import webhooksRouter from './routes/webhooks';
import { briefingService } from './services/briefing.service';

const app = express();
const PORT = process.env.PORT || 4000;

// ============================================================
// MIDDLEWARE
// ============================================================

app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));
app.use(morgan('dev'));

// Raw body for webhook signature verification
app.use('/api/webhooks', express.raw({ type: 'application/json' }));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ============================================================
// ROUTES
// ============================================================

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', version: '1.0.0', timestamp: new Date().toISOString() });
});

// Public routes
app.use('/api/webhooks', webhooksRouter);

// Protected routes
app.use('/api', authMiddleware);
app.use('/api/organizations', orgsRouter);
app.use('/api/teams', teamsRouter);
app.use('/api/projects', projectsRouter);
app.use('/api/tasks', tasksRouter);
app.use('/api/bom', bomRouter);
app.use('/api/versions', versionsRouter);
app.use('/api/reviews', reviewsRouter);
app.use('/api/briefings', briefingsRouter);

// ============================================================
// ERROR HANDLER
// ============================================================

app.use(errorHandler);

// ============================================================
// CRON JOBS
// ============================================================

const timezone = process.env.BRIEFING_TIMEZONE || 'Asia/Kolkata';

// Daily briefing at 8:00 AM
cron.schedule('0 8 * * *', async () => {
  console.log('[Cron] Running daily briefings...');
  await briefingService.generateForAllOrgs();
}, { timezone });

// Alert checks every 30 minutes
cron.schedule('*/30 * * * *', async () => {
  console.log('[Cron] Checking alerts...');
  await briefingService.checkAndFireAlerts();
});

// ============================================================
// START
// ============================================================

app.listen(PORT, () => {
  console.log(`
  ⚙  FORGE Backend
  ─────────────────────────────
  Port:     ${PORT}
  AI:       ${process.env.AI_PROVIDER || 'tokenrouter'}
  Model:    ${process.env.TOKENROUTER_MODEL || 'minimax/minimax-m1'}
  Timezone: ${timezone}
  ─────────────────────────────
  `);
});

export default app;
