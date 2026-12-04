import type { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as matchingChatService from '../services/matchingChatService.js';

export const getActiveSupportRequestController = asyncHandler(async (req: Request, res: Response) => {
  const item = await matchingChatService.getActiveSupportRequest(req.auth!.pseudonym);
  res.status(200).json({ success: true, data: item });
});

export const createSupportRequestController = asyncHandler(async (req: Request, res: Response) => {
  const created = await matchingChatService.createSupportRequest({
    userId: req.auth!.sub,
    language: req.body.language,
    topic: req.body.topic,
    moodCheck: req.body.moodCheck,
  });
  res.status(201).json({ success: true, data: created });
});

export const cancelSupportRequestController = asyncHandler(async (req: Request, res: Response) => {
  const result = await matchingChatService.cancelSupportRequest(
    String(req.params.id),
    req.auth!.pseudonym
  );
  res.status(200).json({ success: true, data: result });
});

export const listOffersController = asyncHandler(async (req: Request, res: Response) => {
  const offers = await matchingChatService.listListenerOffers(req.auth!.sub);
  res.status(200).json({ success: true, data: offers });
});

export const acceptOfferController = asyncHandler(async (req: Request, res: Response) => {
  const session = await matchingChatService.acceptOffer(
    String(req.params.requestId),
    req.auth!.sub
  );
  res.status(201).json({ success: true, data: session });
});

export const declineOfferController = asyncHandler(async (req: Request, res: Response) => {
  const result = await matchingChatService.declineOffer(String(req.params.requestId));
  res.status(200).json({ success: true, data: result });
});

export const listSessionsController = asyncHandler(async (req: Request, res: Response) => {
  const sessions = await matchingChatService.listMySessions(req.auth!.pseudonym);
  res.status(200).json({ success: true, data: sessions });
});

export const getSessionByIdController = asyncHandler(async (req: Request, res: Response) => {
  const session = await matchingChatService.getSessionById(
    String(req.params.id),
    req.auth!.pseudonym
  );
  res.status(200).json({ success: true, data: session });
});

export const sendMessageController = asyncHandler(async (req: Request, res: Response) => {
  const result = await matchingChatService.sendMessage({
    sessionId: String(req.params.id),
    senderUserId: req.auth!.sub,
    text: req.body.text,
    clientMessageId: req.body.clientMessageId,
  });
  res.status(result.deduplicated ? 200 : 201).json({ success: true, data: result });
});

export const endSessionController = asyncHandler(async (req: Request, res: Response) => {
  const session = await matchingChatService.endSession(
    String(req.params.id),
    req.auth!.pseudonym,
    req.body?.endedBy
  );
  res.status(200).json({ success: true, data: session });
});

export const submitFeedbackController = asyncHandler(async (req: Request, res: Response) => {
  const session = await matchingChatService.submitFeedback({
    sessionId: String(req.params.id),
    callerPseudonym: req.auth!.pseudonym,
    skipped: Boolean(req.body.skipped),
    helpful: req.body.helpful,
    rating: req.body.rating,
    comment: req.body.comment,
  });
  res.status(200).json({ success: true, data: session });
});
