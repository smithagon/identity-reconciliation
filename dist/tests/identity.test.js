"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const supertest_1 = __importDefault(require("supertest"));
const server_1 = require("../server");
const prisma_1 = require("../prisma");
describe('Chronal Sync Diagnostic & Paradox Prevention Tests', () => {
    beforeAll(async () => {
        process.env.NODE_ENV = 'test';
        // Clear any previous records to ensure clean baseline
        await prisma_1.prisma.contact.deleteMany();
    });
    afterAll(async () => {
        await prisma_1.prisma.$disconnect();
    });
    beforeEach(async () => {
        await prisma_1.prisma.contact.deleteMany();
    });
    test('Diagnostic-01: Verify Chronal Anchor Creation (New Primary Contact)', async () => {
        const response = await (0, supertest_1.default)(server_1.app)
            .post('/identify')
            .send({
            email: 'doc.brown@hillvalley.net',
            phoneNumber: '19851026'
        });
        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty('contact');
        expect(response.body.contact.primaryContactId).toBeDefined();
        expect(response.body.contact.emails).toEqual(['doc.brown@hillvalley.net']);
        expect(response.body.contact.phoneNumbers).toEqual(['19851026']);
        expect(response.body.contact.secondaryContactIds).toEqual([]);
    });
    test('Diagnostic-02: Verify Secondary Timestream Branches (Link New Info to Primary)', async () => {
        // 1. Create a primary contact
        const primary = await prisma_1.prisma.contact.create({
            data: {
                email: 'doc.brown@hillvalley.net',
                phoneNumber: '19851026',
                linkPrecedence: 'primary'
            }
        });
        // 2. Request with matching phone number but new email
        const response = await (0, supertest_1.default)(server_1.app)
            .post('/identify')
            .send({
            email: 'marty.mcfly@hillvalley.net',
            phoneNumber: '19851026'
        });
        expect(response.status).toBe(200);
        expect(response.body.contact.primaryContactId).toBe(primary.id);
        expect(response.body.contact.emails).toEqual(['doc.brown@hillvalley.net', 'marty.mcfly@hillvalley.net']);
        expect(response.body.contact.phoneNumbers).toEqual(['19851026']);
        expect(response.body.contact.secondaryContactIds).toHaveLength(1);
        expect(response.body.contact.secondaryContactIds[0]).toBeDefined();
        // Verify secondary contact was actually created in database
        const dbSecondary = await prisma_1.prisma.contact.findUnique({
            where: { id: response.body.contact.secondaryContactIds[0] }
        });
        expect(dbSecondary?.linkPrecedence).toBe('secondary');
        expect(dbSecondary?.linkedId).toBe(primary.id);
    });
    test('Diagnostic-03: Verify Branch Collapsing (Merging Two Separate Primaries)', async () => {
        // 1. Create two separate primary contacts
        const p1 = await prisma_1.prisma.contact.create({
            data: {
                email: 'doc.brown@hillvalley.net',
                phoneNumber: '19851026',
                linkPrecedence: 'primary',
                createdAt: new Date('2023-01-01T00:00:00.000Z')
            }
        });
        const p2 = await prisma_1.prisma.contact.create({
            data: {
                email: 'marty.mcfly@hillvalley.net',
                phoneNumber: '19551105',
                linkPrecedence: 'primary',
                createdAt: new Date('2023-01-02T00:00:00.000Z') // created later
            }
        });
        // 2. Request with Doc's email and Marty's phone number
        const response = await (0, supertest_1.default)(server_1.app)
            .post('/identify')
            .send({
            email: 'doc.brown@hillvalley.net',
            phoneNumber: '19551105'
        });
        expect(response.status).toBe(200);
        expect(response.body.contact.primaryContactId).toBe(p1.id); // Should merge to the oldest (p1)
        expect(response.body.contact.emails).toEqual(['doc.brown@hillvalley.net', 'marty.mcfly@hillvalley.net']);
        expect(response.body.contact.phoneNumbers).toEqual(['19851026', '19551105']);
        expect(response.body.contact.secondaryContactIds).toContain(p2.id);
        // Verify p2 is now secondary in the database
        const dbP2 = await prisma_1.prisma.contact.findUnique({ where: { id: p2.id } });
        expect(dbP2?.linkPrecedence).toBe('secondary');
        expect(dbP2?.linkedId).toBe(p1.id);
    });
    test('Diagnostic-04: Verify Null Temporal Anchors (Nullable Parameter Handled Safely)', async () => {
        // 1. Create a primary contact with email only
        const p = await prisma_1.prisma.contact.create({
            data: {
                email: 'einstein@hillvalley.net',
                linkPrecedence: 'primary'
            }
        });
        // 2. Send request with email only
        const response = await (0, supertest_1.default)(server_1.app)
            .post('/identify')
            .send({
            email: 'einstein@hillvalley.net',
            phoneNumber: null
        });
        expect(response.status).toBe(200);
        expect(response.body.contact.primaryContactId).toBe(p.id);
        expect(response.body.contact.emails).toEqual(['einstein@hillvalley.net']);
        expect(response.body.contact.phoneNumbers).toEqual([]);
        expect(response.body.contact.secondaryContactIds).toEqual([]);
    });
    test('Diagnostic-05: Verify Paradox Prevention (Empty Request Payload)', async () => {
        const response = await (0, supertest_1.default)(server_1.app)
            .post('/identify')
            .send({});
        expect(response.status).toBe(400);
        expect(response.body).toHaveProperty('error', 'Temporal Paradox Detected');
        expect(response.body).toHaveProperty('code', 'ERR_FLUX_CAPACITOR_MISALIGNMENT');
    });
});
