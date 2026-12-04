import type { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as safetyService from '../services/safetyService.js';

export const submitSafetyReportController = asyncHandler(async (req: Request, res: Response) => {
  const result = await safetyService.submitSafetyReport({
    reporterPseudonym: req.auth!.pseudonym,
    reporterRole: req.auth!.role,
    sessionId: req.body.sessionId,
    reportedPseudonym: req.body.reportedPseudonym,
    category: req.body.category,
    details: req.body.details,
  });
  res.status(result.deduplicated ? 200 : 201).json({ success: true, data: result });
});

export const listSafetyCasesController = asyncHandler(async (req: Request, res: Response) => {
  const items = await safetyService.listSafetyCases({
    severity: typeof req.query.severity === 'string' ? req.query.severity : undefined,
    status: typeof req.query.status === 'string' ? req.query.status : undefined,
  });
  res.status(200).json({ success: true, data: items });
});

export const inspectSafetyCaseController = asyncHandler(async (req: Request, res: Response) => {
  const item = await safetyService.inspectSafetyCase(
    String(req.params.id),
    req.auth!.pseudonym,
    req.auth!.role
  );
  res.status(200).json({ success: true, data: item });
});

export const updateSafetyCaseController = asyncHandler(async (req: Request, res: Response) => {
  const updated = await safetyService.updateSafetyCase({
    caseId: String(req.params.id),
    action: req.body.action,
    reason: req.body.reason,
    actor: req.auth!.pseudonym,
    role: req.auth!.role,
  });
  res.status(200).json({ success: true, data: updated });
});
