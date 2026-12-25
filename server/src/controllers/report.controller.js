import * as reportService from '../services/report.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createReport = asyncHandler(async (req, res) => {
  const report = await reportService.createReport(req.body, req.user, req);
  return ApiResponse.created(res, {
    message: 'Report submitted. Our moderation team will review it shortly.',
    data: report,
  });
});

export const listReports = asyncHandler(async (req, res) => {
  const result = await reportService.listReports(req.query, req.user);
  return ApiResponse.paginated(res, result);
});

export const getReport = asyncHandler(async (req, res) => {
  const report = await reportService.getReportById(req.params.id);
  return ApiResponse.success(res, { data: report });
});

export const updateReport = asyncHandler(async (req, res) => {
  const report = await reportService.resolveReport(req.params.id, req.body, req.user, req);
  return ApiResponse.success(res, { message: 'Report updated', data: report });
});
