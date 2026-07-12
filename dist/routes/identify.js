"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.identifyRouter = void 0;
const express_1 = require("express");
const reconciliation_1 = require("../services/reconciliation");
exports.identifyRouter = (0, express_1.Router)();
exports.identifyRouter.post('/identify', async (req, res, next) => {
    try {
        const { email, phoneNumber } = req.body;
        const result = await (0, reconciliation_1.reconcileIdentity)({ email, phoneNumber });
        res.status(200).json(result);
    }
    catch (error) {
        next(error);
    }
});
