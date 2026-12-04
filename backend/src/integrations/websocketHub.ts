import type { Server as HttpServer } from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';
import { verifyJwtToken } from '../middlewares/authMiddleware.js';
import { getPubSub } from '../config/redis.js';
import { logger } from '../config/logger.js';
import * as matchingChatService from '../services/matchingChatService.js';

export function attachWebSocketHub(server: HttpServer): WebSocketServer {
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', async (ws: WebSocket, req) => {
    try {
      const url = new URL(req.url || '/ws', 'http://localhost');
      const token = url.searchParams.get('token') || '';
      const sessionId = url.searchParams.get('sessionId') || '';

      if (!token || !sessionId) {
        ws.close(4401, 'Missing token or sessionId');
        return;
      }

      const auth = verifyJwtToken(token);
      // Verify participant access (throws 403/404 if not participant)
      await matchingChatService.getSessionById(sessionId, auth.pseudonym);

      const unsubscribe = getPubSub().subscribe(`ws:session:${sessionId}`, (payload) => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(payload);
        }
      });

      ws.on('message', async (raw) => {
        try {
          const parsed = JSON.parse(raw.toString()) as {
            type?: string;
            text?: string;
            clientMessageId?: string;
          };
          if (parsed.type === 'chat:send' && typeof parsed.text === 'string' && parsed.text.trim()) {
            await matchingChatService.sendMessage({
              sessionId,
              senderUserId: auth.sub,
              text: parsed.text,
              clientMessageId: parsed.clientMessageId,
            });
          }
        } catch (err) {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(
              JSON.stringify({
                type: 'error',
                message: err instanceof Error ? err.message : 'Unable to send message.',
              })
            );
          }
        }
      });

      ws.on('close', () => {
        unsubscribe();
      });
    } catch (err) {
      logger.warn('Rejected WebSocket connection', {
        error: err instanceof Error ? err.message : String(err),
      });
      ws.close(4403, 'Forbidden');
    }
  });

  return wss;
}
