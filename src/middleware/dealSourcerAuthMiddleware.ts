// import { Request, Response, NextFunction } from "express";
// import jwt, { JwtPayload, TokenExpiredError, JsonWebTokenError } from "jsonwebtoken";
// import dotenv from "dotenv";

// dotenv.config();

// const secret = process.env.JWT_SECRET;

// if (!secret) {
//   throw new Error("JWT_SECRET is not defined in environment variables");
// }

// interface UserPayload extends JwtPayload {
//   userId: number;
//   role: number;
// }

// interface AuthRequest extends Request {
//   user?: UserPayload;
// }

// export const authenticateDealSourcer = (
//   req: AuthRequest,
//   res: Response,
//   next: NextFunction
// ): void => {
//   const authHeader = req.header("Authorization");

//   // Check if Authorization header is present and formatted correctly
//   if (!authHeader || !authHeader.startsWith("Bearer ")) {
//     res.status(401).json({ message: "Unauthorized: No token provided" });
//     return;
//   }

//   // Extract token from Authorization header
//   const token = authHeader.split(" ")[1];
//   if (!token) {
//     res.status(401).json({ message: "Unauthorized: Invalid token format" });
//     return;
//   }

//   try {
//     // Verify the token
//     const decoded = jwt.verify(token, secret) as UserPayload;

//     // Check if the user has the required role
//     if (decoded.role !== 1) {
//       res.status(403).json({ message: "Forbidden: Insufficient permissions" });
//       return;
//     }

//     // Attach user data to the request object
//     req.user = decoded;
//     next(); // Proceed to the next middleware or route handler
//   } catch (error) {
//     // Handle specific JWT errors
//     if (error instanceof TokenExpiredError) {
//       res.status(401).json({ message: "Unauthorized: Token has expired" });
//     } else if (error instanceof JsonWebTokenError) {
//       res.status(401).json({ message: "Unauthorized: Invalid token" });
//     } else {
//       console.error("Error during token verification:", error);
//       res.status(500).json({ message: "Internal server error" });
//     }
//   }
// };