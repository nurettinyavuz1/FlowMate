/**
 * Swagger API Documentation
 * FlowMate Backend API Documentation
 */

import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import { fileURLToPath } from 'url';
import path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Swagger configuration
const swaggerOptions = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'FlowMate API',
            version: '1.0.0',
            description: 'FlowMate - AI Destekli Kişisel Planlayıcı API Dokümantasyonu',
            contact: {
                name: 'FlowMate Team',
                email: 'support@flowmate.com',
                url: 'https://flowmate.com'
            },
            license: {
                name: 'MIT',
                url: 'https://opensource.org/licenses/MIT'
            }
        },
        servers: [
            {
                url: process.env.API_URL || 'http://localhost:4000',
                description: 'Development Server'
            },
            {
                url: 'https://api.flowmate.com',
                description: 'Production Server'
            }
        ],
        components: {
            securitySchemes: {
                bearerAuth: {
                    type: 'http',
                    scheme: 'bearer',
                    bearerFormat: 'JWT',
                    description: 'JWT authentication token'
                },
                csrfAuth: {
                    type: 'apiKey',
                    in: 'header',
                    name: 'X-CSRF-Token',
                    description: 'CSRF protection token'
                }
            },
            schemas: {
                User: {
                    type: 'object',
                    required: ['email', 'password'],
                    properties: {
                        email: {
                            type: 'string',
                            format: 'email',
                            description: 'Kullanıcı email adresi'
                        },
                        password: {
                            type: 'string',
                            minLength: 6,
                            description: 'Kullanıcı şifresi (en az 6 karakter)'
                        },
                        name: {
                            type: 'string',
                            description: 'Kullanıcı adı (opsiyonel)'
                        },
                        isEmailVerified: {
                            type: 'boolean',
                            description: 'Email doğrulama durumu'
                        }
                    }
                },
                LoginRequest: {
                    type: 'object',
                    required: ['email', 'password'],
                    properties: {
                        email: {
                            type: 'string',
                            format: 'email',
                            description: 'Email adresi'
                        },
                        password: {
                            type: 'string',
                            description: 'Şifre'
                        }
                    }
                },
                RegisterRequest: {
                    type: 'object',
                    required: ['email', 'password'],
                    properties: {
                        email: {
                            type: 'string',
                            format: 'email',
                            description: 'Email adresi'
                        },
                        password: {
                            type: 'string',
                            minLength: 6,
                            description: 'Şifre (en az 6 karakter)'
                        },
                        name: {
                            type: 'string',
                            description: 'Kullanıcı adı'
                        }
                    }
                },
                PlanRequest: {
                    type: 'object',
                    required: ['energy', 'mood'],
                    properties: {
                        energy: {
                            type: 'integer',
                            minimum: 1,
                            maximum: 10,
                            description: 'Enerji seviyesi (1-10)'
                        },
                        mood: {
                            type: 'string',
                            enum: ['mutlu', 'mutsuz', 'nötr', 'üretken', 'stresli', 'yorgun'],
                            description: 'Ruh hali'
                        }
                    }
                },
                ChatRequest: {
                    type: 'object',
                    required: ['message'],
                    properties: {
                        message: {
                            type: 'string',
                            description: 'Kullanıcı mesajı'
                        },
                        ml_context: {
                            type: 'object',
                            description: 'ML analiz context'
                        },
                        plan_context: {
                            type: 'object',
                            description: 'Plan context'
                        }
                    }
                },
                ErrorResponse: {
                    type: 'object',
                    properties: {
                        error: {
                            type: 'string',
                            description: 'Hata mesajı'
                        },
                        message: {
                            type: 'string',
                            description: 'Detaylı hata açıklaması'
                        },
                        code: {
                            type: 'integer',
                            description: 'HTTP durum kodu'
                        }
                    }
                },
                SuccessResponse: {
                    type: 'object',
                    properties: {
                        success: {
                            type: 'boolean',
                            description: 'İşlem başarılı durumu'
                        },
                        message: {
                            type: 'string',
                            description: 'Başarı mesajı'
                        },
                        data: {
                            type: 'object',
                            description: 'İşlem sonucu verisi'
                        }
                    }
                }
            },
            tags: [
                {
                    name: 'Authentication',
                    description: 'Kullanıcı kimlik doğrulama işlemleri'
                },
                {
                    name: 'Plans',
                    description: 'Plan oluşturma ve yönetimi'
                },
                {
                    name: 'Chat',
                    description: 'AI chatbot ile etkileşim'
                },
                {
                    name: 'Analytics',
                    description: 'Analitik ve istatistikler'
                },
                {
                    name: 'Admin',
                    description: 'Yönetici işlemleri'
                }
            ]
        },
    apis: [
        path.join(__dirname, '../routes/*.js'),
        path.join(__dirname, '../server.pro.js')
    ]
};

// Swagger specs
const specs = swaggerJsdoc(swaggerOptions);

// Swagger UI options
const swaggerUiOptions = {
    explorer: true,
    swaggerOptions: {
        persistAuthorization: true,
        displayRequestDuration: true,
        filter: true,
        showExtensions: true,
        showCommonExtensions: true,
        docExpansion: 'none',
        defaultModelsExpandDepth: 2,
        defaultModelExpandDepth: 2,
        displayOperationId: false,
        tryItOutEnabled: true
    },
    customCss: `
        .swagger-ui .topbar { display: none }
        .swagger-ui .info .title { color: #667eea; }
        .swagger-ui .scheme-container { background: #f8f9fa; padding: 15px; border-radius: 8px; }
        .swagger-ui .opblock.opblock-post { border-color: #49cc90; }
        .swagger-ui .opblock.opblock-get { border-color: #61affe; }
        .swagger-ui .opblock.opblock-put { border-color: #fca130; }
        .swagger-ui .opblock.opblock-delete { border-color: #f93e3e; }
        .swagger-ui .opblock.opblock-patch { border-color: #9013fe; }
    `,
    customSiteTitle: 'FlowMate API Documentation'
};

export { specs, swaggerUiOptions };
