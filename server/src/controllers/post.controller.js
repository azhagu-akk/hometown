import * as postService from '../services/post.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listPosts = asyncHandler(async (req, res) => {
  const result = await postService.listPosts(req.query, req.user);
  return ApiResponse.paginated(res, result);
});

export const getFeed = asyncHandler(async (req, res) => {
  const result = await postService.listPosts({ ...req.query, scope: 'feed' }, req.user);
  return ApiResponse.paginated(res, result);
});

export const listSavedPosts = asyncHandler(async (req, res) => {
  const result = await postService.listSavedPosts(req.user._id, req.query);
  return ApiResponse.paginated(res, result);
});

export const getPost = asyncHandler(async (req, res) => {
  const post = await postService.getPostById(req.params.id, req.user);
  return ApiResponse.success(res, { data: post });
});

export const createPost = asyncHandler(async (req, res) => {
  const post = await postService.createPost(req.body, req.files, req.user, req);
  return ApiResponse.created(res, { message: 'Post published', data: post });
});

export const updatePost = asyncHandler(async (req, res) => {
  const post = await postService.updatePost(req.params.id, req.body, req.user);
  return ApiResponse.success(res, { message: 'Post updated', data: post });
});

export const deletePost = asyncHandler(async (req, res) => {
  await postService.deletePost(req.params.id, req.user, req);
  return ApiResponse.success(res, { message: 'Post deleted' });
});

export const toggleLike = asyncHandler(async (req, res) => {
  const result = await postService.togglePostLike(req.params.id, req.user);
  return ApiResponse.success(res, { data: result });
});

export const toggleSave = asyncHandler(async (req, res) => {
  const result = await postService.toggleSavePost(req.params.id, req.user);
  return ApiResponse.success(res, {
    message: result.saved ? 'Post saved' : 'Removed from saved posts',
    data: result,
  });
});

export const sharePost = asyncHandler(async (req, res) => {
  const post = await postService.sharePost(req.params.id, req.body, req.user);
  return ApiResponse.created(res, { message: 'Post shared', data: post });
});

export const togglePin = asyncHandler(async (req, res) => {
  const result = await postService.togglePinPost(req.params.id, req.user);
  return ApiResponse.success(res, {
    message: result.isPinned ? 'Post pinned' : 'Post unpinned',
    data: result,
  });
});

export const moderatePost = asyncHandler(async (req, res) => {
  const post = await postService.moderatePost(req.params.id, req.body, req.user, req);
  return ApiResponse.success(res, { message: 'Post moderation updated', data: post });
});

export const listComments = asyncHandler(async (req, res) => {
  const result = await postService.listPostComments(req.params.id, req.query);
  return ApiResponse.paginated(res, result);
});

export const createComment = asyncHandler(async (req, res) => {
  const comment = await postService.createComment(req.params.id, req.body, req.user);
  return ApiResponse.created(res, { message: 'Comment added', data: comment });
});

export const updateComment = asyncHandler(async (req, res) => {
  const comment = await postService.updateComment(req.params.id, req.body, req.user);
  return ApiResponse.success(res, { message: 'Comment updated', data: comment });
});

export const deleteComment = asyncHandler(async (req, res) => {
  await postService.deleteComment(req.params.id, req.user);
  return ApiResponse.success(res, { message: 'Comment deleted' });
});

export const moderateComment = asyncHandler(async (req, res) => {
  const comment = await postService.moderateComment(req.params.id, req.body, req.user);
  return ApiResponse.success(res, { message: 'Comment moderation updated', data: comment });
});
