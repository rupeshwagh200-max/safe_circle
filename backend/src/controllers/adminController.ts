import type { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as adminService from '../services/adminService.js';

export const getMetricsController = asyncHandler(async (_req: Request, res: Response) => {
  const metrics = await adminService.getAggregateMetrics();
  res.status(200).json({ success: true, data: metrics });
});

export const listApplicationsController = asyncHandler(async (_req: Request, res: Response) => {
  const apps = await adminService.listListenerApplications();
  res.status(200).json({ success: true, data: apps });
});

export const reviewApplicationController = asyncHandler(async (req: Request, res: Response) => {
  const updated = await adminService.reviewListenerApplication({
    appId: String(req.params.id),
    decision: req.body.decision,
    reason: req.body.reason,
    actor: req.auth!.pseudonym,
    role: req.auth!.role,
  });
  res.status(200).json({ success: true, data: updated });
});

export const listAccountsController = asyncHandler(async (_req: Request, res: Response) => {
  const accounts = await adminService.listPseudonymizedAccounts();
  res.status(200).json({ success: true, data: accounts });
});

export const updateAccountStatusController = asyncHandler(async (req: Request, res: Response) => {
  const updated = await adminService.updateAccountStatus({
    accountId: String(req.params.id),
    status: req.body.status,
    reason: req.body.reason,
    actor: req.auth!.pseudonym,
    role: req.auth!.role,
  });
  res.status(200).json({ success: true, data: updated });
});

export const updateAccountRoleController = asyncHandler(async (req: Request, res: Response) => {
  const updated = await adminService.updateAccountRole({
    accountId: String(req.params.id),
    role: req.body.role,
    reason: req.body.reason,
    actor: req.auth!.pseudonym,
    actorRole: req.auth!.role,
  });
  res.status(200).json({ success: true, data: updated });
});

export const listPrivacyRequestsController = asyncHandler(async (_req: Request, res: Response) => {
  const items = await adminService.listPrivacyRequests();
  res.status(200).json({ success: true, data: items });
});

export const processPrivacyRequestController = asyncHandler(async (req: Request, res: Response) => {
  const updated = await adminService.processPrivacyRequest({
    id: String(req.params.id),
    status: req.body.status,
    note: req.body.note,
    actor: req.auth!.pseudonym,
    role: req.auth!.role,
  });
  res.status(200).json({ success: true, data: updated });
});

export const listAuditLogsController = asyncHandler(async (req: Request, res: Response) => {
  const limit = Number(req.query.limit || 100);
  const items = await adminService.listAuditLogs(Number.isFinite(limit) ? limit : 100);
  res.status(200).json({ success: true, data: items });
});

export const listHelplinesController = asyncHandler(async (_req: Request, res: Response) => {
  const items = await adminService.listHelplines();
  res.status(200).json({ success: true, data: items });
});

export const upsertHelplineController = asyncHandler(async (req: Request, res: Response) => {
  const saved = await adminService.upsertHelpline({
    input: req.body,
    actor: req.auth!.pseudonym,
    role: req.auth!.role,
  });
  res.status(200).json({ success: true, data: saved });
});

export const getConfigController = asyncHandler(async (_req: Request, res: Response) => {
  const cfg = await adminService.getConfig();
  res.status(200).json({ success: true, data: cfg });
});

export const updateConfigController = asyncHandler(async (req: Request, res: Response) => {
  const cfg = await adminService.updateConfig({
    updates: req.body,
    actor: req.auth!.pseudonym,
    role: req.auth!.role,
  });
  res.status(200).json({ success: true, data: cfg });
});
