// import { Request, Response, NextFunction } from "express";
// import jwt from "jsonwebtoken";
// import AdminUsers from "../models/adminUser";
// import dotenv from "dotenv";

// dotenv.config();

// interface AuthRequest extends Request {
//     user?: AdminUsers;
// }

// const authenticateAdminUser = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
//     try {
//         const authHeader = req.header("Authorization");
//         if (!authHeader) {
//             res.status(401).json({ message: "Access denied, no token provided" });
//             return;
//         }

//         const token = authHeader.split(" ")[1];
//         if (!token) {
//             res.status(401).json({ message: "Access denied, invalid token format" });
//             return;
//         }

//         console.log("Received Token:", token);

//         console.log("JWT_SECRET in backend:", process.env.JWT_SECRET);


//         const secretKey = process.env.JWT_SECRET;
//         if (!secretKey) {
//             console.error("JWT_SECRET is not defined in the environment variables.");
//             res.status(500).json({ message: "Internal server error" });
//             return;
//         }

//         const decoded: any = jwt.verify(token, secretKey);
//         console.log("Decoded Token:", decoded);

//         const adminUser = await AdminUsers.findByPk(decoded.id);
//         if (!adminUser || adminUser.role !== 1) {
//             res.status(403).json({ message: "Access denied" });
//             return;
//         }

//         req.user = adminUser;
//         next(); // Proceed to the next middleware
//     } catch (error) {
//         console.error("JWT Error:", error);
//         res.status(401).json({ message: "Invalid token" });
//     }
// };

// export default authenticateAdminUser;
