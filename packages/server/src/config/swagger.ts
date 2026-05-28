import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'AI-Delivery API',
      version: '2.0.0',
      description: '外卖平台后端 API 文档',
    },
    servers: [{ url: 'http://localhost:3000', description: '开发服务器' }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        Error: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            code: { type: 'integer', example: 400 },
            message: { type: 'string', example: '请求参数验证失败' },
            errors: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  field: { type: 'string' },
                  message: { type: 'string' },
                },
              },
            },
          },
        },
      },
    },
    tags: [
      { name: 'Auth', description: '认证相关' },
      { name: 'User', description: '用户相关' },
      { name: 'Order', description: '订单相关' },
      { name: 'Merchant', description: '商家公开接口' },
      { name: 'Merchant Admin', description: '商家管理后台' },
      { name: 'Review', description: '评价相关' },
      { name: 'Payment', description: '支付相关' },
    ],
  },
  apis: ['./src/routes/*.ts', './src/routes/merchant/*.ts'],
};

export const swaggerSpec = swaggerJsdoc(options);
export { swaggerUi };

// Serve the raw JSON spec at /api-docs.json
export function serveSwaggerJson(req: any, res: any) {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
}
