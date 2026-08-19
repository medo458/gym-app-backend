import {Request, Response} from "express";
import { hashPassword, validatePassword } from "../utils/password";
import { generateToken } from "../utils/jwt";
import { passwordStrength } from 'check-password-strength';
import User from "../models/user.model";

export const registerUser = async (req: Request, res: Response) => {
    try {
        const { fullName, email, password } = req.body;
        
        if (!fullName || !email || !password) {
            return res.status(400).json({ message: "Full name, email, and password are required" });
        }
        
        const normalizedEmail = email.trim().toLowerCase();
        //check password stregnth
        if(passwordStrength(password).value !== "Strong")
        {
            return res.status(400).json({ message: "Weak Password" });
        }
        //check email validation
        const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!EMAIL_REGEX.test(normalizedEmail)) {
            return res.status(400).json({ message: "Invalid email format" });
        }
        // existing user check
        const existingUser = await User.findOne({ email : normalizedEmail });
        if (existingUser) {
            return res.status(409).json({ message: "Email already in use" });
        }
        // Hash the password
        const hashedPassword = await hashPassword(password);

        // Create the user
        const user = await User.create({
            fullName,
            email: normalizedEmail,
            password: hashedPassword,
        });

        res.status(201).json({ message: "User registered successfully" });
    } catch (error) {
        console.error("Error registering user:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}

export const loginUser = async (req: Request, res: Response) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: "Email and password are required" });
        }

        const normalizedEmail = email.trim().toLowerCase();
        // Find the user by email
        const user = await User.findOne({ email : normalizedEmail });
        if (!user) {
            return res.status(400).json({ message: "Invalid email or password" });
        }

        // Compare the provided password with the hashed password
        const isMatch = await validatePassword(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: "Invalid email or password" });
        }
        // Generate a JWT token
        const token = generateToken({ id: user._id, role: user.role, email: user.email });

        res.status(200).json({ message: "Login successful" , token, user: {
            id: user._id,
            fullName: user.fullName,
            email: user.email,
            role: user.role,
            },
        });
    } catch (error) {
        console.error("Error logging in user:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}