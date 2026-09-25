/**
 * conversation controller
 */

import { factories } from '@strapi/strapi';

export default factories.createCoreController('api::conversation.conversation', ({ strapi }) => ({
  async create(ctx) {
    const user = ctx.state.user;
    if (!user) return ctx.unauthorized();

    const title = ctx.request.body?.data?.title;
    if (typeof title !== 'string' || title.trim().length === 0) {
      return ctx.badRequest('A conversation title is required.');
    }
    if (!user.documentId) {
      strapi.log.error('Authenticated user has no documentId; cannot link conversation ownership.');
      return ctx.internalServerError('Could not link conversation to the authenticated user.');
    }

    const conversation = await strapi.documents('api::conversation.conversation').create({
      data: {
        title: title.trim(),
        users_permissions_user: user.documentId,
      },
    });
    ctx.status = 201;
    ctx.body = {
      data: {
        id: conversation.id,
        documentId: conversation.documentId,
        title: conversation.title,
        createdAt: conversation.createdAt,
        updatedAt: conversation.updatedAt,
      },
    };
    return ctx.body;
  },
}));
