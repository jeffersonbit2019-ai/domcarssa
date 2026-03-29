import express from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Request logging middleware
  app.use((req, res, next) => {
    console.log(`[REQUEST] ${req.method} ${req.url}`);
    next();
  });

  // Health check route
  app.get('/health', (req, res) => {
    console.log('[SERVER] Health Check - GEMINI_API_KEY present:', !!process.env.GEMINI_API_KEY);
    res.send('Server is up and running');
  });

  // Force development mode in the AI Studio preview environment to use Vite's on-the-fly compilation.
  const isProd = process.env.NODE_ENV === 'production';

  console.log(`Starting server in ${isProd ? 'production' : 'development'} mode...`);

  if (isProd && fs.existsSync(path.resolve(process.cwd(), 'dist'))) {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Not found' });
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, host: '0.0.0.0' },
      appType: "spa",
    });
    app.use(vite.middlewares);
    
    // Explicit fallback for SPA in development mode
    app.get('*', async (req, res, next) => {
      if (req.path.startsWith('/api/') || req.path.includes('.')) return next();
      try {
        const templatePath = path.resolve(process.cwd(), 'index.html');
        let template = fs.readFileSync(templatePath, 'utf-8');
        template = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
      } catch (e) {
        next(e);
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[SERVER] Listening on http://0.0.0.0:${PORT}`);
    console.log(`[SERVER] Health check: http://0.0.0.0:${PORT}/health`);
    console.log(`[SERVER] Environment: ${isProd ? 'production' : 'development'}`);
    console.log(`[SERVER] NODE_ENV: ${process.env.NODE_ENV}`);
    console.log(`[SERVER] K_SERVICE: ${process.env.K_SERVICE}`);
  });
}

startServer().catch(err => {
  console.error('[SERVER] CRITICAL FAILURE:', err);
  process.exit(1);
});
