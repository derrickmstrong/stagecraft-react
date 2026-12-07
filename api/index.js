// Vercel's entrypoint for the API: every /api/* request is rewritten here (see
// vercel.json) and handled by the Express app from the server's compiled output.
module.exports = require('../server/dist/app').default;
