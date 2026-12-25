import * as searchService from '../services/search.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const search = asyncHandler(async (req, res) => {
  const results = await searchService.globalSearch(req.query, req.user);
  return ApiResponse.success(res, { data: results });
});

export const discover = asyncHandler(async (req, res) => {
  const data = await searchService.getDiscoverData(req.user);
  return ApiResponse.success(res, { data });
});

export const publicStats = asyncHandler(async (_req, res) => {
  const stats = await searchService.getPublicStats();
  return ApiResponse.success(res, { data: stats });
});

export const categories = asyncHandler(async (req, res) => {
  const items = await searchService.listCategories(req.query.scope);
  return ApiResponse.success(res, { data: items });
});
