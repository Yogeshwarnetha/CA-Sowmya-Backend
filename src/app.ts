import express, { Request, Response } from 'express';
import dbInit from './models/init';
import router from './routes';
import cors from 'cors';

import cookieParser from 'cookie-parser';


const app = express();
const port = 4002;

const corsOptions = {
  origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
    const allowedOrigins = ['http://localhost:3002','http://localhost:3003','https://ratanvandassociates.com','https://www.ratanvandassociates.com','https://ratanvandassociates.in','https://www.ratanvandassociates.in', 'http://localhost:3000', 'http://localhost:4000', 'http://localhost:4002'];

    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

dbInit();

app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/v1', router);

app.get('/', (req: Request, res: Response) => {
  res.send('Welcome to the RatanV Backend API');
});

app.get('/api/data', (req: Request, res: Response) => {
  res.json({ message: 'This is protected data' });
});

app.listen(port, () => {
  console.log(`Express is listening at http://localhost:${port}`);
});
