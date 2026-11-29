let appPromise;

export default async function handler(req, res) {
  try {
    if (!appPromise) {
      appPromise = import('./dist/index.js')
        .then((m) => m.default || m)
        .catch((err) => {
          appPromise = null;
          throw err;
        });
    }
    const app = await appPromise;
    return await app(req, res);
  } catch (err) {
    console.error('[Serverless Gateway Error]', err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Internal server error processing request.' }));
    }
  }
}
