"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.app = void 0;
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const identify_1 = require("./routes/identify");
const errorHandler_1 = require("./middleware/errorHandler");
exports.app = (0, express_1.default)();
exports.app.use((0, cors_1.default)());
exports.app.use(express_1.default.json());
// Register identify routes
exports.app.use('/', identify_1.identifyRouter);
// Register custom error handler
exports.app.use(errorHandler_1.errorHandler);
const PORT = process.env.PORT || 3000;
if (process.env.NODE_ENV !== 'test') {
    exports.app.listen(PORT, () => {
        console.log(`[CHRONAL TRANSCEIVER ACTIVE] Server running on port ${PORT}`);
    });
}
