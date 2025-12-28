import bcrypt from "bcryptjs";
import Admin from "./models/admin";

export async function createAdminUser() {
    const username: string = "admin";
    const password: string = "password";
    const email: string = "3dmacinfo@gmail.com";

    const existingAdminCount = await Admin.count({
        where: { email }
    });

    if (existingAdminCount > 0) {
        return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const adminCredential = {
        name: username,
        email: email,
        password: hashedPassword,
    };

    try {
        await Admin.create(adminCredential);
        console.log("Admin created successfully!");
    } catch (error) {
        console.error("Error creating admin:", error);
    }
}
