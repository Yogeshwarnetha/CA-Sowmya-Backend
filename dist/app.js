"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const init_1 = __importDefault(require("./models/init"));
const routes_1 = __importDefault(require("./routes"));
const cors_1 = __importDefault(require("cors"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const app = (0, express_1.default)();
const port = 4000;
const corsOptions = {
    origin: (origin, callback) => {
        const allowedOrigins = ['http://localhost:3002', 'http://localhost:3003', 'https://3dmacinfo.in', 'https://www.3dmacinfo.in', 'http://localhost:3000', 'http://localhost:4000', 'http://localhost:4002'];
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        }
        else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
};
app.use((0, cors_1.default)(corsOptions));
app.options('*', (0, cors_1.default)(corsOptions));
(0, init_1.default)();
app.use((0, cookie_parser_1.default)());
app.use(express_1.default.json());
app.use(express_1.default.urlencoded({ extended: true }));
app.use('/api/v1', routes_1.default);
app.get('/', (req, res) => {
    res.send('Welcome to the PSH Backend API');
});
app.get('/api/data', (req, res) => {
    res.json({ message: 'This is protected data' });
});
app.listen(port, () => {
    console.log(`Express is listening at http://localhost:${port}`);
});
