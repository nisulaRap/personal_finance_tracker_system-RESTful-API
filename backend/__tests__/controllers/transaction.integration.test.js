const request = require("supertest");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const app = require("../../index");
const Transaction = require("../../models/transactionModel");
const { allocateSavings } = require("../../helpers/savingsHelper");

jest.mock("../../models/transactionModel");
jest.mock("../../helpers/savingsHelper");

beforeAll(async () => {
    jest.spyOn(mongoose, "connect").mockResolvedValue();
    jest.spyOn(mongoose.connection, "close").mockResolvedValue();
    await mongoose.connect(process.env.CONNECTION_STRING);
});

afterAll(async () => {
    await mongoose.connection.close();
    jest.restoreAllMocks();
});

describe("Transaction Controller - Integration Testing", () => {
    let token;
    beforeEach(async () => {
        jest.clearAllMocks();
        const signed = jwt.sign(
            { id: '67d03c226b9088816e58c17e', role: 'user', currency: 'LKR' },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );
        token = `Bearer ${signed}`;
    });

    describe('POST /transactions', () => {
        it('Should add a new transaction', async () => {
            Transaction.mockImplementation((data) => ({
                ...data,
                _id: 'tx1',
                save: jest.fn().mockResolvedValue(data),
            }));
            allocateSavings.mockResolvedValue();

            const response = await request(app)
                .post('/transactions')
                .set('Authorization', token)
                .send({ 
                    type: 'income', 
                    amount: 5000, 
                    currency: 'LKR', 
                    category: 'Transport', 
                    tags: ['#bus', '#travel'] 
                });

            console.log(response.body);
            expect(response.status).toBe(201);
            expect(response.body).toHaveProperty("transaction");
        });
    });

    describe('GET /transactions', () => {
        it('Should fetch all transactions', async () => {
            Transaction.find.mockResolvedValue([
                { _id: 'tx1', userId: '67d03c226b9088816e58c17e', type: 'income', amount: 5000, currency: 'LKR', category: 'Transport' }
            ]);

            const response = await request(app)
                .get('/transactions')
                .set('Authorization', token);

            console.log(response.body); 
            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBeTruthy();
        });
    });

    describe('UPDATE /transactions/:id', () => {
        it('Should update a transaction', async () => {
            const txId = new mongoose.Types.ObjectId().toString();
            Transaction.findOneAndUpdate.mockResolvedValue({
                _id: txId,
                userId: '67d03c226b9088816e58c17e',
                type: 'expense',
                amount: 2000,
                currency: 'LKR',
                category: 'Transport'
            });
    
            const response = await request(app)
                .put(`/transactions/${txId}`)
                .set('Authorization', token)
                .send({ amount: 2000, category: 'Transport', currency: 'LKR' }); 
    
            console.log(response.body);
            expect(response.status).toBe(200);
            expect(response.body).toHaveProperty('transaction');
        });
    });
    
    describe('DELETE /transactions/:id', () => {
        it('Should delete a transaction', async () => {
            const txId = new mongoose.Types.ObjectId().toString();
            Transaction.findOneAndDelete.mockResolvedValue({
                _id: txId,
                userId: '67d03c226b9088816e58c17e',
                type: 'expense',
                amount: 2000,
                currency: 'LKR',
                category: 'Transport'
            });

            const response = await request(app)
                .delete(`/transactions/${txId}`)
                .set('Authorization', token);

            console.log(response.body);
            expect(response.status).toBe(200);
            expect(response.body.message).toBe('Transaction deleted successfully.');
        });
    });
});